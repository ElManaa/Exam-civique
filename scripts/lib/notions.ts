/**
 * Rattachement de chaque question à une « notion » de l'arrêté du 10 octobre 2025
 * (article 3), utilisée pour composer des examens blancs conformes.
 *
 * Priorité : champ « n » explicite du contenu > section de la fiche officielle de
 * référence > mots-clés du libellé. Le résultat est une approximation documentée
 * (les listes officielles ne publient pas la notion de chaque question).
 */
import type { Theme } from "./official-sources";
import type { RawContent, Reference } from "./content";

export const NOTION_LABELS: Record<string, string> = {
  DEVISE: "Devise et symboles de la République",
  LAICITE: "Laïcité",
  MES_PRINCIPES: "Mises en situation — Principes et valeurs",
  DEMOCRATIE: "Démocratie et droit de vote",
  ORGANISATION: "Organisation de la République française",
  UE: "Institutions européennes",
  FONDAMENTAUX: "Droits fondamentaux",
  OBLIGATIONS: "Obligations et devoirs des personnes résidant en France",
  MES_DROITS: "Mises en situation — Droits et devoirs",
  PERIODES: "Principales périodes et personnages historiques",
  TERRITOIRES: "Territoires et géographie",
  PATRIMOINE: "Patrimoine français",
  INSTALLER: "S'installer et résider en France",
  SOINS: "L'accès aux soins",
  TRAVAIL: "Travailler en France",
  PARENTALITE: "Autorité parentale et système éducatif",
};

export const THEME_NOTIONS: Record<Theme, string[]> = {
  "Principes et valeurs de la République": ["DEVISE", "LAICITE"],
  "Système institutionnel et politique": ["DEMOCRATIE", "ORGANISATION", "UE"],
  "Droits et devoirs": ["FONDAMENTAUX", "OBLIGATIONS"],
  "Histoire, géographie et culture": ["PERIODES", "TERRITOIRES", "PATRIMOINE"],
  "Vivre dans la société française": ["INSTALLER", "SOINS", "TRAVAIL", "PARENTALITE"],
};

export function inferNotion(theme: Theme, text: string, it: Pick<RawContent, "n" | "r">, refs: Map<string, Reference>): string {
  if (it.n && THEME_NOTIONS[theme].includes(it.n)) return it.n;
  const section = refs.get(it.r)?.section ?? "";
  const t = text;
  switch (theme) {
    case "Principes et valeurs de la République":
      if (section === "laicite" || /laïcit|relig|neutralit|croire|dieu|cultes?\b|1905|signes? religieux|athée|Juifs/i.test(t)) return "LAICITE";
      return "DEVISE";
    case "Système institutionnel et politique":
      if (section === "institutions-europeennes" || /europ|Union|Maastricht|\beuro\b|euro est|Royaume|Suisse|Beethoven|État n'est pas membre|pays fondateur/i.test(t)) return "UE";
      if (section === "organisation-de-la-republique-française" || /mandat|durée|combien|Matignon|Élysée|préfet|département|région|commune|maire|municipal|collèges?|écoles?|Défenseur|Conseil constitutionnel|intérim|Premier ministre|chef du Gouvernement|rôle du (gouvernement|président|Parlement)|Parlement est|organisation|découpage|monnaie|députés|sénateurs|réside|Constitution/i.test(t)) return "ORGANISATION";
      return "DEMOCRATIE";
    case "Droits et devoirs":
      if (section.startsWith("obligations")) return "OBLIGATIONS";
      if (section === "droits-fondamentaux") return "FONDAMENTAUX";
      if (/^code-|service-public|vie-publique/.test(it.r) || /limit|restrict|obligat|devoir|infraction|déchet|police|gendarm|juré|impôt|amende|délit|crime|fumer|alcool|code de la route|secours|accident|témoin/i.test(t)) return "OBLIGATIONS";
      return "FONDAMENTAUX";
    case "Histoire, géographie et culture":
      if (/musée|Louvre|Joconde|peint|tour Eiffel|monument|château|plat|cuisine|fête|écrivain|écrivaine|musicien|compositeur|chanteuse|Qui était (?!une figure|le roi)|langue française|parlent français|visiter gratuitement|journées|Noël|1er mai|cathédrale|Rouget/i.test(t)) return "PATRIMOINE";
      if (/^(atlas-de-la-france|les-regions|la-france-dans-leurope)/.test(section) || /fleuve|mer\b|océan|montagne|frontière|île|région|ville|port|capitale|continent|population|métropole|département|chef-lieu|Corse|Paris\b|Ariane|ski|habite|activités économiques|visiteurs|touristique|outre-mer/i.test(t)) return "TERRITOIRES";
      return "PERIODES";
    case "Vivre dans la société française":
      if (/autorité parentale/i.test(t)) return "PARENTALITE";
      if (/déclar|naissance|mariage|divorce|bail|locataire|logement|permis|stationnement|machine à laver|lave-vaisselle|avocat|conduire/i.test(t)) return "INSTALLER";
      if (/travail|emploi|salari|syndi|grève|entreprise|SMIC|France Travail|chômage|congé|prud|licenci|employeur|mineur peut-il travailler/i.test(t)) return "TRAVAIL";
      if (/santé|soins|médecin|contraception|avortement|Vitale|mutuelle|urgence|SAMU|pompiers|police|vaccin|tiers payant|confidentialité|Assurance maladie|hôpital/i.test(t)) return "SOINS";
      return "PARENTALITE";
  }
}
