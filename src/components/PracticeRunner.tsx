"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Correction, QuestionView } from "@/lib/repo";
import { QuestionCard } from "./QuestionCard";

/** Modes A (libre), D (révision, erreurs, difficiles) et E (rapide, N questions). */
export function PracticeRunner({ exam, mode, theme, limit, askConfidence, emptyMessage }: { exam: string; mode: string; theme?: string; limit?: number; askConfidence?: boolean; emptyMessage: string }) {
  const [q, setQ] = useState<QuestionView | null | undefined>(undefined);
  const [seen, setSeen] = useState<string[]>([]);
  const [stats, setStats] = useState({ n: 0, ok: 0, streak: 0 });
  const [done, setDone] = useState(false);

  const load = useCallback(
    async (exclude: string[]) => {
      const p = new URLSearchParams({ exam, mode, exclude: exclude.slice(-200).join(",") });
      if (theme) p.set("theme", theme);
      const r = await fetch(`/api/practice/next?${p}`, { cache: "no-store" });
      setQ((await r.json()).question);
    },
    [exam, mode, theme],
  );
  useEffect(() => {
    void load([]);
  }, [load]);

  if (q === undefined) return <p className="text-muted">Chargement…</p>;
  if (done)
    return (
      <div className="card p-6 text-center space-y-3 anim-pop">
        <p className="text-4xl">{stats.ok / stats.n >= 0.8 ? "🎉" : "💪"}</p>
        <p className="text-2xl font-bold">
          {stats.ok} / {stats.n} bonnes réponses
        </p>
        <p className="text-muted">Les questions ratées reviendront plus tôt dans vos révisions.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <button className="btn btn-primary" onClick={() => { setStats({ n: 0, ok: 0, streak: 0 }); setSeen([]); setDone(false); void load([]); }}>Nouvelle série</button>
          <Link className="btn btn-ghost" href="/entrainement?mode=erreurs">Réviser mes erreurs</Link>
        </div>
      </div>
    );
  if (q === null)
    return (
      <div className="card p-6 text-center space-y-3">
        <p>{emptyMessage}</p>
        <Link className="btn btn-primary" href="/entrainement">Retour aux modes d&apos;entraînement</Link>
      </div>
    );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm text-muted" aria-live="polite">
        <span>
          {limit ? `Question ${Math.min(stats.n + 1, limit)} / ${limit}` : `${stats.n} réponse(s) dans cette session`} · {stats.ok} juste(s)
        </span>
        {stats.streak >= 3 && <span className="chip bg-ok-soft text-ok">🔥 Série de {stats.streak}</span>}
      </div>
      {limit && (
        <div className="h-2 rounded-full bg-surface-2 overflow-hidden" aria-hidden>
          <div className="h-full bg-bleu transition-all" style={{ width: `${(stats.n / limit) * 100}%` }} />
        </div>
      )}
      <QuestionCard
        q={q}
        exam={exam}
        mode={mode}
        askConfidence={askConfidence}
        onAnswered={(c: Correction) => setStats((s) => ({ n: s.n + 1, ok: s.ok + (c.correct ? 1 : 0), streak: c.correct ? s.streak + 1 : 0 }))}
        onNext={() => {
          const ex = [...seen, q.id];
          setSeen(ex);
          if (limit !== undefined && stats.n >= limit) setDone(true);
          else void load(ex);
        }}
      />
    </div>
  );
}
