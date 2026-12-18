"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { RequireExam } from "./ExamChoice";
import { PracticeRunner } from "./PracticeRunner";
import { loadPool } from "@/lib/client-data";
import { useStore } from "@/lib/local-store";
import type { PracticeMode } from "@/lib/practice";
import { examLabel } from "@/lib/constants";

export function TrainingRunner(props: { mode: string; theme?: string; limit?: number; askConfidence?: boolean; emptyMessage: string }) {
  return (
    <RequireExam>
      {(exam) => (
        <>
          <p className="text-xs text-muted -mt-2">Mention : {examLabel(exam)}</p>
          <PracticeRunner key={`${exam}-${props.mode}-${props.theme}-${props.limit}`} exam={exam} mode={props.mode as PracticeMode} theme={props.theme} limit={props.limit} askConfidence={props.askConfidence} emptyMessage={props.emptyMessage} />
        </>
      )}
    </RequireExam>
  );
}

function ModeCard({ href, title, desc }: { href: string; title: string; desc: string }) {
  return (
    <Link href={href} className="card p-5 hover:border-bleu transition block">
      <p className="font-semibold">{title}</p>
      <p className="text-sm text-muted mt-1">{desc}</p>
    </Link>
  );
}

/** Cartes des modes, avec les compteurs de ce navigateur. */
export function TrainingCounts() {
  const store = useStore();
  const [poolIds, setPoolIds] = useState<Set<string> | null>(null);
  useEffect(() => {
    if (store.exam) void loadPool(store.exam).then((p) => setPoolIds(new Set(p.map((x) => x.id))));
  }, [store.exam]);
  const now = Date.now();
  const entries = Object.entries(store.srs).filter(([id]) => !poolIds || poolIds.has(id));
  const due = entries.filter(([, s]) => new Date(s.dueAt).getTime() <= now).length;
  const errors = entries.filter(([, s]) => s.lastCorrect === 0).length;
  return (
    <RequireExam>
      {() => (
        <div className="grid gap-3 sm:grid-cols-2">
          <ModeCard href="/entrainement?mode=libre" title="🎯 Entraînement libre" desc="Questions variées, correction immédiate. Priorité aux questions à revoir et jamais vues." />
          <ModeCard href="/entrainement?mode=revision" title={`🧠 Révision intelligente (${due} à revoir)`} desc="Uniquement les questions dont la date de révision est arrivée (répétition espacée)." />
          <ModeCard href="/entrainement?mode=erreurs" title={`🔁 Réviser mes erreurs (${errors})`} desc="Les questions dont votre dernière réponse était fausse." />
          <ModeCard href="/entrainement?mode=difficiles" title="🧗 Questions difficiles" desc="Questions ratées plusieurs fois ou marquées difficiles." />
          <ModeCard href="/entrainement?mode=situations" title="🧩 Mises en situation" desc="Exercices reconstitués à partir du référentiel officiel (non officiels)." />
          <ModeCard href="/entrainement?mode=libre&confiance=1" title="🎚️ Libre avec confiance déclarée" desc="Indiquez « Sûr / Hésitant / Au hasard » : une bonne réponse devinée ne compte pas comme acquise." />
        </div>
      )}
    </RequireExam>
  );
}
