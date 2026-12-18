import type { Metadata } from "next";
import { AdSlot } from "@/components/Ads";
import Link from "next/link";

const INST = [
  ["Parlement européen", "Strasbourg (aussi Bruxelles, Luxembourg)", "720 députés européens élus tous les 5 ans au suffrage direct (81 pour la France depuis 2024) ; vote les lois et le budget avec le Conseil"],
  ["Commission européenne", "Bruxelles", "27 commissaires (un par pays) ; propose les lois et le budget, veille à l'application des traités"],
  ["Conseil de l'Union européenne", "Bruxelles", "Ministres des États membres selon le sujet ; adopte les lois avec le Parlement"],
  ["Conseil européen", "Bruxelles", "Chefs d'État ou de gouvernement ; grandes orientations politiques"],
  ["Cour de justice de l'UE", "Luxembourg", "Veille à l'application du droit européen"],
  ["Banque centrale européenne", "Francfort", "Gère l'euro et la politique monétaire"],
];

export const metadata: Metadata = { title: "L'Union européenne pour l'examen civique : dates, symboles, institutions", description: "Étapes de la construction européenne, symboles de l'UE, institutions et sièges : l'essentiel à retenir pour l'examen civique.", alternates: { canonical: '/apprendre/europe' } };

export default function Page() {
  return (
    <div className="space-y-4">
      <Link href="/apprendre" className="text-sm text-muted underline">← Apprendre</Link>
      <h1 className="text-2xl font-bold">L&apos;Union européenne</h1>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="card p-4 text-sm space-y-1">
          <p className="font-semibold">Étapes clés</p>
          <p>1951 CECA (traité de Paris) → 1957 CEE (traité de Rome) → 1979 1re élection directe du Parlement → 1992 Union européenne et citoyenneté européenne (Maastricht) → 2002 euro → 2007 traité de Lisbonne → 2020 Brexit (27 États).</p>
          <p><strong>6 fondateurs :</strong> France, Allemagne, Italie, Belgique, Pays-Bas, Luxembourg.</p>
        </div>
        <div className="card p-4 text-sm space-y-1">
          <p className="font-semibold">Symboles</p>
          <p>Drapeau : cercle de <strong>12 étoiles</strong> dorées sur fond bleu (12 = unité, pas le nombre de pays).</p>
          <p>Hymne : <strong>Ode à la joie</strong> (Beethoven, 9e symphonie). Devise : <strong>« Unie dans la diversité »</strong>. Journée de l&apos;Europe : <strong>9 mai</strong> (déclaration Schuman, 1950).</p>
          <p>Vote aux européennes et municipales : ouvert aux citoyens de l&apos;UE résidant en France.</p>
        </div>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm min-w-[600px]">
          <thead className="bg-surface-2 text-left"><tr><th className="p-2">Institution</th><th className="p-2">Siège</th><th className="p-2">Rôle</th></tr></thead>
          <tbody>{INST.map((r) => <tr key={r[0]} className="border-t border-border align-top"><td className="p-2 font-semibold">{r[0]}</td><td className="p-2">{r[1]}</td><td className="p-2">{r[2]}</td></tr>)}</tbody>
        </table>
      </div>
      <p className="text-xs text-muted">Sources : fiches officielles « Institutions européennes » et « La construction européenne » (formation-civique.interieur.gouv.fr).</p>
      <AdSlot kind="footer" />
    </div>
  );
}
