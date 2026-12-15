/**
 * Import des données (listes officielles, QCM, mises en situation, témoignages,
 * historique de synchronisation) dans la base. Idempotent.
 * Ne modifie JAMAIS les tables utilisateur (answers, srs_state, exam_sessions…).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import type { DB } from "../../src/db/client";
import { choices, questionExams, questions, sources, syncRuns, testimonies } from "../../src/db/schema";
import { loadContent, loadReferences, loadScenarios, validateItem, type RawContent } from "./content";
import type { InventoryQuestion } from "./inventory";
import { OFFICIAL_SOURCES, type ExamType } from "./official-sources";
import { inferNotion, NOTION_LABELS } from "./notions";

const ROOT = process.cwd();
const read = <T>(p: string): T => JSON.parse(readFileSync(join(ROOT, p), "utf8")) as T;

export interface SeedReport {
  official: number;
  officialPublished: number;
  scenarios: number;
  retired: number;
  skippedInvalid: string[];
  missingContent: string[];
}

export function seed(db: DB): SeedReport {
  const now = new Date().toISOString();
  const inv = read<{ questions: InventoryQuestion[] }>("data/official/inventory.json");
  const refs = loadReferences();
  const { items } = loadContent();
  const scen = loadScenarios();
  const flags = existsSync(join(ROOT, "data/official/review-flags.json")) ? read<Record<string, { reason: string }>>("data/official/review-flags.json") : {};
  const lists = Object.fromEntries(
    OFFICIAL_SOURCES.filter((s) => existsSync(join(ROOT, `data/official/lists/${s.examType}.json`))).map((s) => [s.examType, read<{ verifiedAt: string; title: string; documentUrl: string }>(`data/official/lists/${s.examType}.json`)]),
  ) as Record<ExamType, { verifiedAt: string; title: string; documentUrl: string; pageUrl?: string }>;
  const byId = new Map(items.map((i) => [i.id, i]));
  const report: SeedReport = { official: inv.questions.length, officialPublished: 0, scenarios: 0, retired: 0, skippedInvalid: [], missingContent: [] };

  const sqlite = db.$client;
  const tx = sqlite.transaction(() => {
    // Toutes les questions officielles existantes sont d'abord marquées « retirées » ;
    // celles présentes dans l'inventaire courant sont réactivées ci-dessous.
    sqlite.prepare("UPDATE questions SET retired = 1 WHERE type = 'official_knowledge'").run();
    sqlite.prepare("DELETE FROM question_exams").run();

    const upsertQ = (row: typeof questions.$inferInsert) =>
      db.insert(questions).values(row).onConflictDoUpdate({ target: questions.id, set: { ...row } }).run();
    const writeChoices = (id: string, it: RawContent) => {
      sqlite.prepare("DELETE FROM choices WHERE question_id = ?").run(id);
      [it.a, ...it.w].forEach((t, i) => db.insert(choices).values({ id: `${id}_${i}`, questionId: id, text: t, isCorrect: i === 0 ? 1 : 0, position: i }).run());
    };

    for (const q of inv.questions) {
      const it = byId.get(q.id);
      const first = q.occurrences[0];
      const list = lists[first.examType];
      if (!it) {
        report.missingContent.push(q.id);
        // question officielle connue mais non encore rédigée : stockée, non publiable
        upsertQ({
          id: q.id, type: "official_knowledge", text: q.text, theme: q.theme, notion: "?", subcategory: "À rédiger", difficulty: "medium",
          explanation: "", memoryTip: "", commonMistake: null, referenceUrl: list?.documentUrl ?? "", referenceTitle: "", sourceUrl: list?.documentUrl ?? "", sourceTitle: list?.title ?? "",
          sourceVerifiedAt: list?.verifiedAt ?? now, lastReviewedAt: now, confidence: "unverified", reviewReason: "QCM non encore rédigé", retired: 0, tags: "[]", updatedAt: now,
        });
        sqlite.prepare("DELETE FROM choices WHERE question_id = ?").run(q.id);
      } else {
        const issues = validateItem(it, refs).filter((i) => i.level === "error");
        const ref = refs.get(it.r)!;
        const notion = inferNotion(q.theme, q.text, it, refs);
        const flag = flags[q.id];
        const confidence = issues.length ? "unverified" : flag ? "needs_review" : (it.c ?? "verified");
        if (issues.length) report.skippedInvalid.push(q.id);
        upsertQ({
          id: q.id, type: "official_knowledge", text: q.text, theme: q.theme, notion,
          subcategory: it.sub ?? NOTION_LABELS[notion], difficulty: it.d ?? "medium",
          explanation: it.e, memoryTip: it.m, commonMistake: it.p ?? null,
          referenceUrl: ref?.url ?? "", referenceTitle: ref?.title ?? "",
          sourceUrl: (list as { pageUrl?: string })?.pageUrl ?? list?.documentUrl ?? "", sourceTitle: list?.title ?? "", sourceVerifiedAt: list?.verifiedAt ?? now,
          lastReviewedAt: "2026-11-07", confidence, reviewReason: flag?.reason ?? (it.c === "needs_review" ? "Réponse à confirmer (source secondaire, donnée évolutive ou formulation ambiguë)" : null),
          retired: 0, tags: JSON.stringify(it.tags ?? []), updatedAt: now,
        });
        if (!issues.length) {
          writeChoices(q.id, it);
          report.officialPublished++;
        }
      }
      for (const occ of q.occurrences) {
        db.insert(questionExams)
          .values({ questionId: q.id, examType: occ.examType, theme: occ.theme, notion: it ? inferNotion(occ.theme, q.text, it, refs) : "?", position: occ.position, officialText: occ.text })
          .onConflictDoNothing()
          .run();
      }
    }

    for (const s of scen) {
      const ref = refs.get(s.r);
      const issues = validateItem(s, refs, { requireQuestion: true }).filter((i) => i.level === "error");
      upsertQ({
        id: s.id, type: "practice_scenario", text: s.q, theme: s.theme, notion: s.n ?? (s.theme.startsWith("Principes") ? "MES_PRINCIPES" : "MES_DROITS"),
        subcategory: "Mise en situation (exercice reconstitué)", difficulty: s.d ?? "medium", explanation: s.e, memoryTip: s.m, commonMistake: s.p ?? null,
        referenceUrl: ref?.url ?? "", referenceTitle: ref?.title ?? "",
        sourceUrl: "https://www.legifrance.gouv.fr/loda/id/JORFTEXT000052381620", sourceTitle: "Exercice rédigé pour l'entraînement à partir du référentiel officiel (arrêté du 10 octobre 2025, annexe I) — non officiel",
        sourceVerifiedAt: "2026-11-07", lastReviewedAt: "2026-11-07", confidence: issues.length ? "unverified" : (s.c ?? "verified"),
        reviewReason: s.c === "needs_review" ? "Exercice dont la réponse dépend d'une interprétation : à confirmer" : null, retired: 0, tags: JSON.stringify(s.tags ?? []), updatedAt: now,
      });
      writeChoices(s.id, s);
      for (const ex of (s.examTypes ?? ["CR", "CSP", "NAT"]) as ExamType[]) {
        db.insert(questionExams).values({ questionId: s.id, examType: ex, theme: s.theme, notion: s.n ?? "MES_PRINCIPES", position: 0, officialText: s.q }).onConflictDoNothing().run();
      }
      report.scenarios++;
    }

    // Sources
    for (const def of OFFICIAL_SOURCES) {
      const p = join(ROOT, `data/official/lists/${def.examType}.json`);
      if (!existsSync(p)) continue;
      const l = JSON.parse(readFileSync(p, "utf8"));
      const row = { examType: def.examType, title: def.title, pageUrl: def.pageUrl, documentUrl: def.documentUrl, verifiedAt: l.verifiedAt, count: l.count, uniqueCount: l.uniqueCount, sha256: l.sha256, snapshot: l.snapshot, duplicates: JSON.stringify(l.duplicates), warnings: JSON.stringify(l.warnings) };
      db.insert(sources).values(row).onConflictDoUpdate({ target: sources.examType, set: row }).run();
    }

    // Historique de synchronisation
    const hist = join(ROOT, "data/official/history");
    if (existsSync(hist)) {
      for (const f of readdirSync(hist).filter((f) => f.endsWith(".json"))) {
        const r = JSON.parse(readFileSync(join(hist, f), "utf8"));
        db.insert(syncRuns).values({ id: f, runAt: r.runAt, status: r.status, report: JSON.stringify(r) }).onConflictDoNothing().run();
      }
    }

    // Témoignages
    sqlite.prepare("DELETE FROM testimonies").run();
    const tpath = join(ROOT, "data/community/testimonies.json");
    if (existsSync(tpath)) {
      for (const t of JSON.parse(readFileSync(tpath, "utf8"))) {
        db.insert(testimonies).values({ id: t.id, url: t.url, title: t.title, publishedAt: t.publishedAt, verifiedAt: t.verifiedAt, examTypes: JSON.stringify(t.examTypes), kind: t.kind, reliability: t.reliability, summary: t.summary, topics: JSON.stringify(t.topics), difficulties: JSON.stringify(t.difficulties), caveats: t.caveats }).run();
      }
    }
  });
  tx();
  report.retired = (db.get<{ n: number }>(sql`SELECT COUNT(*) AS n FROM questions WHERE retired = 1`) as { n: number }).n;
  return report;
}
