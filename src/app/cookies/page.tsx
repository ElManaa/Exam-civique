import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ConsentButton } from "@/components/Ads";
import { ADSENSE_CLIENT } from "@/lib/site";

export const metadata: Metadata = {
  title: "Cookies et stockage local : comment ça marche",
  description: "Quels cookies et quel stockage utilise ce site, pourquoi, et comment accepter, refuser ou retirer votre consentement en un clic.",
  alternates: { canonical: "/cookies" },
};

export default function Page() {
  return (
    <article className="space-y-5 max-w-3xl">
      <Breadcrumbs items={[{ name: "Cookies", href: "/cookies" }]} />
      <h1 className="text-2xl font-bold">Cookies et stockage local</h1>
      <p className="text-sm text-muted">Dernière mise à jour : 18 décembre 2026.</p>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">1. Ce qui est stocké sans consentement (indispensable)</h2>
        <p>
          Pour que vous retrouviez votre entraînement, le site enregistre dans <strong>le stockage local de votre navigateur</strong> (localStorage) : la mention choisie, vos réponses, votre planning de révision, vos examens blancs et votre préférence d&apos;affichage clair/sombre. Ces informations restent sur votre appareil, ne sont jamais transmises à nos serveurs et ne servent pas à la publicité.
        </p>
        <p>
          Ce stockage est strictement nécessaire au service que vous demandez : il est exempté de consentement (article 82 de la loi Informatique et Libertés, lignes directrices de la CNIL). Vous pouvez l&apos;effacer à tout moment depuis <Link className="underline" href="/statistiques">Mes statistiques → Effacer ma progression</Link>, ou en supprimant les données du site dans votre navigateur.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">2. Cookies publicitaires (soumis à votre consentement)</h2>
        {ADSENSE_CLIENT ? (
          <>
            <p>
              Le site est financé par la publicité, diffusée par <strong>Google AdSense</strong>. Lors de votre première visite, une fenêtre de consentement de Google (plateforme certifiée par l&apos;IAB Europe, cadre TCF) vous permet d&apos;<strong>accepter</strong> ou de <strong>refuser</strong> en un clic, au même niveau, les cookies publicitaires. Tant que vous n&apos;avez pas fait de choix, aucun cookie publicitaire n&apos;est déposé.
            </p>
            <p>Si vous refusez, des publicités non personnalisées peuvent tout de même s&apos;afficher : elles ne reposent pas sur votre historique de navigation.</p>
            <p>
              <ConsentButton className="btn btn-primary" />
            </p>
          </>
        ) : (
          <p>
            <strong>Actuellement, aucun cookie publicitaire ni de mesure d&apos;audience n&apos;est utilisé.</strong> Si la publicité (Google AdSense) est activée, une fenêtre de consentement certifiée vous permettra d&apos;accepter ou de refuser en un clic, et cette page sera mise à jour.
          </p>
        )}
        <p className="text-sm">
          En savoir plus :{" "}
          <a className="underline" href="https://policies.google.com/technologies/ads?hl=fr" target="_blank" rel="noopener">
            comment Google utilise les cookies publicitaires
          </a>{" "}
          ·{" "}
          <a className="underline" href="https://www.cnil.fr/fr/cookies-et-autres-traceurs/comment-se-proteger/maitriser-votre-navigateur" target="_blank" rel="noopener">
            maîtriser les cookies dans votre navigateur (CNIL)
          </a>
          .
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">3. Récapitulatif</h2>
        <table className="w-full text-sm card overflow-hidden">
          <thead className="bg-surface-2 text-left">
            <tr>
              <th className="p-2">Nom</th>
              <th className="p-2">Type</th>
              <th className="p-2">Finalité</th>
              <th className="p-2">Consentement</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-border">
              <td className="p-2">civique-prepa:v1</td>
              <td className="p-2">Stockage local</td>
              <td className="p-2">Progression d&apos;entraînement</td>
              <td className="p-2">Non requis</td>
            </tr>
            <tr className="border-t border-border">
              <td className="p-2">theme</td>
              <td className="p-2">Stockage local</td>
              <td className="p-2">Affichage clair / sombre</td>
              <td className="p-2">Non requis</td>
            </tr>
            <tr className="border-t border-border">
              <td className="p-2">Cookies Google (ex. __gads, __gpi, IDE)</td>
              <td className="p-2">Cookies tiers</td>
              <td className="p-2">Publicité et mesure publicitaire</td>
              <td className="p-2">{ADSENSE_CLIENT ? "Requis (fenêtre de choix)" : "Non utilisés actuellement"}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </article>
  );
}
