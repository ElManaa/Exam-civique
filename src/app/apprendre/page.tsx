import type { Metadata } from "next";
import { AdSlot } from "@/components/Ads";
import Link from "next/link";
import { THEMES } from "@/lib/constants";
import { fiches, THEME_DIRS } from "@/lib/fiches";

export const metadata: Metadata = { title: "Apprendre : fiches de révision de l'examen civique", description: "Fiches de révision par thème, frise chronologique, institutions, laïcité et Union européenne pour préparer l'examen civique.", alternates: { canonical: '/apprendre' } };

export default function Page() {
  const all = fiches();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Apprendre avant de répondre</h1>
      <p className="text-muted">Fiches officielles de formation civique (formation-civique.interieur.gouv.fr, Licence Ouverte), classées selon les cinq thèmes de l&apos;examen, avec un mini-QCM à la fin de chaque fiche.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {THEMES.map((t) => (
          <Link key={t.slug} href={`/apprendre/${t.slug}`} className="card p-5 hover:border-bleu">
            <p className="font-semibold">{t.name}</p>
            <p className="text-sm text-muted">{all.filter((f) => f.theme === THEME_DIRS[t.slug]).length} fiches officielles</p>
          </Link>
        ))}
      </div>
      <h2 className="text-xl font-bold">Synthèses</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/apprendre/frise" className="card p-5 hover:border-bleu"><p className="font-semibold">📅 Frise chronologique interactive</p><p className="text-sm text-muted">Les dates du référentiel, de 1789 à 2024, avec quiz « quelle date ? ».</p></Link>
        <Link href="/apprendre/institutions" className="card p-5 hover:border-bleu"><p className="font-semibold">🏛️ Comparatif des institutions</p><p className="text-sm text-muted">Qui fait quoi, élu comment, pour combien de temps.</p></Link>
        <Link href="/apprendre/laicite" className="card p-5 hover:border-bleu"><p className="font-semibold">⚖️ La laïcité en pratique</p><p className="text-sm text-muted">Agents, usagers, école, entreprise, rue : qui peut quoi.</p></Link>
        <Link href="/apprendre/europe" className="card p-5 hover:border-bleu"><p className="font-semibold">🇪🇺 L&apos;Union européenne</p><p className="text-sm text-muted">Étapes, symboles, institutions et sièges.</p></Link>
      </div>
      <AdSlot kind="footer" />
    </div>
  );
}
