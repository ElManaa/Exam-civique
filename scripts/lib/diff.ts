import type { OfficialEntry } from "./official-sources";

export interface ListDiff {
  added: OfficialEntry[];
  removed: OfficialEntry[];
  modified: { before: OfficialEntry; after: OfficialEntry; similarity: number }[];
  unchanged: number;
}

/** Similarité normalisée (0..1) basée sur la distance de Levenshtein entre clés. */
export function similarity(a: string, b: string): number {
  if (a === b) return 1;
  const m = a.length, n = b.length;
  if (!m || !n) return 0;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return 1 - prev[n] / Math.max(m, n);
}

/**
 * Compare deux versions d'une liste. Une question absente de l'ancienne liste mais
 * très proche (similarité ≥ 0,8) d'une question retirée est classée « modifiée ».
 */
export function diffLists(before: OfficialEntry[], after: OfficialEntry[]): ListDiff {
  const beforeKeys = new Set(before.map((e) => e.key));
  const afterKeys = new Set(after.map((e) => e.key));
  let added = after.filter((e) => !beforeKeys.has(e.key));
  let removed = before.filter((e) => !afterKeys.has(e.key));
  const modified: ListDiff["modified"] = [];
  for (const a of [...added]) {
    let best: { e: OfficialEntry; s: number } | null = null;
    for (const r of removed) {
      const s = similarity(a.key, r.key);
      if (s >= 0.8 && (!best || s > best.s)) best = { e: r, s };
    }
    if (best) {
      modified.push({ before: best.e, after: a, similarity: Math.round(best.s * 100) / 100 });
      added = added.filter((x) => x !== a);
      removed = removed.filter((x) => x !== best!.e);
    }
  }
  return { added, removed, modified, unchanged: after.length - added.length - modified.length };
}
