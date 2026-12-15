import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { OFFICIAL_SOURCES, linesToQuestions, normalizeKey, parseHtmlList, parseSource } from "../../scripts/lib/official-sources";
import { diffLists, similarity } from "../../scripts/lib/diff";
import { buildInventory, duplicatesWithin } from "../../scripts/lib/inventory";

const snap = (exam: string) => {
  const dir = join(process.cwd(), "data/sources/snapshots");
  const f = readdirSync(dir).filter((x) => x.startsWith(exam + "-")).sort().pop()!;
  return new Uint8Array(readFileSync(join(dir, f)));
};

describe("extraction des listes officielles", () => {
  it("CR : 209 questions réparties sur les 5 thèmes", async () => {
    const r = await parseSource(OFFICIAL_SOURCES[0], snap("CR"));
    expect(r.entries).toHaveLength(209);
    expect(new Set(r.entries.map((e) => e.theme)).size).toBe(5);
    expect(r.warnings).toEqual([]);
  });
  it("CSP : 191 questions dont 1 doublon interne", async () => {
    const r = await parseSource(OFFICIAL_SOURCES[1], snap("CSP"));
    expect(r.entries).toHaveLength(191);
    expect(duplicatesWithin(r.entries)).toHaveLength(1);
  });
  it("NAT : 244 lignes non vides, 1 doublon, cellule « ? » ignorée et signalée", async () => {
    const r = await parseSource(OFFICIAL_SOURCES[2], snap("NAT"));
    expect(r.entries).toHaveLength(244);
    expect(duplicatesWithin(r.entries)).toEqual(["Qui peut se présenter aux élections présidentielles ?"]);
    expect(r.warnings.some((w) => w.includes("« ? »"))).toBe(true);
    // une question répartie sur deux lignes du PDF est bien recollée
    expect(r.entries.some((e) => e.text.startsWith("Une personne, n'ayant pas d'accès à internet") && e.text.endsWith("Où peut-elle s'inscrire ?"))).toBe(true);
  });
  it("conserve le libellé officiel exact (pas de reformulation)", async () => {
    const r = await parseSource(OFFICIAL_SOURCES[0], snap("CR"));
    expect(r.entries[0].text).toBe("Parmi les propositions suivantes, laquelle constitue une participation citoyenne ?");
    expect(r.entries.find((e) => e.text.includes("Aux armes"))!.text).toBe('Complétez ces paroles de la Marseillaise : "Aux armes […] ! Formez vos bataillons"');
  });
  it("détecte une page dont la structure a changé (0 question)", () => {
    const r = parseHtmlList("<html><body><p>Nouvelle mise en page</p></body></html>", "CR");
    expect(r.entries).toHaveLength(0);
    expect(r.warnings[0]).toMatch(/structure/);
  });
  it("recolle les lignes coupées et ignore les en-têtes de page", () => {
    const r = linesToQuestions(["Droits et devoirs", "Intitulé de la question", "Une personne est privée de ses droits pendant 5 ans.", "Parmi ces propositions laquelle est correcte ?", "Quel est l'âge de la majorité civile en France ?"], "NAT");
    expect(r.entries.map((e) => e.text)).toEqual(["Une personne est privée de ses droits pendant 5 ans. Parmi ces propositions laquelle est correcte ?", "Quel est l'âge de la majorité civile en France ?"]);
  });
  it("normalizeKey rapproche les variantes typographiques", () => {
    expect(normalizeKey("Qui dirige l'action du Gouvernement ?")).toBe(normalizeKey("Qui dirige l’action du gouvernement?"));
    expect(normalizeKey('Allons enfants de la patrie [...]')).toBe(normalizeKey("Allons enfants de la patrie…"));
  });
});

describe("inventaire et différentiel", () => {
  it("fusionne les questions communes entre mentions", async () => {
    const by = {
      CR: (await parseSource(OFFICIAL_SOURCES[0], snap("CR"))).entries,
      CSP: (await parseSource(OFFICIAL_SOURCES[1], snap("CSP"))).entries,
      NAT: (await parseSource(OFFICIAL_SOURCES[2], snap("NAT"))).entries,
    };
    const inv = buildInventory(by);
    expect(inv).toHaveLength(516);
    expect(inv.filter((q) => q.examTypes.length === 3)).toHaveLength(4);
    expect(new Set(inv.map((q) => q.id)).size).toBe(516);
  });
  it("classe ajouts, retraits et modifications", () => {
    const mk = (text: string) => ({ examType: "CR" as const, theme: "Droits et devoirs" as const, position: 1, text, key: normalizeKey(text) });
    const d = diffLists([mk("Quelle est la durée du mandat des députés ?"), mk("Question retirée ?")], [mk("Quelle est la durée du mandat des députés français ?"), mk("Nouvelle question sur le vote ?")]);
    expect(d.modified).toHaveLength(1);
    expect(d.added.map((a) => a.text)).toEqual(["Nouvelle question sur le vote ?"]);
    expect(d.removed.map((a) => a.text)).toEqual(["Question retirée ?"]);
    expect(similarity("abc", "abc")).toBe(1);
  });
});
