import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import { examReview, finishExam, getExam, getQuestionView } from "@/lib/repo";
import { ExamRunner } from "@/components/ExamRunner";
import { CorrectionPanel, TypeBadge } from "@/components/QuestionCard";
import { Bar } from "@/components/Stats";
import { examLabel } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();
  let e = getExam(db, id);
  if (!e) notFound();
  if (!e.finishedAt && new Date(e.endsAt) <= new Date()) e = finishExam(db, id);

  if (!e.finishedAt) {
    const qs = e.questionIds.map((q) => getQuestionView(db, q, e!.examType)!);
    return (
      <div className="space-y-3">
        <h1 className="text-xl font-bold">Examen blanc — {examLabel(e.examType)}</h1>
        <ExamRunner id={id} questions={qs} endsAt={e.endsAt} initialResponses={e.responses} initialFlags={e.flags} serverNow={new Date().toISOString()} />
      </div>
    );
  }

  const r = examReview(db, id)!;
  const wrong = r.items.filter((i) => !i.correction.correct);
  const weak = r.byTheme.filter((t) => t.total && t.ok / t.total < 0.8).sort((a, b) => a.ok / a.total - b.ok / b.total);
  return (
    <div className="space-y-5">
      <section className={`card p-6 text-center anim-pop ${e.passed ? "border-ok" : "border-rouge"}`}>
        <p className="text-sm text-muted">{examLabel(e.examType)} · {new Date(e.startedAt).toLocaleString("fr-FR")}</p>
        <p className="text-5xl font-bold mt-2" data-testid="exam-score">{e.score} / {e.total}</p>
        <p className={`text-2xl font-extrabold mt-1 ${e.passed ? "text-ok" : "text-rouge"}`} data-testid="exam-verdict">{e.passed ? "RÉUSSI" : "NON RÉUSSI"}</p>
        <p className="text-sm text-muted mt-1">Seuil : 32/40 · {Object.keys(e.responses).length} réponse(s) donnée(s)</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {weak[0] && <Link className="btn btn-primary" href={`/entrainement?mode=libre&theme=${weak[0].slug}`}>Réviser « {weak[0].theme} »</Link>}
          <Link className="btn btn-ghost" href="/entrainement?mode=erreurs">Réviser mes erreurs</Link>
          <Link className="btn btn-ghost" href="/examen">Nouvel examen</Link>
        </div>
      </section>
      <section className="card p-5">
        <h2 className="font-semibold mb-3">Résultats par thème</h2>
        {r.byTheme.map((t) => (
          <div key={t.slug} className="mb-2">
            <div className="flex justify-between text-sm"><span>{t.theme}</span><span>{t.ok} / {t.total}</span></div>
            <Bar value={t.total ? t.ok / t.total : 0} />
          </div>
        ))}
        {e.composition.deviations.length > 0 && <p className="text-xs text-warn mt-2">Écarts de composition : {e.composition.deviations.join(" ; ")}</p>}
      </section>
      <section className="space-y-3">
        <h2 className="font-semibold">Corrections détaillées ({wrong.length} erreur(s) en premier)</h2>
        {[...wrong, ...r.items.filter((i) => i.correction.correct)].map((it) => (
          <details key={it.question.id} className="card p-4" open={!it.correction.correct}>
            <summary className="cursor-pointer font-medium">
              {it.correction.correct ? "✅" : "❌"} {it.question.text}
            </summary>
            <div className="mt-2"><TypeBadge q={it.question} /></div>
            <CorrectionPanel c={it.correction} />
          </details>
        ))}
      </section>
    </div>
  );
}
