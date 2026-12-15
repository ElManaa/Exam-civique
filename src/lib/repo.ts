import { randomUUID } from "node:crypto";
import type { DB } from "@/db/client";
import { composeExam, EXAM_DURATION_MIN, EXAM_TOTAL, scoreExam, shuffle, type PoolItem } from "./exam";
import { masteryOf, priority, review, type SrsState } from "./srs";
import { computeReadiness } from "./readiness";
import { THEMES, type ExamType } from "./constants";

type Row = Record<string, unknown>;
const all = <T = Row>(db: DB, sql: string, ...params: unknown[]) => db.$client.prepare(sql).all(...params) as T[];
const get = <T = Row>(db: DB, sql: string, ...params: unknown[]) => db.$client.prepare(sql).get(...params) as T | undefined;
const run = (db: DB, sql: string, ...params: unknown[]) => db.$client.prepare(sql).run(...params);

export interface ChoiceView {
  id: string;
  text: string;
}
export interface QuestionView {
  id: string;
  type: "official_knowledge" | "practice_scenario" | "community_report";
  text: string;
  theme: string;
  notion: string;
  subcategory: string;
  difficulty: string;
  confidence: string;
  reviewReason: string | null;
  examTypes: string[];
  choices: ChoiceView[];
  sourceUrl: string;
  sourceTitle: string;
  sourceVerifiedAt: string;
}
export interface Correction {
  correct: boolean;
  correctChoiceId: string;
  correctText: string;
  chosenText: string | null;
  explanation: string;
  memoryTip: string;
  commonMistake: string | null;
  referenceUrl: string;
  referenceTitle: string;
}

/** Questions publiables : non retirées, avec 4 propositions, statut ≠ unverified. */
const PUBLISHABLE = `q.retired = 0 AND q.confidence != 'unverified' AND EXISTS (SELECT 1 FROM choices c WHERE c.question_id = q.id)`;

export function getQuestionView(db: DB, id: string, examType: ExamType): QuestionView | null {
  const q = get<Row>(db, `SELECT q.*, COALESCE(qe.official_text, q.text) AS shown, COALESCE(qe.theme, q.theme) AS etheme FROM questions q LEFT JOIN question_exams qe ON qe.question_id = q.id AND qe.exam_type = ? WHERE q.id = ?`, examType, id);
  if (!q) return null;
  const ch = all<{ id: string; text: string }>(db, `SELECT id, text FROM choices WHERE question_id = ? ORDER BY position`, id);
  const ex = all<{ exam_type: string }>(db, `SELECT exam_type FROM question_exams WHERE question_id = ? ORDER BY exam_type`, id).map((r) => r.exam_type);
  return {
    id: q.id as string,
    type: q.type as QuestionView["type"],
    text: q.shown as string,
    theme: q.etheme as string,
    notion: q.notion as string,
    subcategory: q.subcategory as string,
    difficulty: q.difficulty as string,
    confidence: q.confidence as string,
    reviewReason: (q.review_reason as string) ?? null,
    examTypes: q.type === "practice_scenario" ? [] : ex,
    choices: shuffle(ch),
    sourceUrl: q.source_url as string,
    sourceTitle: q.source_title as string,
    sourceVerifiedAt: q.source_verified_at as string,
  };
}

export type PracticeMode = "libre" | "rapide" | "erreurs" | "difficiles" | "revision" | "theme" | "situations";

interface Candidate {
  id: string;
  type: string;
  difficulty: string;
  theme: string;
  srs: SrsState | null;
}

function candidates(db: DB, examType: ExamType, f: { theme?: string; type?: string; notion?: string }): Candidate[] {
  const rows = all<Row>(
    db,
    `SELECT q.id, q.type, q.difficulty, qe.theme, s.box, s.ease, s.interval_min, s.due_at, s.reps, s.lapses, s.streak, s.last_answered_at, s.last_correct
     FROM question_exams qe JOIN questions q ON q.id = qe.question_id LEFT JOIN srs_state s ON s.question_id = q.id
     WHERE qe.exam_type = ? AND ${PUBLISHABLE} ${f.theme ? "AND qe.theme = ?" : ""} ${f.type ? "AND q.type = ?" : ""} ${f.notion ? "AND qe.notion = ?" : ""}`,
    examType,
    ...[f.theme, f.type, f.notion].filter(Boolean),
  );
  return rows.map((r) => ({
    id: r.id as string,
    type: r.type as string,
    difficulty: r.difficulty as string,
    theme: r.theme as string,
    srs: r.box === null || r.box === undefined ? null : { box: r.box as number, ease: r.ease as number, intervalMin: r.interval_min as number, dueAt: r.due_at as string, reps: r.reps as number, lapses: r.lapses as number, streak: r.streak as number, lastAnsweredAt: r.last_answered_at as string, lastCorrect: r.last_correct as number },
  }));
}

/** Choisit la prochaine question selon le mode. `exclude` = questions déjà vues dans la session en cours. */
export function nextQuestion(db: DB, examType: ExamType, mode: PracticeMode, opts: { theme?: string; exclude?: string[]; now?: Date } = {}): QuestionView | null {
  const now = opts.now ?? new Date();
  const exclude = new Set(opts.exclude ?? []);
  const type = mode === "situations" ? "practice_scenario" : undefined;
  let pool = candidates(db, examType, { theme: opts.theme, type }).filter((c) => !exclude.has(c.id));
  if (mode === "erreurs") pool = pool.filter((c) => c.srs && c.srs.lastCorrect === 0);
  if (mode === "difficiles") pool = pool.filter((c) => (c.srs && c.srs.lapses >= 2) || (c.difficulty === "hard" && (!c.srs || c.srs.box < 4)));
  if (mode === "revision") pool = pool.filter((c) => c.srs && new Date(c.srs.dueAt) <= now);
  if (!pool.length) return null;
  // Évite de répéter inutilement les questions maîtrisées qui ne sont pas encore dues
  const notMasteredOrDue = pool.filter((c) => !(c.srs && c.srs.box >= 4 && new Date(c.srs.dueAt) > now));
  if (notMasteredOrDue.length) pool = notMasteredOrDue;
  const scored = shuffle(pool).map((c) => ({ c, p: priority(c.srs, now) + Math.random() * 10 }));
  scored.sort((a, b) => b.p - a.p);
  return getQuestionView(db, scored[0].c.id, examType);
}

export function getCorrection(db: DB, questionId: string, choiceId: string | null): Correction | null {
  const q = get<Row>(db, `SELECT * FROM questions WHERE id = ?`, questionId);
  if (!q) return null;
  const ok = get<{ id: string; text: string }>(db, `SELECT id, text FROM choices WHERE question_id = ? AND is_correct = 1`, questionId)!;
  const chosen = choiceId ? get<{ text: string }>(db, `SELECT text FROM choices WHERE id = ? AND question_id = ?`, choiceId, questionId) : undefined;
  return {
    correct: !!choiceId && choiceId === ok.id,
    correctChoiceId: ok.id,
    correctText: ok.text,
    chosenText: chosen?.text ?? null,
    explanation: q.explanation as string,
    memoryTip: q.memory_tip as string,
    commonMistake: (q.common_mistake as string) ?? null,
    referenceUrl: q.reference_url as string,
    referenceTitle: q.reference_title as string,
  };
}

export function recordAnswer(
  db: DB,
  a: { questionId: string; examType: ExamType; mode: string; choiceId: string | null; responseMs?: number | null; confidence?: number | null; sessionId?: string | null; now?: Date },
): Correction {
  const now = a.now ?? new Date();
  const corr = getCorrection(db, a.questionId, a.choiceId);
  if (!corr) throw new Error("Question inconnue");
  const q = get<{ difficulty: string }>(db, `SELECT difficulty FROM questions WHERE id = ?`, a.questionId)!;
  const first = !get(db, `SELECT 1 FROM answers WHERE question_id = ? LIMIT 1`, a.questionId);
  run(
    db,
    `INSERT INTO answers (question_id, exam_type, mode, session_id, choice_id, correct, response_ms, confidence, first_attempt, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)`,
    a.questionId, a.examType, a.mode, a.sessionId ?? null, a.choiceId, corr.correct ? 1 : 0, a.responseMs ?? null, a.confidence ?? null, first ? 1 : 0, now.toISOString(),
  );
  const prev = get<Row>(db, `SELECT * FROM srs_state WHERE question_id = ?`, a.questionId);
  const prevState: SrsState | null = prev ? { box: prev.box as number, ease: prev.ease as number, intervalMin: prev.interval_min as number, dueAt: prev.due_at as string, reps: prev.reps as number, lapses: prev.lapses as number, streak: prev.streak as number, lastAnsweredAt: prev.last_answered_at as string, lastCorrect: prev.last_correct as number } : null;
  const next = review(prevState, corr.correct, now, { difficulty: q.difficulty, confidence: a.confidence ?? null });
  run(
    db,
    `INSERT INTO srs_state (question_id, box, ease, interval_min, due_at, reps, lapses, streak, last_answered_at, last_correct) VALUES (?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(question_id) DO UPDATE SET box=excluded.box, ease=excluded.ease, interval_min=excluded.interval_min, due_at=excluded.due_at, reps=excluded.reps, lapses=excluded.lapses, streak=excluded.streak, last_answered_at=excluded.last_answered_at, last_correct=excluded.last_correct`,
    a.questionId, next.box, next.ease, next.intervalMin, next.dueAt, next.reps, next.lapses, next.streak, next.lastAnsweredAt, next.lastCorrect,
  );
  return corr;
}

/* ------------------------- Statistiques ------------------------- */

export function dashboard(db: DB, examType: ExamType, now = new Date()) {
  const officialTotal = get<{ n: number }>(db, `SELECT COUNT(*) n FROM question_exams qe JOIN questions q ON q.id = qe.question_id WHERE qe.exam_type = ? AND q.type = 'official_knowledge' AND q.retired = 0`, examType)!.n;
  const officialPublished = get<{ n: number }>(db, `SELECT COUNT(*) n FROM question_exams qe JOIN questions q ON q.id = qe.question_id WHERE qe.exam_type = ? AND q.type = 'official_knowledge' AND ${PUBLISHABLE}`, examType)!.n;
  const needsReview = get<{ n: number }>(db, `SELECT COUNT(*) n FROM question_exams qe JOIN questions q ON q.id = qe.question_id WHERE qe.exam_type = ? AND q.retired = 0 AND q.confidence = 'needs_review'`, examType)!.n;
  // Couverture : questions officielles de la mention déjà répondues (toutes mentions confondues)
  const officialStudied = get<{ n: number }>(db, `SELECT COUNT(*) n FROM question_exams qe JOIN questions q ON q.id = qe.question_id WHERE qe.exam_type = ? AND q.type = 'official_knowledge' AND q.retired = 0 AND EXISTS (SELECT 1 FROM answers a WHERE a.question_id = q.id)`, examType)!.n;
  const states = all<Row>(db, `SELECT q.type, s.box, s.last_correct FROM question_exams qe JOIN questions q ON q.id = qe.question_id LEFT JOIN srs_state s ON s.question_id = q.id WHERE qe.exam_type = ? AND q.retired = 0 AND q.type = 'official_knowledge'`, examType);
  const mastery = { mastered: 0, fragile: 0, unknown: 0 };
  for (const s of states) mastery[masteryOf(s.box == null ? null : { box: s.box as number, lastCorrect: s.last_correct as number })]++;

  const ans = get<{ n: number; ok: number; ms: number }>(db, `SELECT COUNT(*) n, COALESCE(SUM(correct),0) ok, AVG(response_ms) ms FROM answers WHERE exam_type = ?`, examType)!;
  const first = get<{ n: number; ok: number }>(db, `SELECT COUNT(*) n, COALESCE(SUM(correct),0) ok FROM answers WHERE exam_type = ? AND first_attempt = 1`, examType)!;
  const byTheme = THEMES.map((t) => {
    const r = get<{ n: number; ok: number }>(db, `SELECT COUNT(*) n, COALESCE(SUM(a.correct),0) ok FROM answers a JOIN question_exams qe ON qe.question_id = a.question_id AND qe.exam_type = a.exam_type WHERE a.exam_type = ? AND qe.theme = ?`, examType, t.name)!;
    return { theme: t.name, slug: t.slug, answered: r.n, rate: r.n ? r.ok / r.n : null };
  });
  const weakest = byTheme.filter((t) => t.answered >= 5).sort((a, b) => (a.rate ?? 1) - (b.rate ?? 1)).slice(0, 2);
  const exams = all<{ id: string; score: number; total: number; passed: number; finished_at: string }>(db, `SELECT id, score, total, passed, finished_at FROM exam_sessions WHERE exam_type = ? AND finished_at IS NOT NULL ORDER BY finished_at DESC LIMIT 10`, examType);
  const days = all<{ day: string; n: number; ok: number }>(db, `SELECT substr(created_at,1,10) day, COUNT(*) n, SUM(correct) ok FROM answers WHERE exam_type = ? AND created_at >= ? GROUP BY day ORDER BY day`, examType, new Date(now.getTime() - 13 * 86400000).toISOString().slice(0, 10));
  const recentK = get<{ n: number; ok: number }>(db, `SELECT COUNT(*) n, COALESCE(SUM(correct),0) ok FROM (SELECT a.correct FROM answers a JOIN questions q ON q.id = a.question_id WHERE a.exam_type = ? AND q.type = 'official_knowledge' ORDER BY a.id DESC LIMIT 200)`, examType)!;
  const recentS = get<{ n: number; ok: number }>(db, `SELECT COUNT(*) n, COALESCE(SUM(correct),0) ok FROM (SELECT a.correct FROM answers a JOIN questions q ON q.id = a.question_id WHERE a.exam_type = ? AND q.type = 'practice_scenario' ORDER BY a.id DESC LIMIT 50)`, examType)!;
  const unseenRate = get<{ n: number; ok: number }>(db, `SELECT COUNT(*) n, COALESCE(SUM(correct),0) ok FROM answers WHERE exam_type = ? AND first_attempt = 1 AND mode != 'examen'`, examType)!;
  const due = get<{ n: number }>(db, `SELECT COUNT(*) n FROM srs_state s JOIN question_exams qe ON qe.question_id = s.question_id AND qe.exam_type = ? WHERE s.due_at <= ?`, examType, now.toISOString())!.n;
  const errors = get<{ n: number }>(db, `SELECT COUNT(*) n FROM srs_state s JOIN question_exams qe ON qe.question_id = s.question_id AND qe.exam_type = ? WHERE s.last_correct = 0`, examType)!.n;
  const last5 = exams.slice(0, 5).map((e) => e.score);
  const readiness = computeReadiness({
    officialTotal,
    officialStudied,
    recentKnowledgeRate: recentK.n ? recentK.ok / recentK.n : null,
    recentKnowledgeCount: recentK.n,
    lastExamScores: last5,
    scenarioRate: recentS.n ? recentS.ok / recentS.n : null,
    scenarioCount: recentS.n,
  });
  return {
    examType,
    officialTotal,
    officialPublished,
    needsReview,
    officialStudied,
    coverage: officialTotal ? officialStudied / officialTotal : 0,
    mastery,
    answers: ans.n,
    successRate: ans.n ? ans.ok / ans.n : null,
    firstAttemptRate: first.n ? first.ok / first.n : null,
    unseenRate: unseenRate.n ? unseenRate.ok / unseenRate.n : null,
    avgResponseMs: ans.ms ?? null,
    byTheme,
    weakest,
    exams,
    avgLast5: last5.length ? last5.reduce((a, b) => a + b, 0) / last5.length : null,
    days,
    due,
    errors,
    scenarioRate: recentS.n ? recentS.ok / recentS.n : null,
    readiness,
    strategy: strategy(byTheme, recentS.n ? recentS.ok / recentS.n : null, due, officialTotal - officialStudied),
  };
}

function strategy(byTheme: { theme: string; answered: number; rate: number | null }[], scenarioRate: number | null, due: number, unseen: number): string[] {
  const tips: string[] = [];
  const known = byTheme.filter((t) => t.answered >= 10 && t.rate !== null);
  const best = [...known].sort((a, b) => (b.rate ?? 0) - (a.rate ?? 0))[0];
  const worst = [...known].sort((a, b) => (a.rate ?? 0) - (b.rate ?? 0))[0];
  if (due > 0) tips.push(`Commencez par vos ${Math.min(due, 20)} révisions prévues aujourd'hui (répétition espacée).`);
  if (best && worst && best.theme !== worst.theme && (worst.rate ?? 1) < 0.85)
    tips.push(`Vous maîtrisez bien « ${best.theme} » (${Math.round((best.rate ?? 0) * 100)} %), mais « ${worst.theme} » reste fragile (${Math.round((worst.rate ?? 0) * 100)} %). Aujourd'hui : 15 questions de ce thème.`);
  if (scenarioRate !== null && scenarioRate < 0.85) tips.push("Ajoutez 5 mises en situation : elles représentent 12 questions sur 40 à l'examen.");
  if (unseen > 0) tips.push(`Il vous reste ${unseen} question(s) officielle(s) jamais vue(s) : avancez dans le parcours complet.`);
  if (!tips.length) tips.push("Passez un examen blanc en conditions réelles pour confirmer votre niveau.");
  return tips;
}

/* ------------------------- Parcours complet ------------------------- */

export interface BrowseItem {
  id: string; text: string; theme: string; notion: string; position: number; confidence: string; mastery: string; nexams: number;
}

export function browseList(db: DB, examType: ExamType, f: { theme?: string; notion?: string; status?: string; q?: string }): BrowseItem[] {
  const rows = all<Omit<BrowseItem, "mastery"> & { box: number | null; last_correct: number | null }>(
    db,
    `SELECT q.id, qe.official_text text, qe.theme, qe.notion, qe.position, q.confidence, s.box, s.last_correct, (SELECT COUNT(*) FROM question_exams x WHERE x.question_id = q.id) nexams
     FROM question_exams qe JOIN questions q ON q.id = qe.question_id LEFT JOIN srs_state s ON s.question_id = q.id
     WHERE qe.exam_type = ? AND q.type = 'official_knowledge' AND q.retired = 0 ${f.theme ? "AND qe.theme = ?" : ""} ${f.notion ? "AND qe.notion = ?" : ""}
     ORDER BY qe.position`,
    examType,
    ...[f.theme, f.notion].filter(Boolean),
  );
  return rows
    .map(({ box, last_correct, ...r }) => ({ ...r, mastery: masteryOf(box == null ? null : { box, lastCorrect: last_correct ?? 0 }) }))
    .filter((r) => (f.status ? r.mastery === f.status : true))
    .filter((r) => (f.q ? r.text.toLowerCase().includes(f.q.toLowerCase()) : true));
}

/** Prochaine question du parcours : reprend au curseur et saute les questions maîtrisées. */
export function browseNext(db: DB, examType: ExamType, filterKey: string, theme: string | undefined, after?: string) {
  const list = browseList(db, examType, { theme });
  const total = list.length;
  const studied = list.filter((x) => x.mastery !== "unknown").length;
  const cursor = after ?? get<{ question_id: string }>(db, `SELECT question_id FROM browse_cursor WHERE exam_type = ? AND filter_key = ?`, examType, filterKey)?.question_id;
  let start = cursor ? list.findIndex((x) => x.id === cursor) + (after ? 1 : 0) : 0;
  if (start < 0) start = 0;
  const ordered = [...list.slice(start), ...list.slice(0, start)];
  const next = ordered.find((x) => x.mastery !== "mastered" && x.confidence !== "unverified");
  if (next) run(db, `INSERT INTO browse_cursor (exam_type, filter_key, question_id, updated_at) VALUES (?,?,?,?) ON CONFLICT(exam_type, filter_key) DO UPDATE SET question_id = excluded.question_id, updated_at = excluded.updated_at`, examType, filterKey, next.id, new Date().toISOString());
  const index = next ? list.findIndex((x) => x.id === next.id) + 1 : total;
  return { total, studied, remaining: list.filter((x) => x.mastery !== "mastered").length, index, question: next ? getQuestionView(db, next.id, examType) : null };
}

/* ------------------------- Examens blancs ------------------------- */

export function startExam(db: DB, examType: ExamType, now = new Date()) {
  const pool = all<PoolItem>(db, `SELECT q.id, qe.theme, qe.notion, q.type FROM question_exams qe JOIN questions q ON q.id = qe.question_id WHERE qe.exam_type = ? AND q.retired = 0 AND q.confidence = 'verified' AND EXISTS (SELECT 1 FROM choices c WHERE c.question_id = q.id)`, examType);
  const recent = all<{ question_ids: string }>(db, `SELECT question_ids FROM exam_sessions WHERE exam_type = ? ORDER BY started_at DESC LIMIT 3`, examType);
  const avoid = new Set(recent.flatMap((r) => JSON.parse(r.question_ids) as string[]));
  const comp = composeExam(pool, { avoid });
  const id = randomUUID();
  const endsAt = new Date(now.getTime() + EXAM_DURATION_MIN * 60000).toISOString();
  run(db, `INSERT INTO exam_sessions (id, exam_type, started_at, ends_at, question_ids, total, composition) VALUES (?,?,?,?,?,?,?)`, id, examType, now.toISOString(), endsAt, JSON.stringify(comp.questionIds), comp.questionIds.length, JSON.stringify({ slots: comp.slots, deviations: comp.deviations }));
  return id;
}

export function getExam(db: DB, id: string) {
  const s = get<Row>(db, `SELECT * FROM exam_sessions WHERE id = ?`, id);
  if (!s) return null;
  return {
    id: s.id as string,
    examType: s.exam_type as ExamType,
    startedAt: s.started_at as string,
    endsAt: s.ends_at as string,
    finishedAt: (s.finished_at as string) ?? null,
    questionIds: JSON.parse(s.question_ids as string) as string[],
    responses: JSON.parse(s.responses as string) as Record<string, string>,
    flags: JSON.parse(s.flags as string) as string[],
    score: (s.score as number) ?? null,
    total: s.total as number,
    passed: s.passed == null ? null : !!s.passed,
    composition: JSON.parse(s.composition as string) as { slots: { theme: string; label: string; wanted: number; picked: number }[]; deviations: string[] },
  };
}

export function saveExamResponse(db: DB, id: string, questionId: string, choiceId: string | null, flagged?: boolean, now = new Date()) {
  const e = getExam(db, id);
  if (!e) throw new Error("Examen introuvable");
  if (e.finishedAt) throw new Error("Examen terminé");
  if (new Date(e.endsAt) <= now) {
    finishExam(db, id, now);
    throw new Error("Temps écoulé");
  }
  if (!e.questionIds.includes(questionId)) throw new Error("Question hors examen");
  if (choiceId) e.responses[questionId] = choiceId;
  else delete e.responses[questionId];
  let flags = e.flags;
  if (flagged !== undefined) flags = flagged ? [...new Set([...flags, questionId])] : flags.filter((f) => f !== questionId);
  run(db, `UPDATE exam_sessions SET responses = ?, flags = ? WHERE id = ?`, JSON.stringify(e.responses), JSON.stringify(flags), id);
}

/** Termine l'examen (manuellement ou à l'expiration), calcule le score et enregistre les réponses. */
export function finishExam(db: DB, id: string, now = new Date()) {
  const e = getExam(db, id);
  if (!e) throw new Error("Examen introuvable");
  if (e.finishedAt) return e;
  const correct = Object.fromEntries(all<{ question_id: string; id: string }>(db, `SELECT question_id, id FROM choices WHERE is_correct = 1 AND question_id IN (${e.questionIds.map(() => "?").join(",")})`, ...e.questionIds).map((r) => [r.question_id, r.id]));
  const res = scoreExam(e.questionIds, e.responses, correct);
  const finishedAt = new Date(Math.min(now.getTime(), new Date(e.endsAt).getTime())).toISOString();
  db.$client.transaction(() => {
    for (const qid of e.questionIds) recordAnswer(db, { questionId: qid, examType: e.examType, mode: "examen", choiceId: e.responses[qid] ?? null, sessionId: id, now: new Date(finishedAt) });
    run(db, `UPDATE exam_sessions SET finished_at = ?, score = ?, passed = ? WHERE id = ?`, finishedAt, res.score, res.passed ? 1 : 0, id);
  })();
  return getExam(db, id)!;
}

export function examReview(db: DB, id: string) {
  const e = getExam(db, id);
  if (!e) return null;
  const items = e.questionIds.map((qid) => {
    const q = getQuestionView(db, qid, e.examType)!;
    const corr = getCorrection(db, qid, e.responses[qid] ?? null)!;
    return { question: { ...q, choices: all<ChoiceView>(db, `SELECT id, text FROM choices WHERE question_id = ? ORDER BY position`, qid) }, chosen: e.responses[qid] ?? null, correction: corr };
  });
  const byTheme = THEMES.map((t) => {
    const its = items.filter((i) => i.question.theme === t.name);
    return { theme: t.name, slug: t.slug, total: its.length, ok: its.filter((i) => i.correction.correct).length };
  });
  return { exam: e, items, byTheme };
}

export const EXAM_CONSTANTS = { EXAM_TOTAL, EXAM_DURATION_MIN };
