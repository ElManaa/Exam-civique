export type ExamType = "CR" | "CSP" | "NAT";

export const EXAM_TYPES: { code: ExamType; label: string; short: string }[] = [
  { code: "CR", label: "Carte de résident", short: "Carte de résident" },
  { code: "NAT", label: "Naturalisation", short: "Naturalisation" },
  { code: "CSP", label: "Carte de séjour pluriannuelle", short: "Carte pluriannuelle" },
];

export const examLabel = (c: string) => EXAM_TYPES.find((e) => e.code === c)?.label ?? c;
export const isExamType = (x: unknown): x is ExamType => x === "CR" || x === "CSP" || x === "NAT";

export const THEMES = [
  { name: "Principes et valeurs de la République", slug: "principes", short: "Principes et valeurs", color: "bleu" },
  { name: "Système institutionnel et politique", slug: "institutions", short: "Institutions", color: "bleu" },
  { name: "Droits et devoirs", slug: "droits", short: "Droits et devoirs", color: "rouge" },
  { name: "Histoire, géographie et culture", slug: "histoire", short: "Histoire, géo, culture", color: "rouge" },
  { name: "Vivre dans la société française", slug: "societe", short: "Vivre en France", color: "bleu" },
] as const;

export const themeBySlug = (s: string) => THEMES.find((t) => t.slug === s);
export const themeByName = (n: string) => THEMES.find((t) => t.name === n);

export const TYPE_LABELS: Record<string, string> = {
  official_knowledge: "Question officielle",
  practice_scenario: "Mise en situation — exercice reconstitué (non officiel)",
  community_report: "Signalement de candidat (non vérifié)",
};

/** Pages SEO par mention */
export const MENTION_SLUGS: { slug: string; code: ExamType; title: string; level: string; who: string }[] = [
  { slug: "carte-de-resident", code: "CR", title: "carte de résident", level: "B1", who: "les personnes qui demandent une première carte de résident (10 ans)" },
  { slug: "carte-de-sejour-pluriannuelle", code: "CSP", title: "carte de séjour pluriannuelle", level: "A2", who: "les personnes qui demandent une première carte de séjour pluriannuelle" },
  { slug: "naturalisation", code: "NAT", title: "naturalisation", level: "B2", who: "les personnes qui demandent la nationalité française par décret (naturalisation ou réintégration)" },
];
export const mentionBySlug = (s: string) => MENTION_SLUGS.find((m) => m.slug === s);
export const mentionByCode = (c: string) => MENTION_SLUGS.find((m) => m.code === c);
