import Link from "next/link";
import { getDb } from "@/db/client";
import { currentExamType } from "@/lib/exam-type";
import { dashboard } from "@/lib/repo";
import { examLabel } from "@/lib/constants";
import { Stat, Bar, Readiness } from "@/components/Stats";

export const dynamic = "force-dynamic";

export default async function Home() {
  const exam = await currentExamType();
  const d = dashboard(getDb(), exam);
  const pct = (x: number | null) => (x === null ? "—" : `${Math.round(x * 100)} %`);
  return (
    <div className="space-y-6">
      <section className="card p-5 sm:p-6">
        <p className="text-sm text-muted">Mention sélectionnée</p>
        <h1 className="text-2xl sm:text-3xl font-bold">{examLabel(exam)}</h1>
        <p className="mt-2 text-muted">
          <strong className="text-text">{d.officialStudied} / {d.officialTotal}</strong> questions officielles de connaissance étudiées ({pct(d.coverage)} de la banque officielle).
        </p>
        <div className="mt-3 h-3 rounded-full bg-surface-2 overflow-hidden" aria-hidden>
          <div className="h-full bg-bleu" style={{ width: `${d.coverage * 100}%` }} />
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/entrainement?mode=libre" className="btn btn-primary" data-testid="start-practice">▶ Commencer l&apos;entraînement</Link>
          <Link href="/examen" className="btn btn-danger">⏱ Examen blanc</Link>
          {d.due > 0 && <Link href="/entrainement?mode=revision" className="btn btn-ghost">🧠 {d.due} révision(s) prévue(s)</Link>}
          {d.errors > 0 && <Link href="/entrainement?mode=erreurs" className="btn btn-ghost">🔁 Réviser mes erreurs ({d.errors})</Link>}
        </div>
      </section>

      <section className="grid gap-3 grid-cols-2 sm:grid-cols-4">
        <Stat label="Taux de réussite" value={pct(d.successRate)} sub={`${d.answers} réponses`} />
        <Stat label="Maîtrisées" value={String(d.mastery.mastered)} sub="questions officielles" tone="ok" />
        <Stat label="Fragiles" value={String(d.mastery.fragile)} sub="à consolider" tone="warn" />
        <Stat label="Non étudiées" value={String(d.mastery.unknown)} sub="jamais vues" />
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-semibold mb-3">Préparation à l&apos;examen</h2>
          <Readiness r={d.readiness} />
        </section>
        <section className="card p-5">
          <h2 className="font-semibold mb-3">Stratégie du jour</h2>
          <ul className="space-y-2 text-sm list-disc pl-5">
            {d.strategy.map((s) => <li key={s}>{s}</li>)}
          </ul>
          <h3 className="font-semibold mt-5 mb-2">Derniers examens blancs</h3>
          {d.exams.length === 0 ? (
            <p className="text-sm text-muted">Aucun examen blanc terminé.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {d.exams.slice(0, 5).map((e) => (
                <li key={e.id}>
                  <Link href={`/examen/${e.id}`} className={`chip !text-sm ${e.passed ? "bg-ok-soft text-ok" : "bg-rouge-soft text-rouge"}`}>{e.score}/{e.total}</Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card p-5">
        <h2 className="font-semibold mb-3">Réussite par thème</h2>
        <div className="space-y-3">
          {d.byTheme.map((t) => (
            <div key={t.slug}>
              <div className="flex justify-between text-sm">
                <Link className="hover:underline" href={`/entrainement?mode=libre&theme=${t.slug}`}>{t.theme}</Link>
                <span className="text-muted">{t.rate === null ? "—" : `${Math.round(t.rate * 100)} %`} · {t.answered} rép.</span>
              </div>
              <Bar value={t.rate ?? 0} />
            </div>
          ))}
        </div>
        {d.weakest.length > 0 && <p className="mt-3 text-sm">Thèmes les plus faibles : <strong>{d.weakest.map((w) => w.theme).join(", ")}</strong></p>}
      </section>

      <section className="card p-5">
        <h2 className="font-semibold mb-3">Activité des 14 derniers jours</h2>
        <Activity days={d.days} />
      </section>

      {d.needsReview > 0 && (
        <p className="text-xs text-muted">
          {d.needsReview} question(s) de cette mention ont une réponse marquée « à confirmer » : elles restent disponibles à l&apos;entraînement avec un avertissement, mais sont exclues des examens blancs. <Link className="underline" href="/sources#a-confirmer">Voir la liste</Link>.
        </p>
      )}
    </div>
  );
}

function Activity({ days }: { days: { day: string; n: number; ok: number }[] }) {
  const map = new Map(days.map((d) => [d.day, d]));
  const list = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(Date.now() - (13 - i) * 86400000).toISOString().slice(0, 10);
    return { day: d, n: map.get(d)?.n ?? 0 };
  });
  const max = Math.max(1, ...list.map((d) => d.n));
  return (
    <div className="flex items-end gap-1 h-24" role="img" aria-label="Nombre de réponses par jour sur 14 jours">
      {list.map((d) => (
        <div key={d.day} className="flex-1 flex flex-col items-center justify-end h-full" title={`${d.day} : ${d.n} réponse(s)`}>
          <div className="w-full rounded-t bg-bleu" style={{ height: `${(d.n / max) * 100}%`, minHeight: d.n ? 3 : 0 }} />
          <span className="text-[10px] text-muted mt-1">{d.day.slice(8)}</span>
        </div>
      ))}
    </div>
  );
}
