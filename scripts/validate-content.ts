/**
 * npm run validate — contrôle de qualité de tous les contenus.
 * Sort en erreur (code 1) si un QCM ne respecte pas les règles de publication.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { loadContent, loadReferences, loadScenarios, validateAgainstInventory, validateItem } from "./lib/content";
import type { InventoryQuestion } from "./lib/inventory";
import { inferNotion } from "./lib/notions";

const inv = JSON.parse(readFileSync(join(process.cwd(), "data/official/inventory.json"), "utf8")) as { questions: InventoryQuestion[] };
const refs = loadReferences();
const { items, files } = loadContent();
const scenarios = loadScenarios();

const issues = [
  ...validateAgainstInventory(inv.questions, items),
  ...items.flatMap((it) => validateItem(it, refs)),
  ...scenarios.flatMap((s) => validateItem(s, refs, { requireQuestion: true })),
];
const scenarioIds = new Set<string>();
for (const s of scenarios) {
  if (scenarioIds.has(s.id)) issues.push({ id: s.id, level: "error", message: "Identifiant de mise en situation dupliqué" });
  scenarioIds.add(s.id);
  if (!s.id.startsWith("s_")) issues.push({ id: s.id, level: "error", message: "Les mises en situation doivent avoir un identifiant « s_… »" });
}

// Notions : chaque question doit pouvoir être rattachée à une notion de l'arrêté
const byId = new Map(inv.questions.map((q) => [q.id, q]));
const notionCount: Record<string, number> = {};
for (const it of items) {
  const q = byId.get(it.id);
  if (!q) continue;
  for (const occ of q.occurrences) {
    const n = inferNotion(occ.theme, q.text, it, refs);
    notionCount[`${occ.examType} ${n}`] = (notionCount[`${occ.examType} ${n}`] ?? 0) + 1;
  }
}

const errors = issues.filter((i) => i.level === "error");
const warnings = issues.filter((i) => i.level === "warning");
for (const i of [...errors, ...warnings]) console.log(`${i.level === "error" ? "✖" : "⚠"} ${i.id}${files[i.id] ? ` (${files[i.id]})` : ""} : ${i.message}`);
const status = items.reduce<Record<string, number>>((acc, it) => ((acc[it.c ?? "verified"] = (acc[it.c ?? "verified"] ?? 0) + 1), acc), {});
console.log(`\nQCM officiels rédigés : ${items.length} / ${inv.questions.length} ; mises en situation : ${scenarios.length}`);
console.log("Statuts :", status);
console.log("Répartition par mention et notion :", Object.fromEntries(Object.entries(notionCount).sort()));
const longest = items.filter((it) => it.w.every((w) => it.a.length > w.length)).length;
console.log(`Biais de longueur : la bonne réponse est la plus longue dans ${longest} QCM sur ${items.length} (${Math.round((100 * longest) / items.length)} %) — objectif < 40 %`);
console.log(`${errors.length} erreur(s), ${warnings.length} avertissement(s)`);
if (errors.length) process.exitCode = 1;
