/**
 * Composition et notation des examens blancs, selon l'article 3 de l'arrêté du
 * 10 octobre 2025 (40 questions, répartition par thème et par notion, 32/40 pour réussir).
 */
import structure from "../../data/official/exam-structure.json";

export const EXAM_TOTAL = structure.totalQuestions; // 40
export const EXAM_DURATION_MIN = structure.durationMinutes; // 45
export const PASS_THRESHOLD = structure.passThreshold; // 32

export interface PoolItem {
  id: string;
  theme: string;
  notion: string;
  type: string;
}

export interface CompositionSlot {
  theme: string;
  notion: string;
  label: string;
  wanted: number;
  picked: number;
}

export interface Composition {
  questionIds: string[];
  slots: CompositionSlot[];
  /** écarts éventuels (vivier insuffisant pour une notion) */
  deviations: string[];
}

/** Mélange de Fisher-Yates avec générateur injectable (tests). */
export function shuffle<T>(arr: T[], rnd: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Mélange déterministe (même graine → même ordre), pour un ordre de réponses stable dans un examen. */
export function seededShuffle<T>(arr: T[], seed: string): T[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rnd = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
  return shuffle(arr, rnd);
}

/**
 * Tire les questions de chaque notion. `avoid` = questions des derniers examens,
 * utilisées seulement si le vivier est insuffisant (variété entre tentatives).
 */
export function composeExam(pool: PoolItem[], opts: { rnd?: () => number; avoid?: Set<string> } = {}): Composition {
  const rnd = opts.rnd ?? Math.random;
  const avoid = opts.avoid ?? new Set<string>();
  const used = new Set<string>();
  const slots: CompositionSlot[] = [];
  const deviations: string[] = [];
  const ordered: string[] = [];

  for (const th of structure.themes) {
    const themeIds: string[] = [];
    for (const n of th.notions) {
      const candidates = pool.filter((p) => p.theme === th.theme && p.notion === n.code && !used.has(p.id));
      const fresh = shuffle(candidates.filter((c) => !avoid.has(c.id)), rnd);
      const stale = shuffle(candidates.filter((c) => avoid.has(c.id)), rnd);
      let picked = [...fresh, ...stale].slice(0, n.count);
      if (picked.length < n.count) {
        // Repli : autres questions de connaissance du même thème
        const kindOk = (p: PoolItem) => (n.kind === "scenario" ? p.type === "practice_scenario" : p.type === "official_knowledge");
        const fallback = shuffle(pool.filter((p) => p.theme === th.theme && kindOk(p) && !used.has(p.id) && !picked.some((x) => x.id === p.id)), rnd);
        const extra = fallback.slice(0, n.count - picked.length);
        if (extra.length) deviations.push(`${n.label} : ${extra.length} question(s) complétée(s) par une autre notion du thème « ${th.theme} »`);
        picked = [...picked, ...extra];
        if (picked.length < n.count) deviations.push(`${n.label} : vivier insuffisant (${picked.length}/${n.count})`);
      }
      picked.forEach((p) => used.add(p.id));
      themeIds.push(...picked.map((p) => p.id));
      slots.push({ theme: th.theme, notion: n.code, label: n.label, wanted: n.count, picked: picked.length });
    }
    ordered.push(...shuffle(themeIds, rnd));
  }
  return { questionIds: ordered, slots, deviations };
}

export interface ScoreResult {
  score: number;
  total: number;
  passed: boolean;
  unanswered: number;
}

/** 1 point par bonne réponse, 0 pour une erreur ou une absence de réponse. */
export function scoreExam(questionIds: string[], responses: Record<string, string | undefined>, correctChoice: Record<string, string>): ScoreResult {
  let score = 0;
  let unanswered = 0;
  for (const id of questionIds) {
    const r = responses[id];
    if (!r) unanswered++;
    else if (r === correctChoice[id]) score++;
  }
  return { score, total: questionIds.length, passed: score >= PASS_THRESHOLD && questionIds.length === EXAM_TOTAL, unanswered };
}

/** Temps restant en secondes (0 si expiré). */
export function remainingSeconds(endsAt: string, now = new Date()): number {
  return Math.max(0, Math.floor((new Date(endsAt).getTime() - now.getTime()) / 1000));
}
