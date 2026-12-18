"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ExamType } from "@/lib/constants";
import { THEMES, examLabel } from "@/lib/constants";
import { composeExam, EXAM_DURATION_MIN, PASS_THRESHOLD, scoreExam, seededShuffle } from "@/lib/exam";
import { loadPool, loadQuestions } from "@/lib/client-data";
import { getStore, recordAnswer, saveExam, useHydrated, useStore, type ExamRec } from "@/lib/local-store";
import { correctionFor, viewFor, type QData } from "@/lib/types";
import { CorrectionPanel, TypeBadge } from "./QuestionCard";
import { Bar } from "./Stats";

const LETTERS = ["A", "B", "C", "D"];
const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));

/** Démarre un examen : composition conforme à l'arrêté, questions vérifiées uniquement. */
export function StartExam({ exam }: { exam: ExamType }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="btn btn-danger text-lg"
      disabled={busy}
      data-testid="start-exam"
      onClick={async () => {
        setBusy(true);
        const pool = (await loadPool(exam)).filter((p) => p.confidence === "verified");
        const recent = getStore().exams.filter((e) => e.exam === exam).slice(0, 3);
        const comp = composeExam(pool, { avoid: new Set(recent.flatMap((e) => e.ids)) });
        const now = new Date();
        const rec: ExamRec = {
          id: newId(),
          exam,
          startedAt: now.toISOString(),
          endsAt: new Date(now.getTime() + EXAM_DURATION_MIN * 60000).toISOString(),
          finishedAt: null,
          ids: comp.questionIds,
          responses: {},
          flags: [],
          score: null,
          total: comp.questionIds.length,
          passed: null,
          deviations: comp.deviations,
        };
        saveExam(rec);
        router.push(`/examen/session?id=${rec.id}`);
      }}
    >
      ⏱ Démarrer un examen blanc
    </button>
  );
}

export function ExamHistory({ exam }: { exam: ExamType }) {
  const store = useStore();
  const hydrated = useHydrated();
  if (!hydrated) return null;
  const past = store.exams.filter((e) => e.exam === exam);
  if (!past.length) return <p className="text-sm text-muted">Aucun examen pour l&apos;instant.</p>;
  return (
    <ul className="divide-y divide-border text-sm">
      {past.map((p) => (
        <li key={p.id} className="py-2 flex justify-between">
          <Link className="underline" href={`/examen/session?id=${p.id}`}>
            {new Date(p.startedAt).toLocaleString("fr-FR")}
          </Link>
          <span className={p.finishedAt ? (p.passed ? "text-ok font-semibold" : "text-rouge font-semibold") : "text-muted"}>{p.finishedAt ? `${p.score}/${p.total} — ${p.passed ? "RÉUSSI" : "NON RÉUSSI"}` : "en cours"}</span>
        </li>
      ))}
    </ul>
  );
}

/** Termine un examen : score, enregistrement des réponses dans la progression locale. */
function finalize(rec: ExamRec, qs: QData[], now = new Date()): ExamRec {
  if (rec.finishedAt) return rec;
  const correct = Object.fromEntries(qs.map((q) => [q.id, q.correctChoiceId]));
  const res = scoreExam(rec.ids, rec.responses, correct);
  const at = new Date(Math.min(now.getTime(), new Date(rec.endsAt).getTime()));
  for (const q of qs) {
    const exam = rec.exam;
    recordAnswer({ id: q.id, difficulty: q.difficulty, type: q.type, theme: viewFor(q, exam).theme, notion: q.exams[exam]?.notion ?? q.notion }, exam, "examen", rec.responses[q.id] === q.correctChoiceId, { at });
  }
  const done = { ...rec, finishedAt: at.toISOString(), score: res.score, passed: res.passed };
  saveExam(done);
  return done;
}

export function ExamSession({ id }: { id: string }) {
  const store = useStore();
  const hydrated = useHydrated();
  const rec = store.exams.find((e) => e.id === id);
  const [qs, setQs] = useState<QData[] | null>(null);
  useEffect(() => {
    if (rec) void loadQuestions(rec.ids).then(setQs);
  }, [rec?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!hydrated) return <p className="text-muted">Chargement…</p>;
  if (!rec)
    return (
      <div className="card p-6 space-y-3">
        <p>Examen introuvable dans ce navigateur.</p>
        <Link className="btn btn-primary" href="/examen">
          Nouvel examen blanc
        </Link>
      </div>
    );
  if (!qs) return <p className="text-muted">Chargement des 40 questions…</p>;
  if (!rec.finishedAt && new Date(rec.endsAt) <= new Date()) return <Expire rec={rec} qs={qs} />;
  return rec.finishedAt ? <ExamResults rec={rec} qs={qs} /> : <ExamRunner rec={rec} qs={qs} />;
}

/** Examen dont le temps est écoulé (page rouverte plus tard) : on le termine. */
function Expire({ rec, qs }: { rec: ExamRec; qs: QData[] }) {
  useEffect(() => {
    finalize(rec, qs);
  }, [rec, qs]);
  return <p className="text-muted">Temps écoulé : calcul du résultat…</p>;
}

function ExamRunner({ rec, qs }: { rec: ExamRec; qs: QData[] }) {
  const [idx, setIdx] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const remaining = useCallback(() => Math.max(0, Math.floor((new Date(rec.endsAt).getTime() - Date.now()) / 1000)), [rec.endsAt]);
  const [left, setLeft] = useState(remaining());
  const finished = useRef(false);
  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    finalize(getStore().exams.find((e) => e.id === rec.id) ?? rec, qs);
  }, [rec, qs]);

  useEffect(() => {
    const t = setInterval(() => {
      const r = remaining();
      setLeft(r);
      if (r <= 0) {
        clearInterval(t);
        finish();
      }
    }, 1000);
    return () => clearInterval(t);
  }, [remaining, finish]);

  const q = qs[idx];
  const choices = useMemo(() => seededShuffle(q.choices, rec.id + q.id), [q, rec.id]);
  const { text, theme } = viewFor(q, rec.exam);
  const update = (patch: Partial<ExamRec>) => saveExam({ ...rec, ...patch });
  const choose = (choiceId: string) => update({ responses: { ...rec.responses, [q.id]: choiceId } });
  const toggleFlag = () => update({ flags: rec.flags.includes(q.id) ? rec.flags.filter((f) => f !== q.id) : [...rec.flags, q.id] });
  const answered = Object.keys(rec.responses).length;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
      <div className="space-y-3">
        <div className="card p-3 flex items-center justify-between sticky top-[118px] z-10">
          <span className="font-semibold">
            Question {idx + 1} / {qs.length}
          </span>
          <span className={`font-mono text-lg font-bold ${left < 300 ? "text-rouge" : ""}`} role="timer" aria-live="off" data-testid="timer">
            ⏱ {fmt(left)}
          </span>
        </div>
        <article className="card p-5 sm:p-6">
          <div className="mb-3 flex flex-wrap justify-between gap-2">
            <TypeBadge q={q} />
            <span className="text-xs text-muted">{theme}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-semibold leading-snug">{text}</h2>
          <ol className="mt-5 grid gap-3">
            {choices.map((c, i) => (
              <li key={c.id}>
                <button
                  type="button"
                  data-testid="exam-choice"
                  onClick={() => choose(c.id)}
                  aria-pressed={rec.responses[q.id] === c.id}
                  className={`w-full text-left rounded-xl border-2 px-4 py-3.5 flex gap-3 ${rec.responses[q.id] === c.id ? "border-bleu bg-bleu-soft" : "border-border hover:border-bleu"}`}
                >
                  <span className="font-bold text-bleu w-6">{LETTERS[i]}.</span>
                  <span>{c.text}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="mt-5 flex flex-wrap gap-2">
            <button className="btn btn-ghost" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>
              ← Précédente
            </button>
            <button className="btn btn-ghost" onClick={toggleFlag}>
              {rec.flags.includes(q.id) ? "🚩 Marquée" : "🏳 Marquer pour revoir"}
            </button>
            {idx < qs.length - 1 ? (
              <button className="btn btn-primary ml-auto" onClick={() => setIdx(idx + 1)} data-testid="exam-next">
                {rec.responses[q.id] ? "Suivante →" : "Passer →"}
              </button>
            ) : (
              <button className="btn btn-danger ml-auto" onClick={() => setConfirm(true)}>
                Terminer l&apos;examen
              </button>
            )}
          </div>
        </article>
      </div>
      <aside className="card p-4 h-fit">
        <p className="text-sm font-semibold mb-2">
          Navigation ({answered}/{qs.length} répondues)
        </p>
        <div className="grid grid-cols-8 lg:grid-cols-5 gap-1.5">
          {qs.map((x, i) => (
            <button
              key={x.id}
              onClick={() => setIdx(i)}
              aria-label={`Question ${i + 1}${rec.responses[x.id] ? ", répondue" : ""}${rec.flags.includes(x.id) ? ", marquée" : ""}`}
              className={`h-9 rounded-lg text-sm font-semibold border ${i === idx ? "ring-2 ring-bleu" : ""} ${rec.responses[x.id] ? "bg-bleu text-surface border-bleu" : "border-border"} ${rec.flags.includes(x.id) ? "outline-2 outline-rouge" : ""}`}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <button className="btn btn-danger w-full mt-4" onClick={() => setConfirm(true)} data-testid="exam-finish">
          Terminer l&apos;examen
        </button>
        <p className="text-xs text-muted mt-2">Les corrections s&apos;affichent à la fin. L&apos;examen se termine automatiquement à la fin du temps imparti.</p>
      </aside>
      {confirm && (
        <div className="fixed inset-0 z-30 bg-black/40 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
          <div className="card p-6 max-w-sm w-full space-y-3">
            <p id="confirm-title" className="font-bold text-lg">
              Terminer l&apos;examen ?
            </p>
            <p className="text-sm">{qs.length - answered > 0 ? `${qs.length - answered} question(s) sans réponse compteront 0 point.` : "Toutes les questions ont une réponse."}</p>
            <div className="flex gap-2 justify-end">
              <button className="btn btn-ghost" onClick={() => setConfirm(false)}>
                Continuer
              </button>
              <button className="btn btn-danger" onClick={finish} data-testid="exam-confirm">
                Terminer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ExamResults({ rec, qs }: { rec: ExamRec; qs: QData[] }) {
  const items = qs.map((q) => ({ q, c: correctionFor(q, rec.responses[q.id] ?? null) }));
  const byTheme = THEMES.map((t) => {
    const its = items.filter((i) => viewFor(i.q, rec.exam).theme === t.name);
    return { ...t, total: its.length, ok: its.filter((i) => i.c.correct).length };
  });
  const weak = byTheme.filter((t) => t.total && t.ok / t.total < 0.8).sort((a, b) => a.ok / a.total - b.ok / b.total);
  const wrong = items.filter((i) => !i.c.correct);
  return (
    <div className="space-y-5">
      <section className={`card p-6 text-center anim-pop ${rec.passed ? "border-ok" : "border-rouge"}`}>
        <p className="text-sm text-muted">
          {examLabel(rec.exam)} · {new Date(rec.startedAt).toLocaleString("fr-FR")}
        </p>
        <p className="text-5xl font-bold mt-2" data-testid="exam-score">
          {rec.score} / {rec.total}
        </p>
        <p className={`text-2xl font-extrabold mt-1 ${rec.passed ? "text-ok" : "text-rouge"}`} data-testid="exam-verdict">
          {rec.passed ? "RÉUSSI" : "NON RÉUSSI"}
        </p>
        <p className="text-sm text-muted mt-1">
          Seuil : {PASS_THRESHOLD}/40 · {Object.keys(rec.responses).length} réponse(s) donnée(s)
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {weak[0] && (
            <Link className="btn btn-primary" href={`/entrainement?mode=libre&theme=${weak[0].slug}`}>
              Réviser « {weak[0].name} »
            </Link>
          )}
          <Link className="btn btn-ghost" href="/entrainement?mode=erreurs">
            Réviser mes erreurs
          </Link>
          <Link className="btn btn-ghost" href="/examen">
            Nouvel examen
          </Link>
        </div>
      </section>
      <section className="card p-5">
        <h2 className="font-semibold mb-3">Résultats par thème</h2>
        {byTheme.map((t) => (
          <div key={t.slug} className="mb-2">
            <div className="flex justify-between text-sm">
              <span>{t.name}</span>
              <span>
                {t.ok} / {t.total}
              </span>
            </div>
            <Bar value={t.total ? t.ok / t.total : 0} />
          </div>
        ))}
        {rec.deviations.length > 0 && <p className="text-xs text-warn mt-2">Écarts de composition : {rec.deviations.join(" ; ")}</p>}
      </section>
      <section className="space-y-3">
        <h2 className="font-semibold">Corrections détaillées ({wrong.length} erreur(s) en premier)</h2>
        {[...wrong, ...items.filter((i) => i.c.correct)].map(({ q, c }) => (
          <details key={q.id} className="card p-4" open={!c.correct}>
            <summary className="cursor-pointer font-medium">
              {c.correct ? "✅" : "❌"} {viewFor(q, rec.exam).text}
            </summary>
            <div className="mt-2">
              <TypeBadge q={q} />
            </div>
            <CorrectionPanel c={c} />
          </details>
        ))}
      </section>
    </div>
  );
}
