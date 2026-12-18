"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Correction, QData } from "@/lib/types";
import { correctionFor, viewFor } from "@/lib/types";
import { TYPE_LABELS, examLabel, type ExamType } from "@/lib/constants";
import { recordAnswer } from "@/lib/local-store";
import { shuffle } from "@/lib/exam";

const LETTERS = ["A", "B", "C", "D"];

export function TypeBadge({ q }: { q: Pick<QData, "type" | "confidence" | "exams"> }) {
  const exams = Object.keys(q.exams);
  return (
    <div className="flex flex-wrap gap-1.5">
      <span className={`chip ${q.type === "official_knowledge" ? "bg-bleu-soft text-bleu" : "bg-warn-soft text-warn"}`}>
        {q.type === "official_knowledge" ? "✔ " : "✎ "}
        {TYPE_LABELS[q.type]}
      </span>
      {q.confidence === "needs_review" && <span className="chip bg-warn-soft text-warn">Réponse à confirmer — hors examens blancs</span>}
      {q.type === "official_knowledge" && exams.length > 1 && (
        <span className="chip bg-surface-2 text-muted" title="Question présente dans plusieurs listes officielles">Commune : {exams.map(examLabel).join(" · ")}</span>
      )}
    </div>
  );
}

export function CorrectionPanel({ c }: { c: Correction }) {
  return (
    <div className={`mt-4 rounded-xl border p-4 space-y-3 anim-pop ${c.correct ? "border-ok bg-ok-soft" : "border-rouge bg-rouge-soft"}`} role="status" aria-live="polite">
      <p className={`text-lg font-bold ${c.correct ? "text-ok" : "text-rouge"}`}>{c.correct ? "✅ Bonne réponse !" : c.chosenText ? "❌ Ce n'est pas la bonne réponse" : "⏭ Question passée"}</p>
      {!c.correct && c.chosenText && (
        <p className="text-sm">
          Vous avez répondu : <span className="line-through">{c.chosenText}</span>
        </p>
      )}
      <p>
        <strong>Bonne réponse :</strong> {c.correctText}
      </p>
      <p>
        <strong>Pourquoi ?</strong> {c.explanation}
      </p>
      <p className="rounded-lg bg-surface p-3">
        <strong>💡 Astuce mémoire :</strong> {c.memoryTip}
      </p>
      {c.commonMistake && (
        <p>
          <strong>⚠️ Piège à éviter :</strong> {c.commonMistake}
        </p>
      )}
      {c.referenceUrl && (
        <p className="text-sm">
          <strong>Pour aller plus loin :</strong>{" "}
          <a href={c.referenceUrl} target="_blank" rel="noreferrer" className="underline text-bleu">
            {c.referenceTitle || c.referenceUrl}
          </a>
        </p>
      )}
    </div>
  );
}

/** Affiche une question, corrige dans le navigateur et enregistre la réponse localement. */
export function QuestionCard({
  q,
  exam,
  mode,
  onAnswered,
  onNext,
  askConfidence = false,
  header,
}: {
  q: QData;
  exam: ExamType;
  mode: string;
  onAnswered?: (c: Correction) => void;
  onNext?: () => void;
  askConfidence?: boolean;
  header?: React.ReactNode;
}) {
  const [chosen, setChosen] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<number | null>(null);
  const [correction, setCorrection] = useState<Correction | null>(null);
  const t0 = useRef(Date.now());
  const nextRef = useRef<HTMLButtonElement>(null);
  const choices = useMemo(() => shuffle(q.choices), [q.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const { text, theme } = viewFor(q, exam);

  useEffect(() => {
    setChosen(null);
    setCorrection(null);
    setConfidence(null);
    t0.current = Date.now();
  }, [q.id]);
  useEffect(() => {
    if (correction) nextRef.current?.focus();
  }, [correction]);

  function submit(choiceId: string | null) {
    if (correction) return;
    const c = correctionFor(q, choiceId);
    setCorrection(c);
    recordAnswer({ id: q.id, difficulty: q.difficulty, type: q.type, theme, notion: q.exams[exam]?.notion ?? q.notion }, exam, mode, c.correct, { ms: Date.now() - t0.current, confidence });
    onAnswered?.(c);
  }

  function pick(id: string) {
    if (correction) return;
    setChosen(id);
    if (!askConfidence) submit(id);
  }

  return (
    <article className="card p-5 sm:p-6" aria-labelledby={`q-${q.id}`}>
      {header}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <TypeBadge q={q} />
        <span className="text-xs text-muted">
          {theme} · {q.subcategory}
        </span>
      </div>
      <h2 id={`q-${q.id}`} className="text-xl sm:text-2xl font-semibold leading-snug">
        {text}
      </h2>
      <ol className="mt-5 grid gap-3" role="list">
        {choices.map((ch, i) => {
          const isCorrect = correction && ch.id === correction.correctChoiceId;
          const isWrongChosen = correction && ch.id === chosen && !correction.correct;
          const cls = isCorrect
            ? "border-ok bg-ok-soft anim-pop"
            : isWrongChosen
              ? "border-rouge bg-rouge-soft anim-shake"
              : chosen === ch.id
                ? "border-bleu bg-bleu-soft"
                : "border-border bg-surface hover:border-bleu";
          return (
            <li key={ch.id}>
              <button
                type="button"
                data-testid="choice"
                disabled={!!correction}
                onClick={() => pick(ch.id)}
                className={`w-full text-left rounded-xl border-2 px-4 py-3.5 flex gap-3 items-start transition ${cls}`}
                aria-pressed={chosen === ch.id}
              >
                <span className="font-bold text-bleu w-6 shrink-0">{LETTERS[i]}.</span>
                <span className="text-base">{ch.text}</span>
              </button>
            </li>
          );
        })}
      </ol>

      {askConfidence && !correction && (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">Votre confiance :</span>
          {[
            [3, "Sûr"],
            [2, "Hésitant"],
            [1, "Au hasard"],
          ].map(([v, l]) => (
            <button key={v} type="button" onClick={() => setConfidence(v as number)} className={`chip !px-3 !py-1 border ${confidence === v ? "border-bleu bg-bleu-soft text-bleu" : "border-border"}`}>
              {l}
            </button>
          ))}
          <button type="button" className="btn btn-primary ml-auto" disabled={!chosen} onClick={() => submit(chosen)}>
            Valider
          </button>
        </div>
      )}

      {!correction && (
        <div className="mt-3 text-right">
          <button type="button" className="text-sm text-muted underline" onClick={() => submit(null)}>
            Je ne sais pas — voir la réponse
          </button>
        </div>
      )}

      {correction && <CorrectionPanel c={correction} />}
      {correction && onNext && (
        <div className="mt-4 flex justify-end">
          <button ref={nextRef} type="button" className="btn btn-primary" onClick={onNext} data-testid="next">
            Question suivante →
          </button>
        </div>
      )}
      <p className="mt-4 text-xs text-muted">
        Source :{" "}
        <a className="underline" href={q.sourceUrl} target="_blank" rel="noreferrer">
          {q.sourceTitle}
        </a>{" "}
        · vérifiée le {q.sourceVerifiedAt.slice(0, 10)}
        {q.reviewReason ? ` · ${q.reviewReason}` : ""}
        {q.slug && (
          <>
            {" "}·{" "}
            <Link className="underline" href={`/questions/${q.slug}`}>
              fiche de la question
            </Link>
          </>
        )}
      </p>
    </article>
  );
}
