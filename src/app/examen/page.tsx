import type { Metadata } from "next";
import { Fragment } from "react";
import { ExamStartBlock } from "@/components/ExamPage";
import structure from "../../../data/official/exam-structure.json";

export const metadata: Metadata = {
  title: "Examen blanc civique gratuit : 40 questions en 45 minutes",
  description: "Passez un examen blanc de l'examen civique dans les conditions réelles : 40 questions, 45 minutes, 32/40 pour réussir, répartition officielle par thème et corrections détaillées.",
  alternates: { canonical: "/examen" },
};

export default function Page() {
  return (
    <div className="space-y-6">
      <section className="card p-6 space-y-3">
        <h1 className="text-2xl font-bold">Examen blanc de l&apos;examen civique</h1>
        <ul className="text-sm space-y-1 list-disc pl-5">
          <li>
            <strong>40 questions</strong> en <strong>45 minutes</strong>, 4 propositions, une seule bonne réponse.
          </li>
          <li>
            Réussite à partir de <strong>32/40</strong> (80 %). Une erreur ou une absence de réponse vaut 0.
          </li>
          <li>28 questions de connaissance + 12 mises en situation, réparties selon l&apos;arrêté du 10 octobre 2025.</li>
          <li>
            Sélection différente à chaque tentative ; seules les réponses <strong>vérifiées</strong> sont utilisées.
          </li>
          <li>
            Les mises en situation sont des <strong>exercices reconstitués</strong> : les vraies ne sont pas publiées.
          </li>
        </ul>
        <ExamStartBlock />
      </section>
      <section className="card p-5">
        <h2 className="font-semibold mb-2">Répartition réglementaire des 40 questions</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-muted">
              <th className="py-1">Thème / notion</th>
              <th className="text-right">Questions</th>
            </tr>
          </thead>
          <tbody>
            {structure.themes.map((t) => (
              <Fragment key={t.slug}>
                <tr className="border-t border-border font-semibold">
                  <td className="py-1.5">{t.theme}</td>
                  <td className="text-right">{t.total}</td>
                </tr>
                {t.notions.map((n) => (
                  <tr key={t.slug + n.code} className="text-muted">
                    <td className="pl-4 py-0.5">
                      {n.label}
                      {n.kind === "scenario" ? " (reconstituées)" : ""}
                    </td>
                    <td className="text-right">{n.count}</td>
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
        <p className="text-xs text-muted mt-2">
          Source :{" "}
          <a className="underline" href={structure.source.url} target="_blank" rel="noreferrer">
            {structure.source.title}
          </a>
        </p>
      </section>
    </div>
  );
}
