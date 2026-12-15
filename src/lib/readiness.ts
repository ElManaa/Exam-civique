/**
 * Indicateur de préparation, à critères transparents. Ce sont des objectifs
 * pédagogiques internes, jamais une garantie de réussite à l'examen officiel.
 */
export interface ReadinessInput {
  officialTotal: number;
  officialStudied: number;
  /** taux de réussite sur les 200 dernières réponses aux questions officielles (0..1) */
  recentKnowledgeRate: number | null;
  recentKnowledgeCount: number;
  /** scores des 5 derniers examens blancs terminés (du plus récent au plus ancien) */
  lastExamScores: number[];
  /** taux de réussite sur les 50 dernières mises en situation (0..1) */
  scenarioRate: number | null;
  scenarioCount: number;
}

export interface Criterion {
  key: string;
  label: string;
  target: string;
  value: string;
  progress: number; // 0..1
  met: boolean;
}

export interface Readiness {
  score: number; // 0..100
  level: "debut" | "en_cours" | "solide" | "avance";
  label: string;
  criteria: Criterion[];
}

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const pct = (x: number) => `${Math.round(x * 100)} %`;

export function computeReadiness(i: ReadinessInput): Readiness {
  const coverage = i.officialTotal ? i.officialStudied / i.officialTotal : 0;
  const examsAt36 = i.lastExamScores.slice(0, 3).filter((s) => s >= 36).length;
  const criteria: Criterion[] = [
    { key: "coverage", label: "Questions officielles étudiées", target: "100 %", value: `${i.officialStudied} / ${i.officialTotal}`, progress: clamp(coverage), met: coverage >= 1 },
    {
      key: "mastery",
      label: "Réussite récente sur les questions de connaissance",
      target: "≥ 90 % (sur au moins 100 réponses)",
      value: i.recentKnowledgeRate === null ? "—" : `${pct(i.recentKnowledgeRate)} (${i.recentKnowledgeCount} rép.)`,
      progress: i.recentKnowledgeRate === null ? 0 : clamp(i.recentKnowledgeRate / 0.9) * clamp(i.recentKnowledgeCount / 100),
      met: (i.recentKnowledgeRate ?? 0) >= 0.9 && i.recentKnowledgeCount >= 100,
    },
    { key: "exams", label: "Examens blancs récents à 36/40 ou plus", target: "3 sur les 3 derniers", value: `${examsAt36} / 3`, progress: examsAt36 / 3, met: examsAt36 >= 3 },
    {
      key: "scenarios",
      label: "Réussite sur les mises en situation",
      target: "≥ 85 % (sur au moins 30 réponses)",
      value: i.scenarioRate === null ? "—" : `${pct(i.scenarioRate)} (${i.scenarioCount} rép.)`,
      progress: i.scenarioRate === null ? 0 : clamp(i.scenarioRate / 0.85) * clamp(i.scenarioCount / 30),
      met: (i.scenarioRate ?? 0) >= 0.85 && i.scenarioCount >= 30,
    },
  ];
  const weights = { coverage: 0.3, mastery: 0.3, exams: 0.25, scenarios: 0.15 } as Record<string, number>;
  const score = Math.round(criteria.reduce((acc, c) => acc + c.progress * weights[c.key], 0) * 100);
  const met = criteria.filter((c) => c.met).length;
  const level = met === 4 ? "avance" : score >= 65 ? "solide" : score >= 25 ? "en_cours" : "debut";
  const label = {
    debut: "Début de préparation",
    en_cours: "Préparation en cours",
    solide: "Bonne progression — continuez les examens blancs",
    avance: "Préparation avancée (objectifs internes atteints)",
  }[level];
  return { score, level, label, criteria };
}
