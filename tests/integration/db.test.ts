import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServer, type Server } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Base de contenu temporaire, construite comme au build
const dir = mkdtempSync(join(tmpdir(), "civique-"));
process.env.CIVIQUE_DB = join(dir, "content.sqlite");

const { getDb } = await import("../../src/db/client");
const { seed } = await import("../../scripts/lib/seed-core");
const sd = await import("../../src/lib/server-data");
const { composeExam, scoreExam } = await import("../../src/lib/exam");
const { pickNext, browseNext, dashboard } = await import("../../src/lib/practice");
const { review } = await import("../../src/lib/srs");
const { fetchSource, OFFICIAL_SOURCES } = await import("../../scripts/lib/official-sources");

beforeAll(() => {
  seed(getDb());
});
afterAll(() => {
  getDb().$client.close();
  rmSync(dir, { recursive: true, force: true });
});

describe("contenu servi en lecture seule", () => {
  it("chaque mention expose toutes ses questions officielles et les 60 mises en situation", () => {
    const counts = Object.fromEntries((["CR", "CSP", "NAT"] as const).map((e) => [e, sd.getPool(e).filter((p) => p.type === "official_knowledge").length]));
    expect(counts).toEqual({ CR: 209, CSP: 190, NAT: 243 });
    for (const e of ["CR", "CSP", "NAT"] as const) expect(sd.getPool(e).filter((p) => p.type === "practice_scenario")).toHaveLength(60);
  });
  it("chaque question servie a 4 propositions et une bonne réponse parmi elles", () => {
    for (const id of sd.allQuestionIds()) {
      const q = sd.getQData(id)!;
      expect(q.choices).toHaveLength(4);
      expect(q.choices.map((c) => c.id)).toContain(q.correctChoiceId);
      expect(q.explanation.length).toBeGreaterThan(20);
    }
  });
  it("chaque question officielle a une URL de page SEO unique et lisible", () => {
    const { bySlug, byId } = sd.slugs();
    expect(bySlug.size).toBe(516);
    expect(byId.size).toBe(516);
    for (const s of bySlug.keys()) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect([...bySlug.keys()].every((s) => s.length <= 95)).toBe(true);
  });
  it("les pages SEO donnent la réponse et des questions liées de la même notion", () => {
    const q = sd.getQData(sd.slugs().bySlug.get([...sd.slugs().bySlug.keys()][0])!)!;
    const rel = sd.relatedQuestions(q);
    expect(rel.length).toBeGreaterThan(0);
    expect(rel.every((r) => r.notion === q.notion && r.id !== q.id)).toBe(true);
  });
});

describe("examen blanc composé dans le navigateur", () => {
  it("40 questions vérifiées conformes à la répartition, pour chaque mention", () => {
    for (const e of ["CR", "CSP", "NAT"] as const) {
      const pool = sd.getPool(e).filter((p) => p.confidence === "verified");
      const c = composeExam(pool);
      expect(c.questionIds).toHaveLength(40);
      expect(c.deviations).toEqual([]);
      const byId = new Map(pool.map((p) => [p.id, p]));
      expect(c.questionIds.filter((id) => byId.get(id)!.type === "practice_scenario")).toHaveLength(12);
      expect(c.questionIds.every((id) => byId.get(id)!.confidence === "verified")).toBe(true);
    }
  });
  it("note : 32 bonnes réponses = réussi", () => {
    const pool = sd.getPool("CR").filter((p) => p.confidence === "verified");
    const ids = composeExam(pool).questionIds;
    const correct = Object.fromEntries(ids.map((id) => [id, sd.getQData(id)!.correctChoiceId]));
    const responses = Object.fromEntries(ids.slice(0, 32).map((id) => [id, correct[id]]));
    expect(scoreExam(ids, responses, correct)).toMatchObject({ score: 32, passed: true });
  });
});

describe("progression locale (logique du navigateur)", () => {
  const now = new Date("2026-12-18T10:00:00Z");
  it("un nouveau visiteur commence à zéro", () => {
    const pool = sd.getPool("NAT");
    const d = dashboard(pool, { v: 1, exam: "NAT", answers: [], srs: {}, exams: [], cursors: {} }, "NAT", now);
    expect(d.officialStudied).toBe(0);
    expect(d.answers).toBe(0);
    expect(d.mastery.unknown).toBe(243);
    expect(d.readiness.score).toBe(0);
  });
  it("les erreurs reviennent dans le mode « erreurs » et la révision", () => {
    const pool = sd.getPool("CSP");
    const id = pool[0].id;
    const srs = { [id]: review(null, false, now) };
    expect(pickNext(pool, { srs }, "erreurs", { now })).toBe(id);
    expect(pickNext(pool, { srs }, "revision", { now: new Date(now.getTime() + 3600000) })).toBe(id);
    expect(pickNext(pool, { srs: {} }, "erreurs", { now })).toBeNull();
  });
  it("le parcours complet reprend au curseur et saute les questions maîtrisées", () => {
    const pool = sd.getPool("CR");
    const first = browseNext(pool, { srs: {}, cursors: {} }, "CR:all");
    const second = browseNext(pool, { srs: {}, cursors: {} }, "CR:all", undefined, first.next!.id);
    expect(second.next!.id).not.toBe(first.next!.id);
    const resumed = browseNext(pool, { srs: {}, cursors: { "CR:all": second.next!.id } }, "CR:all");
    expect(resumed.next!.id).toBe(second.next!.id);
    expect(first.total).toBe(209);
  });
});

describe("synchronisation : sources indisponibles", () => {
  let server: Server;
  let base = "";
  beforeAll(async () => {
    server = createServer((req, res) => {
      if (req.url === "/403") {
        res.statusCode = 403;
        res.end("Forbidden");
        return;
      }
      if (req.url === "/challenge") {
        res.end("<html><title>Just a moment...</title></html>");
        return;
      }
      res.end("<html>ok</html>");
    });
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
    base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  });
  afterAll(() => server.close());
  it("ne déclare jamais une source à jour si elle répond 403, une page anti-robot, ou est injoignable", async () => {
    const def = OFFICIAL_SOURCES[0];
    expect((await fetchSource({ ...def, documentUrl: `${base}/403` })).ok).toBe(false);
    expect((await fetchSource({ ...def, documentUrl: `${base}/challenge` })).ok).toBe(false);
    expect((await fetchSource({ ...OFFICIAL_SOURCES[2], documentUrl: `${base}/ok` })).ok).toBe(false);
    expect((await fetchSource({ ...def, documentUrl: "http://127.0.0.1:1/" }, 3000)).ok).toBe(false);
    expect((await fetchSource({ ...def, documentUrl: `${base}/ok` })).ok).toBe(true);
  });
});
