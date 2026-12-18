import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { AdSlot } from "@/components/Ads";
import { contentStats } from "@/lib/server-data";
import { MENTION_SLUGS } from "@/lib/constants";
import structure from "../../../data/official/exam-structure.json";

export const metadata: Metadata = {
  title: "Examen civique 2026 : déroulement, questions, réussite (guide complet)",
  description: "Tout savoir sur l'examen civique 2026 : qui doit le passer, 40 questions en 45 minutes, 32/40 pour réussir, répartition officielle par thème, inscription et conseils pour se préparer gratuitement.",
  alternates: { canonical: "/examen-civique" },
};

const FAQ: [string, string][] = [
  ["Qui doit passer l'examen civique ?", "Depuis le 1er janvier 2026, toute personne étrangère majeure qui demande une première carte de séjour pluriannuelle ou une première carte de résident, ainsi que les candidats à la naturalisation. Certaines personnes ne sont pas concernées, notamment les bénéficiaires de la protection internationale et les ressortissants de pays relevant de certains accords bilatéraux."],
  ["Combien de questions comporte l'examen civique ?", "40 questions à choix multiples (une seule bonne réponse sur quatre) : 28 questions de connaissance et 12 mises en situation, sur cinq thèmes."],
  ["Combien de temps dure l'examen ?", "45 minutes au maximum, sur tablette ou ordinateur, sauf aménagement accordé pour raison médicale."],
  ["Quelle note faut-il pour réussir ?", "Il faut 32 bonnes réponses sur 40, soit 80 %. Une mauvaise réponse ou une absence de réponse vaut 0 point."],
  ["Les questions de l'examen sont-elles publiques ?", "Les questions de connaissance sont publiées par le ministère de l'Intérieur pour chaque mention. Les mises en situation ne sont pas rendues publiques."],
  ["Où passer l'examen civique ?", "Dans un centre agréé par le ministère de l'Intérieur : la Chambre de commerce et d'industrie de Paris Île-de-France (CCIP) et France Éducation International (FEI) disposent de centres partout en France."],
  ["Peut-on repasser l'examen civique ?", "Oui, il est possible de passer l'examen à tout moment et autant de fois que nécessaire. L'attestation de réussite n'a pas de durée de validité."],
  ["L'attestation carte de résident vaut-elle pour la carte pluriannuelle ?", "Oui : selon le ministère, l'attestation de réussite mention carte de résident vaut attestation de réussite mention carte de séjour pluriannuelle lors du dépôt de la demande."],
  ["Faut-il payer pour se préparer ?", "Non. Le ministère rappelle que la préparation peut se faire gratuitement grâce aux ressources officielles. Ce site est lui aussi entièrement gratuit."],
];

export default function Page() {
  const s = contentStats();
  const ld = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
  return (
    <article className="space-y-6 max-w-3xl">
      <Breadcrumbs items={[{ name: "Guide de l'examen civique", href: "/examen-civique" }]} />
      <header className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold">Examen civique 2026 : le guide complet</h1>
        <p className="text-muted">Déroulement, répartition des questions, conditions de réussite et méthode pour se préparer — mis à jour à partir des textes officiels.</p>
      </header>

      <section className="space-y-2">
        <h2 className="text-xl font-bold">Qu&apos;est-ce que l&apos;examen civique ?</h2>
        <p>
          Créé par la loi du 26 janvier 2024 pour contrôler l&apos;immigration et améliorer l&apos;intégration, l&apos;examen civique vérifie la connaissance des principes et valeurs de la République, des institutions, des droits et devoirs, de l&apos;histoire et de la culture françaises, et de la vie quotidienne en France. Il existe en trois mentions :
        </p>
        <ul className="list-disc pl-6 space-y-1">
          {MENTION_SLUGS.map((m) => (
            <li key={m.slug}>
              <Link className="underline text-bleu" href={`/examen-civique/${m.slug}`}>
                Examen civique {m.title}
              </Link>{" "}
              — pour {m.who} ({s.perExam[m.code]} questions officielles).
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-bold">Comment se déroule l&apos;épreuve ?</h2>
        <ul className="list-disc pl-6 space-y-1">
          <li>
            <strong>40 questions</strong> à choix multiples, une seule bonne réponse sur quatre ;
          </li>
          <li>
            <strong>28 questions de connaissance</strong> et <strong>12 mises en situation</strong> ;
          </li>
          <li>
            <strong>45 minutes</strong> au maximum, sur tablette ou ordinateur, dans un centre agréé ;
          </li>
          <li>
            réussite à partir de <strong>32 bonnes réponses</strong> (80 %).
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-bold">Répartition officielle des 40 questions</h2>
        <p className="text-sm text-muted">Selon l&apos;article 3 de l&apos;arrêté du 10 octobre 2025, chaque candidat reçoit le même nombre de questions par thème et par notion :</p>
        <table className="w-full text-sm card overflow-hidden">
          <tbody>
            {structure.themes.map((t) => (
              <Fragment key={t.slug}>
                <tr className="border-t border-border font-semibold bg-surface-2">
                  <td className="p-2">{t.theme}</td>
                  <td className="p-2 text-right">{t.total}</td>
                </tr>
                {t.notions.map((n) => (
                  <tr key={n.code} className="border-t border-border">
                    <td className="p-2 pl-6">{n.label}</td>
                    <td className="p-2 text-right">{n.count}</td>
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </section>

      <AdSlot kind="inArticle" />

      <section className="space-y-2">
        <h2 className="text-xl font-bold">Comment bien se préparer ?</h2>
        <ol className="list-decimal pl-6 space-y-1">
          <li>
            Travaillez <Link className="underline text-bleu" href="/questions">toutes les questions officielles de votre mention</Link> : elles sont publiques.
          </li>
          <li>
            Entraînez-vous aux <Link className="underline text-bleu" href="/entrainement?mode=situations">mises en situation</Link> (laïcité, égalité, droits et devoirs) : elles comptent pour 12 questions sur 40.
          </li>
          <li>
            Mémorisez les <Link className="underline text-bleu" href="/apprendre/frise">dates clés</Link> et le <Link className="underline text-bleu" href="/apprendre/institutions">fonctionnement des institutions</Link>.
          </li>
          <li>
            Passez des <Link className="underline text-bleu" href="/examen">examens blancs de 40 questions</Link> jusqu&apos;à dépasser régulièrement 36/40.
          </li>
        </ol>
      </section>

      <section id="faq" className="space-y-3 scroll-mt-32">
        <h2 className="text-xl font-bold">Questions fréquentes</h2>
        {FAQ.map(([q, a]) => (
          <div key={q}>
            <h3 className="font-semibold">{q}</h3>
            <p className="text-sm mt-1">{a}</p>
          </div>
        ))}
      </section>

      <p className="text-xs text-muted">
        Sources :{" "}
        <a className="underline" href="https://formation-civique.interieur.gouv.fr/examen-civique/informations-g%C3%A9n%C3%A9rales-sur-lexamen-civique/" target="_blank" rel="noreferrer">
          informations générales sur l&apos;examen civique (ministère de l&apos;Intérieur)
        </a>{" "}
        et{" "}
        <a className="underline" href={structure.source.url} target="_blank" rel="noreferrer">
          arrêté du 10 octobre 2025
        </a>
        . Site indépendant, non affilié à l&apos;État.
      </p>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </article>
  );
}
