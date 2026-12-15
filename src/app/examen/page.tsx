import Link from "next/link";
import { Fragment } from "react";
import { getDb } from "@/db/client";
import { currentExamType } from "@/lib/exam-type";
import { examLabel } from "@/lib/constants";
import { StartExamButton } from "@/components/StartExamButton";
import structure from "../../../data/official/exam-structure.json";

export const dynamic = "force-dynamic";

export default async function Page() {
  const exam = await currentExamType();
  const past = getDb().$client.prepare(`SELECT id, started_at, finished_at, score, total, passed FROM exam_sessions WHERE exam_type = ? ORDER BY started_at DESC LIMIT 20`).all(exam) as { id: string; started_at: string; finished_at: string | null; score: number | null; total: number; passed: number | null }[];
  return (
    <div className="space-y-6">
      <section className="card p-6 space-y-3">
        <h1 className="text-2xl font-bold">Examen blanc — {examLabel(exam)}</h1>
        <ul className="text-sm space-y-1 list-disc pl-5">
          <li><strong>40 questions</strong> en <strong>45 minutes</strong>, 4 propositions, une seule bonne réponse.</li>
          <li>Réussite à partir de <strong>32/40</strong> (80 %). Une erreur ou une absence de réponse vaut 0.</li>
          <li>28 questions de connaissance + 12 mises en situation, réparties selon l&apos;arrêté du 10 octobre 2025.</li>
          <li>Sélection différente à chaque tentative ; seules les réponses <strong>vérifiées</strong> sont utilisées.</li>
          <li>Les mises en situation sont des <strong>exercices reconstitués</strong> : les vraies ne sont pas publiées.</li>
        </ul>
        <StartExamButton exam={exam} />
      </section>
      <section className="card p-5">
        <h2 className="font-semibold mb-2">Répartition réglementaire</h2>
        <table className="w-full text-sm">
          <thead><tr className="text-left text-muted"><th className="py-1">Thème / notion</th><th className="text-right">Questions</th></tr></thead>
          <tbody>
            {structure.themes.map((t) => (
              <Fragment key={t.slug}>
                <tr className="border-t border-border font-semibold"><td className="py-1.5">{t.theme}</td><td className="text-right">{t.total}</td></tr>
                {t.notions.map((n) => (
                  <tr key={t.slug + n.code} className="text-muted"><td className="pl-4 py-0.5">{n.label}{n.kind === "scenario" ? " (reconstituées)" : ""}</td><td className="text-right">{n.count}</td></tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
        <p className="text-xs text-muted mt-2">Source : <a className="underline" href={structure.source.url} target="_blank" rel="noreferrer">{structure.source.title}</a></p>
      </section>
      <section className="card p-5">
        <h2 className="font-semibold mb-2">Historique</h2>
        {past.length === 0 ? <p className="text-sm text-muted">Aucun examen.</p> : (
          <ul className="divide-y divide-border text-sm">
            {past.map((p) => (
              <li key={p.id} className="py-2 flex justify-between">
                <Link className="underline" href={`/examen/${p.id}`}>{new Date(p.started_at).toLocaleString("fr-FR")}</Link>
                <span className={p.finished_at ? (p.passed ? "text-ok font-semibold" : "text-rouge font-semibold") : "text-muted"}>{p.finished_at ? `${p.score}/${p.total} — ${p.passed ? "RÉUSSI" : "NON RÉUSSI"}` : "en cours"}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
