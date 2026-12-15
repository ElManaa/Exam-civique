/** npm run coverage:report — régénère DATA_COVERAGE.md à partir des données. */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadContent, loadReferences, loadScenarios } from "./lib/content";
import type { InventoryQuestion } from "./lib/inventory";
import { OFFICIAL_THEMES } from "./lib/official-sources";
import { inferNotion, NOTION_LABELS } from "./lib/notions";

const ROOT = process.cwd();
const inv = JSON.parse(readFileSync(join(ROOT, "data/official/inventory.json"), "utf8")) as { generatedAt: string; questions: InventoryQuestion[] };
const lists = Object.fromEntries(["CR", "CSP", "NAT"].map((e) => [e, JSON.parse(readFileSync(join(ROOT, `data/official/lists/${e}.json`), "utf8"))]));
const { items } = loadContent();
const scen = loadScenarios();
const refs = loadReferences();
const byId = new Map(items.map((i) => [i.id, i]));
const EX = ["CR", "CSP", "NAT"] as const;

const L: string[] = [];
L.push("# DATA_COVERAGE — inventaire et couverture des questions", "", `_Généré automatiquement par \`npm run coverage:report\` le ${new Date().toISOString().slice(0, 10)} (inventaire du ${inv.generatedAt.slice(0, 10)})._`, "");
L.push("## 1. Listes officielles importées", "", "| Mention | Lignes extraites | Questions uniques | Doublons internes | Dernière extraction | Document |", "|---|---:|---:|---|---|---|");
for (const e of EX) {
  const l = lists[e];
  L.push(`| ${e} | ${l.count} | ${l.uniqueCount} | ${l.duplicates.join(" ; ") || "—"} | ${String(l.verifiedAt).slice(0, 10)} | ${l.documentUrl} |`);
}
L.push("", `**Questions officielles uniques, toutes mentions : ${inv.questions.length}.**`, "");

L.push("## 2. Questions communes entre mentions", "", "| Combinaison | Questions |", "|---|---:|");
const combos: Record<string, number> = {};
for (const q of inv.questions) combos[q.examTypes.join(" + ")] = (combos[q.examTypes.join(" + ")] ?? 0) + 1;
for (const [k, v] of Object.entries(combos).sort((a, b) => b[1] - a[1])) L.push(`| ${k} | ${v} |`);
L.push("", "Le rapprochement se fait sur une clé normalisée (casse, accents, ponctuation et espaces ignorés). Deux questions proches mais formulées différemment (ex. « Quelle est la devise de la France ? » / « Quelle est la devise de la République française ? ») restent distinctes, comme dans les listes officielles.", "");

L.push("## 3. Répartition par mention et par thème (questions uniques)", "", `| Thème | ${EX.join(" | ")} |`, `|---|${EX.map(() => "---:").join("|")}|`);
for (const t of OFFICIAL_THEMES) L.push(`| ${t} | ${EX.map((e) => inv.questions.filter((q) => q.occurrences.some((o) => o.examType === e && o.theme === t)).length).join(" | ")} |`);
L.push("", "Remarque : « Que dit l'article 1er de la Constitution française ? » est classée en *Principes et valeurs* dans la liste CR et en *Droits et devoirs* dans la liste NAT ; chaque mention conserve son classement.", "");

L.push("## 4. Répartition par notion de l'arrêté (questions de connaissance)", "", `| Notion | ${EX.join(" | ")} |`, `|---|${EX.map(() => "---:").join("|")}|`);
const notionCount: Record<string, Record<string, number>> = {};
for (const q of inv.questions) {
  const it = byId.get(q.id);
  if (!it) continue;
  for (const o of q.occurrences) {
    const n = inferNotion(o.theme, q.text, it, refs);
    (notionCount[n] ??= {})[o.examType] = (notionCount[n][o.examType] ?? 0) + 1;
  }
}
for (const n of Object.keys(NOTION_LABELS).filter((n) => !n.startsWith("MES"))) L.push(`| ${NOTION_LABELS[n]} | ${EX.map((e) => notionCount[n]?.[e] ?? 0).join(" | ")} |`);
L.push("", "Le rattachement à une notion est déduit (fiche de référence, mots-clés) : les listes officielles ne publient pas la notion de chaque question.", "");

const status = (c?: string) => c ?? "verified";
L.push("## 5. Couverture des QCM rédigés", "", "| | Questions | QCM rédigés | Vérifiés | À confirmer | Non vérifiés |", "|---|---:|---:|---:|---:|---:|");
for (const e of EX) {
  const qs = inv.questions.filter((q) => q.examTypes.includes(e));
  const its = qs.map((q) => byId.get(q.id)).filter(Boolean);
  L.push(`| ${e} | ${qs.length} | ${its.length} | ${its.filter((i) => status(i!.c) === "verified").length} | ${its.filter((i) => i!.c === "needs_review").length} | ${its.filter((i) => i!.c === "unverified").length} |`);
}
const allIts = items;
L.push(`| **Total unique** | ${inv.questions.length} | ${allIts.length} | ${allIts.filter((i) => status(i.c) === "verified").length} | ${allIts.filter((i) => i.c === "needs_review").length} | ${allIts.filter((i) => i.c === "unverified").length} |`, "");
L.push(`Mises en situation reconstituées (non officielles) : **${scen.length}** (${scen.filter((s) => s.theme.startsWith("Principes")).length} en Principes et valeurs, ${scen.filter((s) => s.theme === "Droits et devoirs").length} en Droits et devoirs), dont ${scen.filter((s) => s.c === "needs_review").length} à confirmer.`, "");

L.push("## 6. Réponses à confirmer (exclues des examens blancs)", "");
for (const it of [...allIts, ...scen].filter((i) => i.c === "needs_review")) {
  const q = inv.questions.find((x) => x.id === it.id);
  L.push(`- \`${it.id}\` — ${q?.text ?? (it as { q?: string }).q} → réponse retenue : « ${it.a} »`);
}
L.push("");
const missing = inv.questions.filter((q) => !byId.has(q.id));
L.push("## 7. Questions sans QCM rédigé", "", missing.length ? missing.map((m) => `- ${m.id} — ${m.text}`).join("\n") : "Aucune : 100 % des questions officielles uniques disposent d'un QCM.", "");
writeFileSync(join(ROOT, "DATA_COVERAGE.md"), L.join("\n"));
console.log("DATA_COVERAGE.md écrit.");
