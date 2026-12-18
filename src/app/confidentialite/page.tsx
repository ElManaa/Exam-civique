import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { LEGAL } from "@/lib/site";

export const metadata: Metadata = { title: "Politique de confidentialité", alternates: { canonical: "/confidentialite" } };

export default function Page() {
  return (
    <article className="space-y-5 max-w-3xl">
      <Breadcrumbs items={[{ name: "Confidentialité", href: "/confidentialite" }]} />
      <h1 className="text-2xl font-bold">Politique de confidentialité</h1>
      <p className="text-sm text-muted">Dernière mise à jour : 18 décembre 2026.</p>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">En résumé</h2>
        <ul className="list-disc pl-6 space-y-1">
          <li>Aucun compte, aucune inscription : nous ne vous demandons ni nom, ni adresse électronique.</li>
          <li>
            Votre progression (réponses, révisions, examens blancs) est enregistrée <strong>uniquement dans votre navigateur</strong> (stockage local). Elle n&apos;est jamais envoyée sur nos serveurs.
          </li>
          <li>Si la publicité est activée, Google peut utiliser des cookies, uniquement selon les choix que vous exprimez dans la fenêtre de consentement.</li>
        </ul>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Responsable du traitement</h2>
        <p>
          L&apos;éditeur du site (voir les <Link className="underline" href="/mentions-legales">mentions légales</Link>)
          {LEGAL.editorContact ? <>, joignable à l&apos;adresse : {LEGAL.editorContact}</> : null}.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Données traitées</h2>
        <table className="w-full text-sm card overflow-hidden">
          <thead className="bg-surface-2 text-left">
            <tr>
              <th className="p-2">Donnée</th>
              <th className="p-2">Finalité</th>
              <th className="p-2">Base légale</th>
              <th className="p-2">Durée / lieu</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-border align-top">
              <td className="p-2">Progression d&apos;entraînement, mention choisie, préférence clair/sombre</td>
              <td className="p-2">Fournir le service d&apos;entraînement que vous demandez</td>
              <td className="p-2">Intérêt légitime / service expressément demandé</td>
              <td className="p-2">Dans votre navigateur uniquement, jusqu&apos;à ce que vous l&apos;effaciez</td>
            </tr>
            <tr className="border-t border-border align-top">
              <td className="p-2">Journaux techniques (adresse IP, page demandée, date)</td>
              <td className="p-2">Sécurité et bon fonctionnement de l&apos;hébergement</td>
              <td className="p-2">Intérêt légitime</td>
              <td className="p-2">Conservés par l&apos;hébergeur (Railway) selon sa politique</td>
            </tr>
            <tr className="border-t border-border align-top">
              <td className="p-2">Cookies et identifiants publicitaires (si la publicité est activée)</td>
              <td className="p-2">Affichage et mesure de publicités, personnalisées ou non</td>
              <td className="p-2">Votre consentement (sauf publicité non personnalisée strictement encadrée)</td>
              <td className="p-2">
                Google, selon vos choix — voir la <Link className="underline" href="/cookies">page cookies</Link>
              </td>
            </tr>
          </tbody>
        </table>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Transferts hors de l&apos;Union européenne</h2>
        <p>L&apos;hébergeur (Railway Corporation) et Google sont établis aux États-Unis. Ces transferts sont encadrés par les mécanismes prévus par le RGPD (décision d&apos;adéquation « EU-U.S. Data Privacy Framework » pour les entreprises certifiées, ou clauses contractuelles types).</p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Vos droits</h2>
        <p>
          Vous disposez d&apos;un droit d&apos;accès, de rectification, d&apos;effacement, d&apos;opposition et de limitation. Comme vos données d&apos;entraînement ne quittent pas votre navigateur, vous pouvez les exporter ou les effacer vous-même depuis <Link className="underline" href="/statistiques">Mes statistiques</Link>. Vous pouvez retirer votre consentement publicitaire à tout moment depuis la page <Link className="underline" href="/cookies">Cookies</Link>. Vous pouvez introduire une réclamation auprès de la{" "}
          <a className="underline" href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noopener">
            CNIL
          </a>
          .
        </p>
      </section>
    </article>
  );
}
