"use client";
import { useCallback, useEffect, useState } from "react";
import type { QuestionView } from "@/lib/repo";
import { QuestionCard } from "./QuestionCard";

interface State {
  total: number;
  studied: number;
  remaining: number;
  index: number;
  question: QuestionView | null;
}

/** Mode B : parcours de toutes les questions officielles, reprise à l'endroit exact. */
export function BrowseRunner({ exam, theme }: { exam: string; theme?: string }) {
  const [s, setS] = useState<State | null>(null);
  const load = useCallback(
    async (after?: string) => {
      const p = new URLSearchParams({ exam });
      if (theme) p.set("theme", theme);
      if (after) p.set("after", after);
      const r = await fetch(`/api/browse/next?${p}`, { cache: "no-store" });
      setS(await r.json());
    },
    [exam, theme],
  );
  useEffect(() => {
    void load();
  }, [load]);
  if (!s) return <p className="text-muted">Chargement…</p>;
  return (
    <div className="space-y-3">
      <div className="card p-4">
        <p className="font-semibold" data-testid="browse-progress">
          {s.studied} / {s.total} questions de connaissance révisées
        </p>
        <p className="text-sm text-muted">{s.remaining} question(s) restante(s) à maîtriser · position {s.index} / {s.total} dans la liste officielle</p>
        <div className="mt-2 h-2 rounded-full bg-surface-2 overflow-hidden" aria-hidden>
          <div className="h-full bg-bleu" style={{ width: `${(s.studied / Math.max(1, s.total)) * 100}%` }} />
        </div>
      </div>
      {s.question ? (
        <QuestionCard q={s.question} exam={exam} mode="parcours" onNext={() => load(s.question!.id)} />
      ) : (
        <div className="card p-6 text-center">🎉 Toutes les questions de cette sélection sont maîtrisées. Elles reviendront dans la révision intelligente.</div>
      )}
    </div>
  );
}
