"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { PoolItem, QData } from "@/lib/types";
import { THEMES, type ExamType } from "@/lib/constants";
import { loadPool, loadQuestion } from "@/lib/client-data";
import { getStore, setCursor, useStore } from "@/lib/local-store";
import { browseNext } from "@/lib/practice";
import { masteryOf } from "@/lib/srs";
import { NOTION_LABELS } from "@/lib/notion-labels";
import { QuestionCard } from "./QuestionCard";

/** Parcours de toutes les questions officielles, avec reprise à l'endroit exact. */
export function BrowseRunner({ exam, theme }: { exam: ExamType; theme?: string }) {
  const key = `${exam}:${theme ?? "all"}`;
  const [state, setState] = useState<{ total: number; studied: number; remaining: number; index: number; q: QData | null } | null>(null);
  const load = useCallback(
    async (after?: string) => {
      const pool = await loadPool(exam);
      const r = browseNext(pool, getStore(), key, theme, after);
      if (r.next) setCursor(key, r.next.id);
      setState({ ...r, q: r.next ? await loadQuestion(r.next.id) : null });
    },
    [exam, theme, key],
  );
  useEffect(() => {
    void load();
  }, [load]);
  if (!state) return <p className="text-muted">Chargement…</p>;
  return (
    <div className="space-y-3">
      <div className="card p-4">
        <p className="font-semibold" data-testid="browse-progress">
          {state.studied} / {state.total} questions de connaissance révisées
        </p>
        <p className="text-sm text-muted">
          {state.remaining} question(s) restante(s) à maîtriser · position {state.index} / {state.total} dans la liste officielle
        </p>
        <div className="mt-2 h-2 rounded-full bg-surface-2 overflow-hidden" aria-hidden>
          <div className="h-full bg-bleu" style={{ width: `${(state.studied / Math.max(1, state.total)) * 100}%` }} />
        </div>
      </div>
      {state.q ? (
        <QuestionCard q={state.q} exam={exam} mode="parcours" onNext={() => load(state.q!.id)} />
      ) : (
        <div className="card p-6 text-center">🎉 Toutes les questions de cette sélection sont maîtrisées. Elles reviendront dans la révision intelligente.</div>
      )}
    </div>
  );
}

const MASTERY: Record<string, [string, string]> = {
  mastered: ["Maîtrisée", "bg-ok-soft text-ok"],
  fragile: ["Fragile", "bg-warn-soft text-warn"],
  unknown: ["Non vue", "bg-surface-2 text-muted"],
};

/** Liste complète filtrable, avec le statut de maîtrise de ce navigateur. */
export function BrowseList({ exam, theme }: { exam: ExamType; theme?: string }) {
  const store = useStore();
  const [pool, setPool] = useState<PoolItem[] | null>(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  useEffect(() => {
    void loadPool(exam).then(setPool);
  }, [exam]);
  const list = useMemo(
    () =>
      (pool ?? [])
        .filter((p) => p.type === "official_knowledge" && (!theme || p.theme === theme))
        .map((p) => ({ ...p, mastery: masteryOf(store.srs[p.id]) }))
        .filter((p) => (!status || p.mastery === status) && (!q || p.text.toLowerCase().includes(q.toLowerCase())))
        .sort((a, b) => a.position - b.position),
    [pool, theme, status, q, store.srs],
  );
  if (!pool) return <p className="text-muted">Chargement…</p>;
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher dans les libellés…" aria-label="Rechercher" className="flex-1 min-w-48 rounded-lg border border-border bg-surface px-3 py-2" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Statut" className="rounded-lg border border-border bg-surface px-2 py-2">
          <option value="">Tous statuts</option>
          <option value="unknown">Non vues</option>
          <option value="fragile">Fragiles</option>
          <option value="mastered">Maîtrisées</option>
        </select>
      </div>
      <p className="text-sm text-muted">{list.length} question(s)</p>
      <ol className="card divide-y divide-border">
        {list.map((p) => (
          <li key={p.id} className="p-3 flex gap-3 items-start">
            <span className="text-xs text-muted w-10 shrink-0 pt-0.5">n° {p.position}</span>
            <div className="flex-1">
              <p>{p.text}</p>
              <p className="text-xs text-muted mt-1">
                {THEMES.find((t) => t.name === p.theme)?.short ?? p.theme} · {NOTION_LABELS[p.notion] ?? p.notion}
                {p.shared ? " · commune à plusieurs mentions" : ""}
                {p.confidence === "needs_review" ? " · réponse à confirmer" : ""}
              </p>
            </div>
            <span className={`chip ${MASTERY[p.mastery][1]}`}>{MASTERY[p.mastery][0]}</span>
          </li>
        ))}
      </ol>
      <p className="text-xs text-muted">
        Chaque question a sa fiche détaillée avec la réponse expliquée : voir <Link className="underline" href="/questions">toutes les questions et réponses</Link>.
      </p>
    </>
  );
}
