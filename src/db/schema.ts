/**
 * Schéma Drizzle (SQLite). Deux familles de tables :
 * - CONTENU (réécrit par `npm run db:seed`) : questions, question_exams, choices, sources,
 *   sync_runs, testimonies ;
 * - UTILISATEUR (jamais effacé par le seed) : answers, srs_state, exam_sessions,
 *   browse_cursor, settings, contributions.
 * Le passage à PostgreSQL consiste à remplacer `sqliteTable` par `pgTable` et le pilote.
 */
import { sqliteTable, text, integer, primaryKey, index } from "drizzle-orm/sqlite-core";

export const questions = sqliteTable(
  "questions",
  {
    id: text("id").primaryKey(),
    /** official_knowledge | practice_scenario | community_report */
    type: text("type").notNull(),
    text: text("text").notNull(),
    theme: text("theme").notNull(),
    notion: text("notion").notNull(),
    subcategory: text("subcategory").notNull(),
    difficulty: text("difficulty").notNull(),
    explanation: text("explanation").notNull(),
    memoryTip: text("memory_tip").notNull(),
    commonMistake: text("common_mistake"),
    referenceUrl: text("reference_url").notNull(),
    referenceTitle: text("reference_title").notNull(),
    sourceUrl: text("source_url").notNull(),
    sourceTitle: text("source_title").notNull(),
    sourceVerifiedAt: text("source_verified_at").notNull(),
    lastReviewedAt: text("last_reviewed_at").notNull(),
    /** verified | needs_review | unverified */
    confidence: text("confidence").notNull(),
    reviewReason: text("review_reason"),
    /** 1 = retirée des listes officielles (conservée pour l'historique et la progression) */
    retired: integer("retired").notNull().default(0),
    tags: text("tags").notNull().default("[]"),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [index("questions_theme_idx").on(t.theme), index("questions_type_idx").on(t.type)],
);

export const questionExams = sqliteTable(
  "question_exams",
  {
    questionId: text("question_id").notNull(),
    examType: text("exam_type").notNull(),
    theme: text("theme").notNull(),
    notion: text("notion").notNull(),
    position: integer("position").notNull(),
    officialText: text("official_text").notNull(),
  },
  (t) => [primaryKey({ columns: [t.questionId, t.examType] }), index("qe_exam_idx").on(t.examType)],
);

export const choices = sqliteTable("choices", {
  id: text("id").primaryKey(),
  questionId: text("question_id").notNull(),
  text: text("text").notNull(),
  isCorrect: integer("is_correct").notNull(),
  position: integer("position").notNull(),
});

export const sources = sqliteTable("sources", {
  examType: text("exam_type").primaryKey(),
  title: text("title").notNull(),
  pageUrl: text("page_url").notNull(),
  documentUrl: text("document_url").notNull(),
  verifiedAt: text("verified_at").notNull(),
  count: integer("count").notNull(),
  uniqueCount: integer("unique_count").notNull(),
  sha256: text("sha256").notNull(),
  snapshot: text("snapshot").notNull(),
  duplicates: text("duplicates").notNull(),
  warnings: text("warnings").notNull(),
});

export const syncRuns = sqliteTable("sync_runs", {
  id: text("id").primaryKey(),
  runAt: text("run_at").notNull(),
  status: text("status").notNull(),
  report: text("report").notNull(),
});

export const testimonies = sqliteTable("testimonies", {
  id: text("id").primaryKey(),
  url: text("url"),
  title: text("title").notNull(),
  publishedAt: text("published_at"),
  verifiedAt: text("verified_at"),
  examTypes: text("exam_types").notNull(),
  /** documented | community | reconstructed | contribution */
  kind: text("kind").notNull(),
  /** high | medium | low */
  reliability: text("reliability").notNull(),
  summary: text("summary").notNull(),
  topics: text("topics").notNull(),
  difficulties: text("difficulties").notNull(),
  caveats: text("caveats"),
});

/* ---------- Tables utilisateur ---------- */

export const answers = sqliteTable(
  "answers",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    questionId: text("question_id").notNull(),
    examType: text("exam_type").notNull(),
    /** libre | parcours | rapide | erreurs | difficiles | revision | examen | fiche */
    mode: text("mode").notNull(),
    sessionId: text("session_id"),
    choiceId: text("choice_id"),
    correct: integer("correct").notNull(),
    responseMs: integer("response_ms"),
    /** 1 (pas sûr) à 3 (sûr), facultatif */
    confidence: integer("confidence"),
    /** 1 si c'était la toute première réponse à cette question (toutes mentions) */
    firstAttempt: integer("first_attempt").notNull().default(0),
    createdAt: text("created_at").notNull(),
  },
  (t) => [index("answers_exam_idx").on(t.examType, t.createdAt), index("answers_q_idx").on(t.questionId)],
);

/** État de répétition espacée, partagé entre mentions (une question commune n'est apprise qu'une fois). */
export const srsState = sqliteTable("srs_state", {
  questionId: text("question_id").primaryKey(),
  box: integer("box").notNull(),
  ease: integer("ease").notNull(),
  intervalMin: integer("interval_min").notNull(),
  dueAt: text("due_at").notNull(),
  reps: integer("reps").notNull(),
  lapses: integer("lapses").notNull(),
  streak: integer("streak").notNull(),
  lastAnsweredAt: text("last_answered_at").notNull(),
  lastCorrect: integer("last_correct").notNull(),
});

export const examSessions = sqliteTable("exam_sessions", {
  id: text("id").primaryKey(),
  examType: text("exam_type").notNull(),
  startedAt: text("started_at").notNull(),
  endsAt: text("ends_at").notNull(),
  finishedAt: text("finished_at"),
  questionIds: text("question_ids").notNull(),
  /** { [questionId]: choiceId } */
  responses: text("responses").notNull().default("{}"),
  flags: text("flags").notNull().default("[]"),
  score: integer("score"),
  total: integer("total").notNull(),
  passed: integer("passed"),
  /** composition et éventuels écarts à la répartition réglementaire */
  composition: text("composition").notNull(),
});

export const browseCursor = sqliteTable(
  "browse_cursor",
  {
    examType: text("exam_type").notNull(),
    filterKey: text("filter_key").notNull(),
    questionId: text("question_id").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.examType, t.filterKey] })],
);

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const contributions = sqliteTable("contributions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  createdAt: text("created_at").notNull(),
  examType: text("exam_type").notNull(),
  examMonth: text("exam_month"),
  topic: text("topic").notNull(),
  difficulty: text("difficulty"),
  details: text("details"),
  /** pending | approved | rejected */
  status: text("status").notNull().default("pending"),
  moderatedAt: text("moderated_at"),
});
