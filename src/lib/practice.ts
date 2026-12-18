/**
 * Logique d'entraînement exécutée dans le navigateur : choix de la prochaine question,
 * statistiques et stratégie, à partir du vivier (JSON statique) et du stockage local.
 * Fonctions pures, testées unitairement.
 */
import type { ExamType } from "./constants";
import { THEMES } from "./constants";
import type { PoolItem } from "./types";
import type { Store } from "./local-store";
import { masteryOf, priority } from "./srs";
import { computeReadiness } from "./readiness";
import { shuffle } from "./exam";

export type PracticeMode = "libre" | "rapide" | "erreurs" | "difficiles" | "revision" | "situations";

export function pickNext(pool: PoolItem[], store: Pick<Store, "srs">, mode: PracticeMode, opts: { theme?: string; exclude?: string[]; now?: Date; rnd?: () => number } = {}): string | null {
  const now = opts.now ?? new Date();
  const rnd = opts.rnd ?? Math.random;
  const exclude = new Set(opts.exclude ?? []);
  let c = pool.filter((p) => !exclude.has(p.id) && (!opts.theme || p.theme === opts.theme));
  if (mode === "situations") c = c.filter((p) => p.type === "practice_scenario");
  const st = (id: string) => store.srs[id] ?? null;
  if (mode === "erreurs") c = c.filter((p) => st(p.id) && st(p.id)!.lastCorrect === 0);
  if (mode === "difficiles") c = c.filter((p) => (st(p.id) && st(p.id)!.lapses >= 2) || (p.difficulty === "hard" && (!st(p.id) || st(p.id)!.box < 4)));
  if (mode === "revision") c = c.filter((p) => st(p.id) && new Date(st(p.id)!.dueAt) <= now);
  if (!c.length) return null;
  // Ne pas répéter inutilement les questions maîtrisées qui ne sont pas encore dues
  const notMastered = c.filter((p) => !(st(p.id) && st(p.id)!.box >= 4 && new Date(st(p.id)!.dueAt) > now));
  if (notMastered.length) c = notMastered;
  const scored = shuffle(c, rnd).map((p) => ({ p, s: priority(st(p.id), now) + rnd() * 10 }));
  scored.sort((a, b) => b.s - a.s);
  return scored[0].p.id;
}

export function dashboard(pool: PoolItem[], store: Store, exam: ExamType, now = new Date()) {
  const official = pool.filter((p) => p.type === "official_knowledge");
  const officialIds = new Set(official.map((p) => p.id));
  const answeredIds = new Set(store.answers.map((a) => a.q));
  const officialStudied = official.filter((p) => answeredIds.has(p.id)).length;
  const mastery = { mastered: 0, fragile: 0, unknown: 0 };
  for (const p of official) mastery[masteryOf(store.srs[p.id])]++;
  const ans = store.answers.filter((a) => a.e === exam);
  const rate = (xs: { ok: number }[]) => (xs.length ? xs.reduce((s, a) => s + a.ok, 0) / xs.length : null);
  const byTheme = THEMES.map((t) => {
    const xs = ans.filter((a) => a.th === t.name);
    return { theme: t.name, slug: t.slug, answered: xs.length, rate: rate(xs) };
  });
  const weakest = byTheme.filter((t) => t.answered >= 5).sort((a, b) => (a.rate ?? 1) - (b.rate ?? 1)).slice(0, 2);
  const exams = store.exams.filter((e) => e.exam === exam && e.finishedAt).sort((a, b) => b.finishedAt!.localeCompare(a.finishedAt!));
  const last5 = exams.slice(0, 5).map((e) => e.score ?? 0);
  const recentK = ans.filter((a) => a.k === "o").slice(-200);
  const recentS = ans.filter((a) => a.k === "s").slice(-50);
  const poolIds = new Set(pool.map((p) => p.id));
  const due = Object.entries(store.srs).filter(([id, s]) => poolIds.has(id) && new Date(s.dueAt) <= now).length;
  const errors = Object.entries(store.srs).filter(([id, s]) => poolIds.has(id) && s.lastCorrect === 0).length;
  const since = new Date(now.getTime() - 13 * 86400000).toISOString().slice(0, 10);
  const dayMap = new Map<string, { n: number; ok: number }>();
  for (const a of ans) {
    const d = a.t.slice(0, 10);
    if (d < since) continue;
    const v = dayMap.get(d) ?? { n: 0, ok: 0 };
    v.n++;
    v.ok += a.ok;
    dayMap.set(d, v);
  }
  const ms = ans.filter((a) => a.ms != null).map((a) => a.ms!);
  const scenarioRate = rate(recentS);
  const readiness = computeReadiness({
    officialTotal: official.length,
    officialStudied,
    recentKnowledgeRate: rate(recentK),
    recentKnowledgeCount: recentK.length,
    lastExamScores: last5,
    scenarioRate,
    scenarioCount: recentS.length,
  });
  return {
    officialTotal: official.length,
    officialStudied,
    coverage: official.length ? officialStudied / official.length : 0,
    mastery,
    answers: ans.length,
    successRate: rate(ans),
    firstAttemptRate: rate(ans.filter((a) => a.f)),
    unseenRate: rate(ans.filter((a) => a.f && a.m !== "examen")),
    avgResponseMs: ms.length ? ms.reduce((a, b) => a + b, 0) / ms.length : null,
    byTheme,
    weakest,
    exams,
    avgLast5: last5.length ? last5.reduce((a, b) => a + b, 0) / last5.length : null,
    days: [...dayMap.entries()].map(([day, v]) => ({ day, ...v })),
    due,
    errors,
    scenarioRate,
    readiness,
    strategy: strategy(byTheme, scenarioRate, due, official.length - officialStudied),
    officialIds,
  };
}

export function strategy(byTheme: { theme: string; answered: number; rate: number | null }[], scenarioRate: number | null, due: number, unseen: number): string[] {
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

/** Parcours complet : prochaine question non maîtrisée à partir du curseur. */
export function browseNext(pool: PoolItem[], store: Pick<Store, "srs" | "cursors">, key: string, theme?: string, after?: string) {
  const list = pool.filter((p) => p.type === "official_knowledge" && (!theme || p.theme === theme)).sort((a, b) => a.position - b.position);
  const m = (id: string) => masteryOf(store.srs[id]);
  const total = list.length;
  const studied = list.filter((x) => m(x.id) !== "unknown").length;
  const cursor = after ?? store.cursors[key];
  let start = cursor ? list.findIndex((x) => x.id === cursor) + (after ? 1 : 0) : 0;
  if (start < 0) start = 0;
  const ordered = [...list.slice(start), ...list.slice(0, start)];
  const next = ordered.find((x) => m(x.id) !== "mastered") ?? null;
  return { total, studied, remaining: list.filter((x) => m(x.id) !== "mastered").length, index: next ? list.findIndex((x) => x.id === next.id) + 1 : total, next };
}
