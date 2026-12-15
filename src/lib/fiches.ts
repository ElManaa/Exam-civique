import { readFileSync } from "node:fs";
import { join } from "node:path";

export interface Fiche { url: string; theme: string; section: string; slug: string; title: string; text: string }
let cache: Fiche[] | null = null;
export function fiches(): Fiche[] {
  if (!cache) cache = JSON.parse(readFileSync(join(process.cwd(), "data/sources/fiches-officielles.json"), "utf8")) as Fiche[];
  return cache;
}
/** Correspondance entre slug de thème de l'application et dossier du site officiel */
export const THEME_DIRS: Record<string, string> = {
  principes: "principes-et-valeurs-de-la-republique",
  institutions: "systeme-institutionnel-et-politique",
  droits: "droits-et-devoirs",
  histoire: "histoire-geographie-et-culture",
  societe: "vivre-dans-la-societe-fran%C3%A7aise",
};
export const sectionLabel = (s: string) => {
  const t = decodeURIComponent(s).replace(/-/g, " ").replace(/ +/g, " ").trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
};
