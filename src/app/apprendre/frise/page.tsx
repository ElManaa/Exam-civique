import type { Metadata } from "next";
import { AdSlot } from "@/components/Ads";
import Link from "next/link";
import { Timeline, type TLEvent } from "@/components/Timeline";

/** Repères du référentiel officiel (annexe I de l'arrêté du 10 octobre 2025) et des fiches de formation civique. */
const EVENTS: TLEvent[] = [
  { year: 1643, title: "Début du règne de Louis XIV, le « Roi-Soleil »", detail: "Il incarne la monarchie absolue et fait de Versailles le siège du pouvoir royal (règne jusqu'en 1715).", period: "Monarchie et Révolution" },
  { year: 1789, date: "14 juillet 1789", title: "Prise de la Bastille — début de la Révolution", detail: "La Révolution commence en 1789 ; la Déclaration des droits de l'homme et du citoyen est adoptée le 26 août 1789.", period: "Monarchie et Révolution" },
  { year: 1792, date: "Septembre 1792", title: "Proclamation de la Ire République", detail: "La monarchie est abolie. Louis XVI est guillotiné le 21 janvier 1793.", period: "Monarchie et Révolution" },
  { year: 1804, title: "Code civil et sacre de Napoléon Ier", detail: "Le Code civil est promulgué en mars 1804 ; Napoléon devient empereur (Premier Empire jusqu'en 1815).", period: "XIXe siècle" },
  { year: 1848, title: "Abolition définitive de l'esclavage (Victor Schœlcher)", detail: "Décret du 27 avril 1848, sous la IIe République. Une première abolition (1794) avait été annulée en 1802.", period: "XIXe siècle" },
  { year: 1881, title: "École primaire publique gratuite (Jules Ferry)", detail: "Loi de 1881 ; en 1882, l'école devient laïque et obligatoire.", period: "XIXe siècle" },
  { year: 1905, date: "9 décembre 1905", title: "Loi de séparation des Églises et de l'État", detail: "Texte fondateur de la laïcité : liberté de conscience et neutralité de l'État.", period: "XIXe siècle" },
  { year: 1914, title: "Début de la Première Guerre mondiale", detail: "1914-1918 ; armistice le 11 novembre 1918.", period: "Guerres mondiales" },
  { year: 1939, title: "Début de la Seconde Guerre mondiale", detail: "1939-1945 ; Shoah, Occupation, Résistance.", period: "Guerres mondiales" },
  { year: 1940, date: "18 juin 1940", title: "Appel du général de Gaulle à la Résistance", detail: "Lancé depuis Londres à la radio BBC.", period: "Guerres mondiales" },
  { year: 1944, title: "Droit de vote des femmes ; débarquement et libération de Paris", detail: "Ordonnance du 21 avril 1944 ; débarquement en Normandie le 6 juin ; Paris libéré le 25 août 1944.", period: "Guerres mondiales" },
  { year: 1945, date: "8 mai 1945", title: "Victoire en Europe ; création de l'ONU et de la Sécurité sociale", detail: "Capitulation de l'Allemagne nazie le 8 mai ; ONU créée en 1945 ; ordonnances sur la Sécurité sociale en octobre 1945.", period: "Guerres mondiales" },
  { year: 1951, title: "Création de la CECA", detail: "Première étape de la construction européenne (charbon et acier), six pays fondateurs.", period: "Europe" },
  { year: 1957, title: "Traité de Rome : création de la CEE", detail: "Communauté économique européenne (marché commun).", period: "Europe" },
  { year: 1958, date: "4 octobre 1958", title: "Constitution de la Ve République", detail: "Adoptée par référendum le 28 septembre 1958 ; Charles de Gaulle en est le premier président.", period: "Ve République" },
  { year: 1960, title: "Indépendance des colonies françaises d'Afrique subsaharienne et de Madagascar", detail: "La décolonisation se déroule de 1946 (Indochine) à 1962 (Algérie).", period: "Ve République" },
  { year: 1962, title: "Élection du président au suffrage universel direct ; indépendance de l'Algérie", detail: "Référendum d'octobre 1962 ; première élection directe en 1965.", period: "Ve République" },
  { year: 1974, title: "Majorité à 18 ans", detail: "Sous Valéry Giscard d'Estaing ; 1975 : loi Veil sur l'IVG.", period: "Ve République" },
  { year: 1981, title: "Abolition de la peine de mort", detail: "Loi du 9 octobre 1981 (Robert Badinter), sous la présidence de François Mitterrand.", period: "Ve République" },
  { year: 1992, title: "Traité de Maastricht : naissance de l'Union européenne", detail: "Création de la citoyenneté européenne ; monnaie unique prévue.", period: "Europe" },
  { year: 2002, title: "L'euro en pièces et billets", detail: "Le 1er janvier 2002, l'euro remplace le franc ; passage au quinquennat présidentiel.", period: "Europe" },
  { year: 2020, title: "Le Royaume-Uni quitte l'Union européenne", detail: "Brexit effectif le 31 janvier 2020 : l'UE compte 27 États membres.", period: "Europe" },
  { year: 2024, title: "La liberté de recourir à l'IVG inscrite dans la Constitution", detail: "Révision constitutionnelle du 4 mars 2024 (Congrès).", period: "Ve République" },
];

export const metadata: Metadata = { title: "Frise chronologique de l'examen civique : les dates à retenir", description: "Les dates clés de l'histoire de France à connaître pour l'examen civique, de 1789 à aujourd'hui, avec un quiz des dates.", alternates: { canonical: '/apprendre/frise' } };

export default function Page() {
  return (
    <div className="space-y-4">
      <Link href="/apprendre" className="text-sm text-muted underline">← Apprendre</Link>
      <h1 className="text-2xl font-bold">Frise chronologique</h1>
      <p className="text-sm text-muted">Repères listés par le référentiel de l&apos;examen (arrêté du 10 octobre 2025, annexe I) et les fiches officielles. Cliquez sur une date pour le détail.</p>
      <Timeline events={EVENTS} />
      <AdSlot kind="footer" />
    </div>
  );
}
