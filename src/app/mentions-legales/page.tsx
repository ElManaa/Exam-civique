import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { LEGAL, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = { title: "Mentions légales", alternates: { canonical: "/mentions-legales" } };

export default function Page() {
  return (
    <article className="space-y-5 max-w-3xl">
      <Breadcrumbs items={[{ name: "Mentions légales", href: "/mentions-legales" }]} />
      <h1 className="text-2xl font-bold">Mentions légales</h1>
      <section className="space-y-1">
        <h2 className="text-lg font-semibold">Éditeur du site</h2>
        <p>
          Site : <strong>{SITE_NAME}</strong> ({SITE_URL})
        </p>
        {LEGAL.editorName ? <p>Éditeur : {LEGAL.editorName}</p> : null}
        <p>Statut : {LEGAL.editorStatus}.</p>
        {LEGAL.editorName ? null : (
          <p className="text-sm text-muted">
            Conformément à l&apos;article 6, III, 2 de la loi n° 2004-575 du 21 juin 2004 pour la confiance dans l&apos;économie numérique, l&apos;éditeur, agissant à titre non professionnel, a communiqué ses éléments d&apos;identification à l&apos;hébergeur.
          </p>
        )}
        {LEGAL.publicationDirector && <p>Directeur de la publication : {LEGAL.publicationDirector}</p>}
        {LEGAL.editorContact && (
          <p>
            Contact : <a className="underline" href={LEGAL.editorContact.includes("@") ? `mailto:${LEGAL.editorContact}` : LEGAL.editorContact}>{LEGAL.editorContact}</a>
          </p>
        )}
      </section>
      <section className="space-y-1">
        <h2 className="text-lg font-semibold">Hébergeur</h2>
        <p>Railway Corporation — 548 Market St Suite 68956, San Francisco, California 94104, États-Unis — téléphone : +1 (415) 707-7675 — team@railway.com — https://railway.com</p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Nature du site — absence d&apos;affiliation</h2>
        <p>
          Ce site est un outil de révision <strong>indépendant et gratuit</strong>. Il n&apos;est ni édité, ni agréé, ni financé par l&apos;État, le ministère de l&apos;Intérieur, ou les organismes agréés pour l&apos;examen civique, et n&apos;utilise aucun signe distinctif de l&apos;État (logo « Marianne », bloc-marque). Il ne permet ni de s&apos;inscrire à l&apos;examen, ni d&apos;effectuer une démarche administrative. Les informations officielles sont disponibles gratuitement sur{" "}
          <a className="underline" href="https://formation-civique.interieur.gouv.fr/" target="_blank" rel="noopener">
            formation-civique.interieur.gouv.fr
          </a>
          .
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Contenus et propriété intellectuelle</h2>
        <p>
          Les libellés des questions officielles et le texte des fiches de formation civique sont des informations publiques réutilisées conformément à la{" "}
          <a className="underline" href="https://www.etalab.gouv.fr/licence-ouverte-open-licence/" target="_blank" rel="noopener">
            Licence Ouverte Etalab
          </a>{" "}
          (source : ministère de l&apos;Intérieur, formation-civique.interieur.gouv.fr et immigration.interieur.gouv.fr ; date de la dernière mise à jour indiquée sur la page <Link className="underline" href="/sources">Sources</Link>). Les propositions de réponses, explications, astuces et mises en situation sont des contenus originaux rédigés pour l&apos;entraînement ; ils ne constituent pas un avis juridique.
        </p>
        <p>Malgré le soin apporté, des erreurs peuvent subsister. Les réponses marquées « à confirmer » sont signalées comme telles. Pour toute démarche, référez-vous aux textes officiels.</p>
      </section>
      <section className="space-y-1">
        <h2 className="text-lg font-semibold">Données personnelles et cookies</h2>
        <p>
          Voir la <Link className="underline" href="/confidentialite">politique de confidentialité</Link> et la <Link className="underline" href="/cookies">page cookies</Link>.
        </p>
      </section>
    </article>
  );
}
