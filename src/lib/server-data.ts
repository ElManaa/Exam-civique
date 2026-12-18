/**
 * Accès en LECTURE SEULE au contenu (questions, choix, sources) construit au build
 * par `npm run db:seed`. Aucune donnée utilisateur n'est stockée côté serveur :
 * la progression vit dans le navigateur de chaque visiteur (src/lib/local-store.ts).
 */
import { getDb } from "@/db/client";
import type { ExamType } from "./constants";
import type { PoolItem, QData } from "./types";

type Row = Record<string, unknown>;
const all = <T = Row>(sql: string, ...p: unknown[]) => getDb().$client.prepare(sql).all(...p) as T[];
const get = <T = Row>(sql: string, ...p: unknown[]) => getDb().$client.prepare(sql).get(...p) as T | undefined;

const PUBLISHABLE = `q.retired = 0 AND q.confidence != 'unverified' AND EXISTS (SELECT 1 FROM choices c WHERE c.question_id = q.id)`;

/* ---------- Slugs des pages questions (SEO) ---------- */

export function slugify(s: string, max = 90): string {
  const base = s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/[’']/g, "-")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (base.length <= max) return base;
  const cut = base.slice(0, max);
  return cut.slice(0, cut.lastIndexOf("-") > 40 ? cut.lastIndexOf("-") : max);
}

let slugCache: { bySlug: Map<string, string>; byId: Map<string, string> } | null = null;
/** Slug unique et stable pour chaque question officielle publiable. */
export function slugs() {
  if (slugCache) return slugCache;
  const rows = all<{ id: string; text: string }>(`SELECT q.id, q.text FROM questions q WHERE q.type = 'official_knowledge' AND ${PUBLISHABLE} ORDER BY q.id`);
  const bySlug = new Map<string, string>();
  const byId = new Map<string, string>();
  for (const r of rows) {
    let s = slugify(r.text);
    for (let i = 2; bySlug.has(s); i++) s = `${slugify(r.text)}-${i}`;
    bySlug.set(s, r.id);
    byId.set(r.id, s);
  }
  slugCache = { bySlug, byId };
  return slugCache;
}

/* ---------- Questions ---------- */

export function getQData(id: string): QData | null {
  const q = get<Row>(`SELECT * FROM questions q WHERE q.id = ? AND ${PUBLISHABLE}`, id);
  if (!q) return null;
  const choices = all<{ id: string; text: string; is_correct: number }>(`SELECT id, text, is_correct FROM choices WHERE question_id = ? ORDER BY position`, id);
  const exams: QData["exams"] = {};
  if (q.type === "official_knowledge")
    for (const e of all<{ exam_type: ExamType; official_text: string; theme: string; notion: string; position: number }>(`SELECT exam_type, official_text, theme, notion, position FROM question_exams WHERE question_id = ? ORDER BY exam_type`, id))
      exams[e.exam_type] = { text: e.official_text, theme: e.theme, notion: e.notion, position: e.position };
  return {
    id,
    slug: slugs().byId.get(id) ?? null,
    type: q.type as QData["type"],
    text: q.text as string,
    theme: q.theme as string,
    notion: q.notion as string,
    subcategory: q.subcategory as string,
    difficulty: q.difficulty as string,
    confidence: q.confidence as string,
    reviewReason: (q.review_reason as string) ?? null,
    exams,
    choices: choices.map(({ id, text }) => ({ id, text })),
    correctChoiceId: choices.find((c) => c.is_correct)!.id,
    explanation: q.explanation as string,
    memoryTip: q.memory_tip as string,
    commonMistake: (q.common_mistake as string) ?? null,
    referenceUrl: q.reference_url as string,
    referenceTitle: q.reference_title as string,
    sourceUrl: q.source_url as string,
    sourceTitle: q.source_title as string,
    sourceVerifiedAt: q.source_verified_at as string,
  };
}

export function allQuestionIds(): string[] {
  return all<{ id: string }>(`SELECT q.id FROM questions q WHERE ${PUBLISHABLE} ORDER BY q.id`).map((r) => r.id);
}

/** Vivier d'une mention : questions officielles + mises en situation publiables. */
export function getPool(exam: ExamType): PoolItem[] {
  return all<PoolItem & { nexams: number }>(
    `SELECT q.id, q.type, qe.theme, qe.notion, q.difficulty, q.confidence, qe.position, qe.official_text AS text,
            (SELECT COUNT(*) FROM question_exams x WHERE x.question_id = q.id) AS nexams
     FROM question_exams qe JOIN questions q ON q.id = qe.question_id
     WHERE qe.exam_type = ? AND ${PUBLISHABLE} ORDER BY q.type, qe.position`,
    exam,
  ).map(({ nexams, ...r }) => ({ ...r, shared: r.type === "official_knowledge" && nexams > 1 }));
}

/* ---------- Pages SEO ---------- */

export interface SeoQuestion {
  id: string;
  slug: string;
  text: string;
  theme: string;
  notion: string;
  exams: ExamType[];
  answer: string;
}

export function seoQuestions(exam?: ExamType): SeoQuestion[] {
  const s = slugs().byId;
  const rows = all<{ id: string; text: string; theme: string; notion: string; exams: string; answer: string; pos: number }>(
    `SELECT q.id, ${exam ? "qe.official_text" : "q.text"} AS text, ${exam ? "qe.theme" : "q.theme"} AS theme, q.notion,
            (SELECT GROUP_CONCAT(x.exam_type) FROM question_exams x WHERE x.question_id = q.id) AS exams,
            (SELECT c.text FROM choices c WHERE c.question_id = q.id AND c.is_correct = 1) AS answer,
            ${exam ? "qe.position" : "0"} AS pos
     FROM questions q ${exam ? "JOIN question_exams qe ON qe.question_id = q.id AND qe.exam_type = ?" : ""}
     WHERE q.type = 'official_knowledge' AND ${PUBLISHABLE} ORDER BY pos, q.text`,
    ...(exam ? [exam] : []),
  );
  return rows.map((r) => ({ id: r.id, slug: s.get(r.id)!, text: r.text, theme: r.theme, notion: r.notion, exams: (r.exams ?? "").split(",").sort() as ExamType[], answer: r.answer }));
}

/** Questions de la même notion, pour le maillage interne. */
export function relatedQuestions(q: QData, limit = 6): SeoQuestion[] {
  const same = seoQuestions().filter((x) => x.id !== q.id && x.notion === q.notion);
  // tirage déterministe (stable entre deux builds) basé sur l'identifiant
  const h = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return same.sort((a, b) => (h(a.id + q.id) % 997) - (h(b.id + q.id) % 997)).slice(0, limit);
}

export function contentStats() {
  const n = (sql: string, ...p: unknown[]) => (get<{ n: number }>(sql, ...p)?.n ?? 0);
  return {
    unique: n(`SELECT COUNT(*) n FROM questions q WHERE q.type = 'official_knowledge' AND ${PUBLISHABLE}`),
    scenarios: n(`SELECT COUNT(*) n FROM questions q WHERE q.type = 'practice_scenario' AND ${PUBLISHABLE}`),
    perExam: Object.fromEntries(
      (["CR", "CSP", "NAT"] as ExamType[]).map((e) => [e, n(`SELECT COUNT(*) n FROM question_exams qe JOIN questions q ON q.id = qe.question_id WHERE qe.exam_type = ? AND q.type = 'official_knowledge' AND ${PUBLISHABLE}`, e)]),
    ) as Record<ExamType, number>,
  };
}
