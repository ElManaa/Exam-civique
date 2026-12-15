import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { loadContent, loadReferences, loadScenarios, validateAgainstInventory, validateItem } from "../../scripts/lib/content";
import { normalizeKey } from "../../scripts/lib/official-sources";
import type { InventoryQuestion } from "../../scripts/lib/inventory";

const inv = JSON.parse(readFileSync(join(process.cwd(), "data/official/inventory.json"), "utf8")) as { questions: InventoryQuestion[] };
const refs = loadReferences();
const { items } = loadContent();
const scenarios = loadScenarios();

describe("qualité des contenus", () => {
  it("couvre 100 % des questions officielles uniques, sans doublon ni identifiant inconnu", () => {
    expect(inv.questions).toHaveLength(516);
    expect(validateAgainstInventory(inv.questions, items)).toEqual([]);
  });
  it("chaque QCM a un intitulé, 4 propositions distinctes, une seule bonne réponse, une explication, une astuce et une source", () => {
    for (const it of [...items, ...scenarios]) {
      const errors = validateItem(it, refs, { requireQuestion: it.id.startsWith("s_") }).filter((i) => i.level === "error");
      expect(errors, it.id).toEqual([]);
      expect([it.a, ...it.w]).toHaveLength(4);
    }
    for (const q of inv.questions) expect(q.text.trim().length).toBeGreaterThan(5);
  });
  it("chaque question officielle est rattachée à au moins une mention et un thème officiel", () => {
    const themes = new Set(["Principes et valeurs de la République", "Système institutionnel et politique", "Droits et devoirs", "Histoire, géographie et culture", "Vivre dans la société française"]);
    for (const q of inv.questions) {
      expect(q.examTypes.length).toBeGreaterThan(0);
      for (const o of q.occurrences) expect(themes.has(o.theme)).toBe(true);
    }
  });
  it("le libellé officiel de l'inventaire est identique à celui des listes importées", () => {
    for (const exam of ["CR", "CSP", "NAT"]) {
      const list = JSON.parse(readFileSync(join(process.cwd(), `data/official/lists/${exam}.json`), "utf8")) as { entries: { text: string; key: string }[] };
      const texts = new Set(inv.questions.flatMap((q) => q.occurrences.filter((o) => o.examType === exam).map((o) => o.text)));
      for (const e of list.entries) expect(texts.has(e.text), e.text).toBe(true);
    }
  });
  it("les mises en situation sont distinguées des questions officielles", () => {
    expect(scenarios.length).toBeGreaterThanOrEqual(60);
    for (const s of scenarios) expect(s.id.startsWith("s_")).toBe(true);
    const officialKeys = new Set(inv.questions.map((q) => q.key));
    for (const s of scenarios) expect(officialKeys.has(normalizeKey(s.q))).toBe(false);
  });
  it("aucune astuce mémoire générique", () => {
    for (const it of items) expect(it.m).not.toMatch(/relis(ez)? cette réponse/i);
  });
});
