"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { QuestionView } from "@/lib/repo";
import { TypeBadge } from "./QuestionCard";

const LETTERS = ["A", "B", "C", "D"];
const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export function ExamRunner({ id, questions, endsAt, initialResponses, initialFlags, serverNow }: { id: string; questions: QuestionView[]; endsAt: string; initialResponses: Record<string, string>; initialFlags: string[]; serverNow: string }) {
  const router = useRouter();
  const [idx, setIdx] = useState(0);
  const [responses, setResponses] = useState(initialResponses);
  const [flags, setFlags] = useState<string[]>(initialFlags);
  const [finishing, setFinishing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  // corrige un éventuel décalage d'horloge entre serveur et navigateur
  const skew = useRef(new Date(serverNow).getTime() - Date.now());
  const remaining = () => Math.max(0, Math.floor((new Date(endsAt).getTime() - (Date.now() + skew.current)) / 1000));
  const [left, setLeft] = useState(remaining());

  const finish = useCallback(async () => {
    if (finishing) return;
    setFinishing(true);
    await fetch(`/api/exam/${id}/finish`, { method: "POST" });
    router.refresh();
  }, [finishing, id, router]);

  useEffect(() => {
    const t = setInterval(() => {
      const r = remaining();
      setLeft(r);
      if (r <= 0) {
        clearInterval(t);
        void finish();
      }
    }, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const q = questions[idx];
  async function choose(choiceId: string) {
    const next = { ...responses, [q.id]: choiceId };
    setResponses(next);
    const r = await fetch(`/api/exam/${id}/answer`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ questionId: q.id, choiceId }) });
    if (r.status === 409) void finish();
  }
  async function toggleFlag() {
    const on = !flags.includes(q.id);
    setFlags(on ? [...flags, q.id] : flags.filter((f) => f !== q.id));
    await fetch(`/api/exam/${id}/answer`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ questionId: q.id, choiceId: responses[q.id] ?? null, flagged: on }) });
  }
  const answered = Object.keys(responses).length;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
      <div className="space-y-3">
        <div className="card p-3 flex items-center justify-between sticky top-[118px] z-10">
          <span className="font-semibold">Question {idx + 1} / {questions.length}</span>
          <span className={`font-mono text-lg font-bold ${left < 300 ? "text-rouge" : ""}`} role="timer" aria-live="off" data-testid="timer">⏱ {fmt(left)}</span>
        </div>
        <article className="card p-5 sm:p-6">
          <div className="mb-3 flex flex-wrap justify-between gap-2">
            <TypeBadge q={q} />
            <span className="text-xs text-muted">{q.theme}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-semibold leading-snug">{q.text}</h2>
          <ol className="mt-5 grid gap-3">
            {q.choices.map((c, i) => (
              <li key={c.id}>
                <button
                  type="button"
                  data-testid="exam-choice"
                  onClick={() => choose(c.id)}
                  aria-pressed={responses[q.id] === c.id}
                  className={`w-full text-left rounded-xl border-2 px-4 py-3.5 flex gap-3 ${responses[q.id] === c.id ? "border-bleu bg-bleu-soft" : "border-border hover:border-bleu"}`}
                >
                  <span className="font-bold text-bleu w-6">{LETTERS[i]}.</span>
                  <span>{c.text}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="mt-5 flex flex-wrap gap-2">
            <button className="btn btn-ghost" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>← Précédente</button>
            <button className="btn btn-ghost" onClick={toggleFlag}>{flags.includes(q.id) ? "🚩 Marquée" : "🏳 Marquer pour revoir"}</button>
            {idx < questions.length - 1 ? (
              <button className="btn btn-primary ml-auto" onClick={() => setIdx(idx + 1)} data-testid="exam-next">{responses[q.id] ? "Suivante →" : "Passer →"}</button>
            ) : (
              <button className="btn btn-danger ml-auto" onClick={() => setConfirm(true)}>Terminer l&apos;examen</button>
            )}
          </div>
        </article>
      </div>
      <aside className="card p-4 h-fit">
        <p className="text-sm font-semibold mb-2">Navigation ({answered}/{questions.length} répondues)</p>
        <div className="grid grid-cols-8 lg:grid-cols-5 gap-1.5">
          {questions.map((x, i) => (
            <button
              key={x.id}
              onClick={() => setIdx(i)}
              aria-label={`Question ${i + 1}${responses[x.id] ? ", répondue" : ""}${flags.includes(x.id) ? ", marquée" : ""}`}
              className={`h-9 rounded-lg text-sm font-semibold border ${i === idx ? "ring-2 ring-bleu" : ""} ${responses[x.id] ? "bg-bleu text-surface border-bleu" : "border-border"} ${flags.includes(x.id) ? "outline-2 outline-rouge" : ""}`}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <button className="btn btn-danger w-full mt-4" onClick={() => setConfirm(true)} data-testid="exam-finish">Terminer l&apos;examen</button>
        <p className="text-xs text-muted mt-2">Les corrections s&apos;affichent à la fin. L&apos;examen se termine automatiquement à la fin du temps imparti.</p>
      </aside>
      {confirm && (
        <div className="fixed inset-0 z-30 bg-black/40 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
          <div className="card p-6 max-w-sm w-full space-y-3">
            <p id="confirm-title" className="font-bold text-lg">Terminer l&apos;examen ?</p>
            <p className="text-sm">{questions.length - answered > 0 ? `${questions.length - answered} question(s) sans réponse compteront 0 point.` : "Toutes les questions ont une réponse."}</p>
            <div className="flex gap-2 justify-end">
              <button className="btn btn-ghost" onClick={() => setConfirm(false)}>Continuer</button>
              <button className="btn btn-danger" onClick={finish} disabled={finishing} data-testid="exam-confirm">Terminer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
