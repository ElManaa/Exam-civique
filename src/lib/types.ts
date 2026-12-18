import type { ExamType } from "./constants";

/** Données complètes d'une question, servies en JSON statique (/api/q/[id]). */
export interface QData {
  id: string;
  slug: string | null;
  type: "official_knowledge" | "practice_scenario";
  /** libellé de référence */
  text: string;
  theme: string;
  notion: string;
  subcategory: string;
  difficulty: string;
  confidence: string;
  reviewReason: string | null;
  /** libellé, thème et notion propres à chaque mention où la question figure */
  exams: Partial<Record<ExamType, { text: string; theme: string; notion: string; position: number }>>;
  choices: { id: string; text: string }[];
  correctChoiceId: string;
  explanation: string;
  memoryTip: string;
  commonMistake: string | null;
  referenceUrl: string;
  referenceTitle: string;
  sourceUrl: string;
  sourceTitle: string;
  sourceVerifiedAt: string;
}

/** Entrée légère du vivier d'une mention (/api/pool/[exam]). */
export interface PoolItem {
  id: string;
  type: "official_knowledge" | "practice_scenario";
  theme: string;
  notion: string;
  difficulty: string;
  confidence: string;
  position: number;
  text: string;
  shared: boolean;
}

/** Correction calculée côté navigateur. */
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

export function correctionFor(q: QData, choiceId: string | null): Correction {
  return {
    correct: !!choiceId && choiceId === q.correctChoiceId,
    correctChoiceId: q.correctChoiceId,
    correctText: q.choices.find((c) => c.id === q.correctChoiceId)!.text,
    chosenText: choiceId ? q.choices.find((c) => c.id === choiceId)?.text ?? null : null,
    explanation: q.explanation,
    memoryTip: q.memoryTip,
    commonMistake: q.commonMistake,
    referenceUrl: q.referenceUrl,
    referenceTitle: q.referenceTitle,
  };
}

/** Libellé et thème de la question pour une mention donnée. */
export function viewFor(q: QData, exam: ExamType) {
  const e = q.exams[exam];
  return { text: e?.text ?? q.text, theme: e?.theme ?? q.theme };
}
