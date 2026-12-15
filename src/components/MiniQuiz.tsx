"use client";
import { useEffect, useState } from "react";
import type { QuestionView } from "@/lib/repo";
import { QuestionCard } from "./QuestionCard";

/** Mini-QCM à la fin d'une fiche : enchaîne les questions liées. */
export function MiniQuiz({ ids, exam }: { ids: string[]; exam: string }) {
  const [i, setI] = useState(0);
  const [q, setQ] = useState<QuestionView | null>(null);
  useEffect(() => {
    if (i >= ids.length) return;
    fetch(`/api/question?id=${ids[i]}&exam=${exam}`).then((r) => r.json()).then((d) => setQ(d.question));
  }, [i, ids, exam]);
  if (!ids.length) return null;
  if (i >= ids.length) return <p className="card p-4 text-center">Mini-QCM terminé ✔ — vos réponses alimentent la révision intelligente.</p>;
  if (!q) return <p className="text-muted">Chargement…</p>;
  return <QuestionCard q={q} exam={exam} mode="fiche" header={<p className="text-xs text-muted mb-2">Mini-QCM {i + 1} / {ids.length}</p>} onNext={() => { setQ(null); setI(i + 1); }} />;
}
