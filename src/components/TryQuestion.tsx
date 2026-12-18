"use client";
import { useEffect, useState } from "react";
import type { QData } from "@/lib/types";
import { loadQuestion } from "@/lib/client-data";
import { useStore } from "@/lib/local-store";
import type { ExamType } from "@/lib/constants";
import { QuestionCard } from "./QuestionCard";

/** « Testez-vous » sur une page question : QCM interactif, enregistré dans la progression locale. */
export function TryQuestion({ id }: { id: string }) {
  const store = useStore();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState<QData | null>(null);
  useEffect(() => {
    if (open && !q) void loadQuestion(id).then(setQ);
  }, [open, q, id]);
  if (!open)
    return (
      <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
        🎯 Me tester sur cette question (QCM)
      </button>
    );
  if (!q) return <p className="text-muted">Chargement…</p>;
  const exam = (store.exam && q.exams[store.exam] ? store.exam : Object.keys(q.exams)[0]) as ExamType;
  return <QuestionCard q={q} exam={exam} mode="fiche" />;
}
