/**
 * Chargement et validation des contenus pédagogiques (QCM rédigés pour chaque
 * question officielle, exercices de mise en situation, références).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { normalizeKey, type ExamType, type Theme } from "./official-sources";
import type { InventoryQuestion } from "./inventory";

export type Confidence = "verified" | "needs_review" | "unverified";
export type Difficulty = "easy" | "medium" | "hard";

/** Format compact d'écriture (data/content/*.json) */
export interface RawContent {
  id: string;
  /** bonne réponse */
  a: string;
  /** trois mauvaises réponses */
  w: string[];
  /** explication (« Pourquoi ? ») */
  e: string;
  /** astuce mémoire */
  m: string;
  /** piège à éviter */
  p?: string;
  /** référence : slug de fiche officielle ou clé de references.json */
  r: string;
  /** sous-catégorie libre (si la référence est externe) */
  sub?: string;
  /** code de notion de l'arrêté (sinon déduit) */
  n?: string;
  d?: Difficulty;
  c?: Confidence;
  tags?: string[];
}

export interface RawScenario extends RawContent {
  /** énoncé de la mise en situation */
  q: string;
  theme: Theme;
  examTypes?: ExamType[];
}

export interface Fiche {
  url: string;
  theme: string;
  section: string;
  slug: string;
  title: string;
  text: string;
}

export interface Reference {
  title: string;
  url: string;
  section?: string;
}

const ROOT = process.cwd();

export function loadFiches(): Fiche[] {
  return JSON.parse(readFileSync(join(ROOT, "data/sources/fiches-officielles.json"), "utf8"));
}

export function loadReferences(): Map<string, Reference> {
  const map = new Map<string, Reference>();
  for (const f of loadFiches()) map.set(f.slug, { title: `${f.title} — fiche officielle (formation-civique.interieur.gouv.fr)`, url: f.url, section: f.section });
  const ext = JSON.parse(readFileSync(join(ROOT, "data/content/references.json"), "utf8")) as Record<string, Reference>;
  for (const [k, v] of Object.entries(ext)) if (!k.startsWith("_")) map.set(k, v);
  return map;
}

export function loadContent(): { items: RawContent[]; files: Record<string, string> } {
  const dir = join(ROOT, "data/content");
  const items: RawContent[] = [];
  const files: Record<string, string> = {};
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "references.json").sort()) {
    const arr = JSON.parse(readFileSync(join(dir, f), "utf8")) as RawContent[];
    for (const it of arr) {
      items.push(it);
      files[it.id] = f;
    }
  }
  return { items, files };
}

export function loadScenarios(): RawScenario[] {
  const dir = join(ROOT, "data/scenarios");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .flatMap((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as RawScenario[]);
}

export interface ValidationIssue {
  id: string;
  level: "error" | "warning";
  message: string;
}

/** Règles de qualité appliquées à chaque QCM publiable. */
export function validateItem(it: RawContent, refs: Map<string, Reference>, opts: { requireQuestion?: boolean } = {}): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const err = (message: string) => issues.push({ id: it.id, level: "error", message });
  const warn = (message: string) => issues.push({ id: it.id, level: "warning", message });
  if (opts.requireQuestion && !(it as RawScenario).q?.trim()) err("Énoncé vide");
  if (!it.a?.trim()) err("Bonne réponse vide");
  if (!Array.isArray(it.w) || it.w.length !== 3) err(`Il faut exactement 3 mauvaises réponses (trouvé : ${it.w?.length ?? 0})`);
  const all = [it.a, ...(it.w ?? [])].map((x) => normalizeKey(x ?? ""));
  if (new Set(all).size !== all.length) err("Les 4 propositions ne sont pas distinctes");
  if ((it.w ?? []).some((x) => !x?.trim())) err("Mauvaise réponse vide");
  if (!it.e?.trim() || it.e.length < 30) err("Explication absente ou trop courte");
  if (!it.m?.trim() || it.m.length < 8) err("Astuce mémoire absente");
  if (/relis|relisez|répét(ez|er) plusieurs fois/i.test(it.m ?? "")) warn("Astuce mémoire trop générique");
  if (!it.r || !refs.has(it.r)) err(`Référence inconnue : « ${it.r} »`);
  if (it.c && !["verified", "needs_review", "unverified"].includes(it.c)) err(`Statut de validation inconnu : ${it.c}`);
  if (it.d && !["easy", "medium", "hard"].includes(it.d)) err(`Difficulté inconnue : ${it.d}`);
  // Une mauvaise réponse ne doit pas contenir la bonne réponse mot pour mot (risque d'ambiguïté)
  const ka = normalizeKey(it.a ?? "");
  if (ka.length > 6 && (it.w ?? []).some((x) => normalizeKey(x).includes(ka))) warn("Une mauvaise réponse contient la bonne réponse");
  return issues;
}

export function validateAgainstInventory(inventory: InventoryQuestion[], items: RawContent[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const invIds = new Set(inventory.map((q) => q.id));
  const seen = new Map<string, number>();
  for (const it of items) seen.set(it.id, (seen.get(it.id) ?? 0) + 1);
  for (const [id, n] of seen) if (n > 1) issues.push({ id, level: "error", message: `Contenu dupliqué (${n} fois)` });
  for (const it of items) if (!invIds.has(it.id)) issues.push({ id: it.id, level: "error", message: "Contenu sans question officielle correspondante (identifiant inconnu)" });
  for (const q of inventory) if (!seen.has(q.id)) issues.push({ id: q.id, level: "warning", message: `Question officielle sans QCM rédigé : « ${q.text} »` });
  return issues;
}
