import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openDb, type DB } from "../../src/db/client";
import { seed } from "../../scripts/lib/seed-core";
import { dashboard, finishExam, getExam, nextQuestion, recordAnswer, saveExamResponse, startExam, browseNext } from "../../src/lib/repo";
import { fetchSource, OFFICIAL_SOURCES } from "../../scripts/lib/official-sources";

let dir: string;
let db: DB;
const q = <T = Record<string, unknown>>(sql: string, ...p: unknown[]) => db.$client.prepare(sql).all(...p) as T[];

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "civique-"));
  db = openDb(join(dir, "test.sqlite"));
  seed(db);
});
afterAll(() => {
  db.$client.close();
  rmSync(dir, { recursive: true, force: true });
});

describe("base de données peuplée", () => {
  it("importe toutes les questions officielles et les mises en situation", () => {
    const counts = Object.fromEntries(q<{ exam_type: string; n: number }>(`SELECT exam_type, COUNT(*) n FROM question_exams qe JOIN questions x ON x.id = qe.question_id WHERE x.type = 'official_knowledge' GROUP BY exam_type`).map((r) => [r.exam_type, r.n]));
    // nombre de questions uniques par mention (CSP et NAT contiennent chacune un doublon interne)
    expect(counts).toEqual({ CR: 209, CSP: 190, NAT: 243 });
    expect(q(`SELECT 1 FROM questions WHERE type = 'practice_scenario'`).length).toBe(60);
  });
  it("chaque question publiée a exactement 4 propositions dont 1 correcte", () => {
    const bad = q(`SELECT question_id, COUNT(*) n, SUM(is_correct) ok FROM choices GROUP BY question_id HAVING n != 4 OR ok != 1`);
    expect(bad).toEqual([]);
  });
});

describe("examen blanc en base", () => {
  it("compose 40 questions vérifiées, conformes à la répartition, sans question « à confirmer »", () => {
    for (const exam of ["CR", "CSP", "NAT"] as const) {
      const id = startExam(db, exam);
      const e = getExam(db, id)!;
      expect(e.questionIds).toHaveLength(40);
      expect(e.composition.deviations).toEqual([]);
      const rows = q<{ confidence: string; type: string; theme: string }>(`SELECT q.confidence, q.type, qe.theme FROM questions q JOIN question_exams qe ON qe.question_id = q.id AND qe.exam_type = ? WHERE q.id IN (${e.questionIds.map(() => "?").join(",")})`, exam, ...e.questionIds);
      expect(rows.every((r) => r.confidence === "verified")).toBe(true);
      expect(rows.filter((r) => r.type === "practice_scenario")).toHaveLength(12);
      expect(rows.filter((r) => r.theme === "Droits et devoirs")).toHaveLength(11);
    }
  });
  it("enregistre les réponses, calcule le score et la réussite à 32/40", () => {
    const id = startExam(db, "CR");
    const e = getExam(db, id)!;
    const correct = Object.fromEntries(q<{ question_id: string; id: string }>(`SELECT question_id, id FROM choices WHERE is_correct = 1`).map((r) => [r.question_id, r.id]));
    e.questionIds.slice(0, 32).forEach((qid) => saveExamResponse(db, id, qid, correct[qid]));
    e.questionIds.slice(32, 35).forEach((qid) => saveExamResponse(db, id, qid, qid + "_1"));
    const done = finishExam(db, id);
    expect(done.score).toBe(32);
    expect(done.passed).toBe(true);
    expect(q(`SELECT 1 FROM answers WHERE session_id = ?`, id)).toHaveLength(40);
  });
  it("termine automatiquement l'examen à l'expiration du temps", () => {
    const start = new Date(Date.now() - 46 * 60000);
    const id = startExam(db, "NAT", start);
    const e = getExam(db, id)!;
    expect(() => saveExamResponse(db, id, e.questionIds[0], null)).toThrow(/Temps écoulé/);
    const after = getExam(db, id)!;
    expect(after.finishedAt).not.toBeNull();
    expect(after.score).toBe(0);
    expect(after.passed).toBe(false);
  });
  it("deux tentatives successives ne sont pas identiques", () => {
    const a = getExam(db, startExam(db, "CSP"))!.questionIds;
    const b = getExam(db, startExam(db, "CSP"))!.questionIds;
    expect(a.join()).not.toBe(b.join());
  });
});

describe("progression et révision", () => {
  it("persiste les réponses et met à jour la répétition espacée ; statistiques par mention", () => {
    const v = nextQuestion(db, "CSP", "libre")!;
    const c = recordAnswer(db, { questionId: v.id, examType: "CSP", mode: "libre", choiceId: v.choices.find((x) => !x.id.endsWith("_0"))!.id });
    expect(c.correct).toBe(false);
    const s = q<{ box: number; last_correct: number }>(`SELECT box, last_correct FROM srs_state WHERE question_id = ?`, v.id)[0];
    expect(s).toMatchObject({ box: 1, last_correct: 0 });
    const errs = nextQuestion(db, "CSP", "erreurs");
    expect(errs).not.toBeNull();
    expect(dashboard(db, "CSP").answers).toBeGreaterThan(0);
  });
  it("le parcours complet reprend à l'endroit où l'on s'est arrêté", () => {
    const first = browseNext(db, "CR", "all", undefined);
    const second = browseNext(db, "CR", "all", undefined, first.question!.id);
    const resumed = browseNext(db, "CR", "all", undefined);
    expect(resumed.question!.id).toBe(second.question!.id);
    expect(first.total).toBe(209);
  });
  it("un nouvel import (seed) conserve la progression de l'utilisateur", () => {
    const before = q<{ n: number }>(`SELECT COUNT(*) n FROM answers`)[0].n;
    seed(db);
    expect(q<{ n: number }>(`SELECT COUNT(*) n FROM answers`)[0].n).toBe(before);
    expect(q<{ n: number }>(`SELECT COUNT(*) n FROM srs_state`)[0].n).toBeGreaterThan(0);
  });
});

describe("synchronisation : sources indisponibles", () => {
  let server: Server;
  let base = "";
  beforeAll(async () => {
    server = createServer((req, res) => {
      if (req.url === "/403") { res.statusCode = 403; res.end("Forbidden"); return; }
      if (req.url === "/challenge") { res.end("<html><title>Just a moment...</title></html>"); return; }
      res.end("<html>ok</html>");
    });
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
    const addr = server.address() as { port: number };
    base = `http://127.0.0.1:${addr.port}`;
  });
  afterAll(() => server.close());
  it("ne déclare jamais une source à jour si elle répond 403, une page anti-robot, ou est injoignable", async () => {
    const def = OFFICIAL_SOURCES[0];
    expect((await fetchSource({ ...def, documentUrl: `${base}/403` })).ok).toBe(false);
    expect((await fetchSource({ ...def, documentUrl: `${base}/challenge` })).ok).toBe(false);
    expect((await fetchSource({ ...OFFICIAL_SOURCES[2], documentUrl: `${base}/ok` })).ok).toBe(false); // PDF attendu, HTML reçu
    expect((await fetchSource({ ...def, documentUrl: "http://127.0.0.1:1/" }, 3000)).ok).toBe(false);
    expect((await fetchSource({ ...def, documentUrl: `${base}/ok` })).ok).toBe(true);
  });
});
