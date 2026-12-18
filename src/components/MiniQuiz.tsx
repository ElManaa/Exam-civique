"use client";
import { useEffect, useState } from "react";
import type { QData } from "@/lib/types";
import { loadQuestion } from "@/lib/client-data";
import { useStore } from "@/lib/local-store";
import { QuestionCard } from "./QuestionCard";

/** Mini-QCM : enchaîne les questions liées ; utilise la mention choisie, ou une mention où figure la question. */
export function MiniQuiz({ ids }: { ids: string[] }) {
  const store = useStore();
  const [i, setI] = useState(0);
  const [q, setQ] = useState<QData | null>(null);
  useEffect(() => {
    if (i < ids.length) void loadQuestion(ids[i]).then(setQ);
  }, [i, ids]);
  if (!ids.length) return null;
  if (i >= ids.length) return <p className="card p-4 text-center">Mini-QCM terminé ✔ — vos réponses alimentent votre révision intelligente.</p>;
  if (!q) return <p className="text-muted">Chargement…</p>;
  const exam = store.exam && q.exams[store.exam] ? store.exam : ((Object.keys(q.exams)[0] as typeof store.exam) ?? store.exam ?? "CR");
  return <QuestionCard q={q} exam={exam!} mode="fiche" header={<p className="text-xs text-muted mb-2">Mini-QCM {i + 1} / {ids.length}</p>} onNext={() => { setQ(null); setI(i + 1); }} />;
}
