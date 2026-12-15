/**
 * Répétition espacée : système de Leitner à 7 boîtes, enrichi de règles SM-2.
 *
 * - Une erreur renvoie la question en boîte 1 (revient 10 minutes plus tard) et
 *   diminue le facteur de facilité (ease).
 * - Une bonne réponse fait monter d'une boîte ; l'intervalle de base de la boîte
 *   est multiplié par le facteur de facilité (réussites régulières → intervalles
 *   plus longs), par la difficulté de la question et par la confiance déclarée.
 * - Une bonne réponse « au hasard » (confiance 1) ne fait pas monter de boîte.
 */
export interface SrsState {
  box: number; // 0 = jamais vue, 1..6
  ease: number; // facteur ×100 (250 = 2,5) ; borné 130..300
  intervalMin: number;
  dueAt: string;
  reps: number;
  lapses: number;
  streak: number;
  lastAnsweredAt: string;
  lastCorrect: number;
}

/** Intervalles de base par boîte, en minutes : 10 min, 1 j, 3 j, 7 j, 16 j, 35 j */
export const BOX_INTERVALS_MIN = [0, 10, 1440, 3 * 1440, 7 * 1440, 16 * 1440, 35 * 1440];
export const MAX_BOX = 6;

const DIFFICULTY_FACTOR: Record<string, number> = { easy: 1.2, medium: 1, hard: 0.8 };

export function initialState(now: Date): SrsState {
  return { box: 0, ease: 250, intervalMin: 0, dueAt: now.toISOString(), reps: 0, lapses: 0, streak: 0, lastAnsweredAt: now.toISOString(), lastCorrect: 0 };
}

export function review(prev: SrsState | null, correct: boolean, now: Date, opts: { difficulty?: string; confidence?: number | null } = {}): SrsState {
  const s = prev ?? initialState(now);
  const conf = opts.confidence ?? null;
  let { box, ease, lapses, streak } = s;
  if (!correct) {
    box = 1;
    lapses += 1;
    streak = 0;
    ease = Math.max(130, ease - 20);
  } else {
    streak += 1;
    if (conf === 1) {
      box = Math.max(1, box); // réponse devinée : on ne progresse pas
    } else {
      box = Math.min(MAX_BOX, box + 1);
      ease = Math.min(300, ease + (conf === 3 ? 5 : 0));
    }
  }
  const base = BOX_INTERVALS_MIN[box];
  const easeFactor = box <= 1 ? 1 : ease / 250;
  const confFactor = correct && conf === 2 ? 0.8 : 1;
  const intervalMin = Math.max(correct ? 10 : 10, Math.round(base * easeFactor * (DIFFICULTY_FACTOR[opts.difficulty ?? "medium"] ?? 1) * confFactor));
  return {
    box,
    ease,
    intervalMin,
    dueAt: new Date(now.getTime() + intervalMin * 60000).toISOString(),
    reps: s.reps + 1,
    lapses,
    streak,
    lastAnsweredAt: now.toISOString(),
    lastCorrect: correct ? 1 : 0,
  };
}

export type Mastery = "mastered" | "fragile" | "unknown";

/** Maîtrisée : boîte ≥ 4 et dernière réponse juste. Fragile : déjà vue mais pas maîtrisée. */
export function masteryOf(s: Pick<SrsState, "box" | "lastCorrect"> | null | undefined): Mastery {
  if (!s || s.box === 0) return "unknown";
  if (s.box >= 4 && s.lastCorrect) return "mastered";
  return "fragile";
}

/** Priorité de révision : plus le score est élevé, plus la question doit revenir vite. */
export function priority(s: SrsState | null, now: Date): number {
  if (!s) return 50; // jamais vue
  const overdueMin = (now.getTime() - new Date(s.dueAt).getTime()) / 60000;
  const due = overdueMin >= 0 ? 100 + Math.min(100, overdueMin / Math.max(10, s.intervalMin)) : -1;
  return due + s.lapses * 5 - s.box * 3;
}
