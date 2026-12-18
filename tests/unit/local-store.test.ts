import { beforeEach, describe, expect, it } from "vitest";

// Faux navigateur : localStorage en mémoire
const mem = new Map<string, string>();
(globalThis as unknown as { window: unknown }).window = {
  localStorage: { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) },
  addEventListener() {},
  removeEventListener() {},
};
const ls = await import("../../src/lib/local-store");

const q = { id: "q_test", difficulty: "medium", type: "official_knowledge", theme: "Droits et devoirs", notion: "OBLIGATIONS" };

describe("stockage local du visiteur", () => {
  beforeEach(() => ls.resetAll());
  it("démarre vide (aucune progression prédéfinie)", () => {
    const s = ls.getStore();
    expect(s.exam).toBeNull();
    expect(s.answers).toEqual([]);
    expect(s.srs).toEqual({});
    expect(s.exams).toEqual([]);
  });
  it("enregistre les réponses et la répétition espacée dans le navigateur", () => {
    ls.setExam("NAT");
    ls.recordAnswer(q, "NAT", "libre", false);
    ls.recordAnswer(q, "NAT", "libre", true);
    const s = ls.getStore();
    expect(s.answers).toHaveLength(2);
    expect(s.answers[0].f).toBe(1);
    expect(s.answers[1].f).toBe(0);
    expect(s.srs.q_test.lastCorrect).toBe(1);
    expect(JSON.parse(mem.get("civique-prepa:v1")!).answers).toHaveLength(2);
  });
  it("export / import / effacement", () => {
    ls.setExam("CR");
    ls.recordAnswer(q, "CR", "libre", true);
    const dump = ls.exportJson();
    ls.resetAll();
    expect(ls.getStore().answers).toHaveLength(0);
    ls.importJson(dump);
    expect(ls.getStore().answers).toHaveLength(1);
    expect(() => ls.importJson('{"v":2}')).toThrow();
  });
});
