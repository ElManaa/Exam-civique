import { getDb } from "@/db/client";
import { currentExamType } from "@/lib/exam-type";
import { dashboard } from "@/lib/repo";
import { examLabel } from "@/lib/constants";
import { Bar, Readiness, Stat } from "@/components/Stats";

export const dynamic = "force-dynamic";

export default async function Page() {
  const exam = await currentExamType();
  const db = getDb();
  const d = dashboard(db, exam);
  const pct = (x: number | null) => (x === null ? "—" : `${Math.round(x * 100)} %`);
  const weekly = db.$client.prepare(`SELECT strftime('%Y-%W', created_at) wk, COUNT(*) n, SUM(correct) ok FROM answers WHERE exam_type = ? GROUP BY wk ORDER BY wk DESC LIMIT 12`).all(exam) as { wk: string; n: number; ok: number }[];
  const notions = db.$client.prepare(`SELECT qe.notion, COUNT(*) n, SUM(a.correct) ok FROM answers a JOIN question_exams qe ON qe.question_id = a.question_id AND qe.exam_type = a.exam_type WHERE a.exam_type = ? GROUP BY qe.notion ORDER BY (1.0*SUM(a.correct))/COUNT(*)`).all(exam) as { notion: string; n: number; ok: number }[];
  const { NOTION_LABELS } = await import("@/lib/notion-labels");
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Statistiques — {examLabel(exam)}</h1>
      <p className="text-sm text-muted">Les statistiques sont propres à chaque mention ; la maîtrise d&apos;une question commune à plusieurs mentions est partagée.</p>
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
        <Stat label="Réussite globale" value={pct(d.successRate)} sub={`${d.answers} réponses`} />
        <Stat label="1re tentative" value={pct(d.firstAttemptRate)} sub="toute 1re réponse à une question" />
        <Stat label="Questions jamais vues" value={pct(d.unseenRate)} sub="réussite à la découverte (hors examens)" />
        <Stat label="Temps moyen" value={d.avgResponseMs ? `${Math.round(d.avgResponseMs / 1000)} s` : "—"} sub="par réponse" />
        <Stat label="5 derniers examens" value={d.avgLast5 === null ? "—" : `${d.avgLast5.toFixed(1)} / 40`} sub="score moyen" />
        <Stat label="Questions fragiles" value={String(d.mastery.fragile)} sub="à réviser" tone="warn" />
        <Stat label="Mises en situation" value={pct(d.scenarioRate)} sub="50 dernières" />
        <Stat label="Révisions dues" value={String(d.due)} sub="répétition espacée" />
      </div>
      <section className="card p-5"><h2 className="font-semibold mb-3">Indicateur de préparation</h2><Readiness r={d.readiness} /></section>
      <section className="card p-5">
        <h2 className="font-semibold mb-3">Par notion de l&apos;arrêté (de la plus faible à la plus forte)</h2>
        {notions.length === 0 ? <p className="text-sm text-muted">Pas encore de réponses.</p> : notions.map((n) => (
          <div key={n.notion} className="mb-2">
            <div className="flex justify-between text-sm"><span>{NOTION_LABELS[n.notion] ?? n.notion}</span><span className="text-muted">{Math.round((n.ok / n.n) * 100)} % · {n.n} rép.</span></div>
            <Bar value={n.ok / n.n} />
          </div>
        ))}
      </section>
      <section className="card p-5">
        <h2 className="font-semibold mb-3">Progression par semaine</h2>
        {weekly.length === 0 ? <p className="text-sm text-muted">Pas encore de données.</p> : (
          <table className="w-full text-sm"><thead><tr className="text-left text-muted"><th>Semaine</th><th>Réponses</th><th>Réussite</th></tr></thead>
            <tbody>{weekly.map((w) => <tr key={w.wk} className="border-t border-border"><td className="py-1">{w.wk}</td><td>{w.n}</td><td>{Math.round((w.ok / w.n) * 100)} %</td></tr>)}</tbody></table>
        )}
      </section>
      <section className="card p-5">
        <h2 className="font-semibold mb-2">Stratégie personnalisée</h2>
        <ul className="list-disc pl-5 text-sm space-y-1">{d.strategy.map((s) => <li key={s}>{s}</li>)}</ul>
      </section>
    </div>
  );
}
