import type { Metadata } from "next";
import { AdSlot } from "@/components/Ads";
import Link from "next/link";

const ROWS: [string, string, string][] = [
  ["Agent public (préfecture, mairie, école, hôpital public)", "Neutralité totale pendant le service : aucun signe religieux, pas de prosélytisme", "Loi de 1905, statut de la fonction publique, loi de 2021"],
  ["Usager d'un service public", "Peut porter un signe religieux ; ne peut pas récuser un agent ni s'affranchir des règles du service", "Charte de la laïcité dans les services publics"],
  ["Élève d'une école, d'un collège ou d'un lycée publics", "Signes religieux ostensibles interdits ; signes discrets autorisés ; aucun cours ne peut être refusé", "Loi du 15 mars 2004, Charte de la laïcité à l'école (2013)"],
  ["Parent accompagnant une sortie scolaire", "N'est pas un agent : pas soumis à la neutralité, sauf trouble ou prosélytisme", "Jurisprudence administrative"],
  ["Salarié d'une entreprise privée", "Libre de ses convictions ; restrictions possibles si justifiées (hygiène, sécurité, bon fonctionnement) et prévues au règlement intérieur", "Code du travail"],
  ["Personne dans l'espace public (rue, transports, commerces)", "Libre de manifester sa religion ; dissimulation du visage interdite ; prosélytisme sans contrainte autorisé", "Loi de 2010 sur la dissimulation du visage"],
  ["L'État", "Ne reconnaît, ne salarie ni ne subventionne aucun culte ; protège la liberté de culte ; aucun emblème religieux sur les bâtiments publics", "Loi de 1905, articles 1, 2 et 28"],
];

export const metadata: Metadata = { title: 'La laïcité expliquée simplement : agents, usagers, école, travail', description: "La laïcité en pratique pour l'examen civique : ce qui est permis ou interdit à l'école, au travail, dans les services publics et dans la rue.", alternates: { canonical: '/apprendre/laicite' } };

export default function Page() {
  return (
    <div className="space-y-4">
      <Link href="/apprendre" className="text-sm text-muted underline">← Apprendre</Link>
      <h1 className="text-2xl font-bold">La laïcité et ses applications concrètes</h1>
      <div className="card p-4 space-y-1 text-sm">
        <p><strong>Trois idées :</strong> liberté de conscience (croire, ne pas croire, ne plus croire, changer) · séparation des Églises et de l&apos;État · neutralité de l&apos;État et égalité de tous.</p>
        <p><strong>À retenir :</strong> « Celui qui sert l&apos;État est neutre ; celui qui est servi est libre. » La laïcité n&apos;est pas contre les religions : elle les protège toutes à égalité. Le blasphème n&apos;est pas un délit ; l&apos;incitation à la haine, si.</p>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm min-w-[640px]">
          <thead className="bg-surface-2 text-left"><tr><th className="p-2">Qui ?</th><th className="p-2">Règle</th><th className="p-2">Texte</th></tr></thead>
          <tbody>{ROWS.map((r) => <tr key={r[0]} className="border-t border-border align-top"><td className="p-2 font-semibold">{r[0]}</td><td className="p-2">{r[1]}</td><td className="p-2 text-muted">{r[2]}</td></tr>)}</tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link className="btn btn-primary" href="/entrainement?mode=situations">S&apos;entraîner sur les mises en situation</Link>
        <Link className="btn btn-ghost" href="/apprendre/principes">Fiches officielles « Laïcité »</Link>
      </div>
      <AdSlot kind="footer" />
    </div>
  );
}
