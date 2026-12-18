import type { Metadata } from "next";
import { AdSlot } from "@/components/Ads";
import Link from "next/link";

const ROWS = [
  ["Président de la République", "Exécutif", "Élu au suffrage universel direct", "5 ans (2 mandats consécutifs max.)", "Palais de l'Élysée", "Garant de la Constitution, chef des armées, nomme le Premier ministre, promulgue les lois"],
  ["Premier ministre et Gouvernement", "Exécutif", "Nommé par le Président", "—", "Hôtel de Matignon", "Dirige l'action du Gouvernement, applique les lois ; responsable devant l'Assemblée"],
  ["Assemblée nationale (577 députés)", "Législatif", "Suffrage universel direct (législatives)", "5 ans", "Palais Bourbon", "Vote les lois et le budget, contrôle le Gouvernement, a le dernier mot"],
  ["Sénat (348 sénateurs)", "Législatif", "Suffrage indirect (grands électeurs)", "6 ans, renouvelé par moitié tous les 3 ans", "Palais du Luxembourg", "Vote les lois ; son président assure l'intérim de la présidence"],
  ["Juges et tribunaux", "Judiciaire", "Magistrats recrutés (indépendants)", "—", "—", "Rendent la justice, gardiens de la liberté individuelle"],
  ["Conseil constitutionnel", "Contrôle", "9 membres nommés + anciens présidents", "9 ans", "—", "Vérifie la conformité des lois à la Constitution"],
  ["Défenseur des droits", "Autorité indépendante", "Nommé par le Président", "6 ans", "—", "Défend les droits face aux administrations, lutte contre les discriminations"],
  ["Maire et conseil municipal", "Collectivité (commune)", "Conseil élu au suffrage direct, maire élu par le conseil", "6 ans", "Mairie", "État civil, écoles primaires, urbanisme ; le maire est aussi agent de l'État"],
  ["Département", "Collectivité", "Conseil départemental élu", "6 ans", "—", "Action sociale (RSA, handicap), collèges"],
  ["Région (18)", "Collectivité", "Conseil régional élu", "6 ans", "—", "Lycées, transports régionaux (TER), développement économique"],
  ["Préfet", "Représentant de l'État", "Nommé par décret", "—", "Préfecture", "Représente l'État dans le département ; titres de séjour, sécurité"],
];

export const metadata: Metadata = { title: "Institutions françaises : tableau comparatif pour l'examen civique", description: 'Président, Gouvernement, Parlement, Conseil constitutionnel, collectivités : qui fait quoi, élu comment et pour combien de temps.', alternates: { canonical: '/apprendre/institutions' } };

export default function Page() {
  return (
    <div className="space-y-4">
      <Link href="/apprendre" className="text-sm text-muted underline">← Apprendre</Link>
      <h1 className="text-2xl font-bold">Comparatif des institutions françaises</h1>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm min-w-[760px]">
          <thead className="bg-surface-2 text-left">
            <tr>{["Institution", "Pouvoir", "Désignation", "Mandat", "Siège", "Rôle principal"].map((h) => <th key={h} className="p-2">{h}</th>)}</tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r[0]} className="border-t border-border align-top">{r.map((c, i) => <td key={i} className={`p-2 ${i === 0 ? "font-semibold" : ""}`}>{c}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="card p-4 text-sm space-y-1">
        <p><strong>Astuce :</strong> « 5-5-6-6 » — Président et députés : 5 ans ; sénateurs et maires : 6 ans.</p>
        <p><strong>Collectivités et écoles :</strong> commune → école ; département → collège ; région → lycée (de la plus petite à la plus grande).</p>
        <p className="text-muted">Sources : Constitution de 1958 (Légifrance) et fiches officielles « Système institutionnel et politique ».</p>
      </div>
      <AdSlot kind="footer" />
    </div>
  );
}
