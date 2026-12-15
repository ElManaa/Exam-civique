import { describe, expect, it } from "vitest";
import { masteryOf, priority, review } from "../../src/lib/srs";
import { composeExam, PASS_THRESHOLD, remainingSeconds, scoreExam, type PoolItem } from "../../src/lib/exam";
import { computeReadiness } from "../../src/lib/readiness";
import structure from "../../data/official/exam-structure.json";

const now = new Date("2026-11-07T10:00:00Z");

describe("répétition espacée", () => {
  it("une erreur fait revenir la question rapidement (10 min) et compte un échec", () => {
    const s = review(null, false, now);
    expect(s.box).toBe(1);
    expect(s.lapses).toBe(1);
    expect(new Date(s.dueAt).getTime() - now.getTime()).toBe(10 * 60000);
  });
  it("des réussites répétées espacent progressivement les révisions", () => {
    let s = review(null, true, now);
    const intervals = [s.intervalMin];
    for (let i = 0; i < 4; i++) {
      s = review(s, true, now);
      intervals.push(s.intervalMin);
    }
    for (let i = 1; i < intervals.length; i++) expect(intervals[i]).toBeGreaterThan(intervals[i - 1]);
    expect(masteryOf(s)).toBe("mastered");
  });
  it("tient compte de la difficulté et de la confiance déclarée", () => {
    const base = review(review(null, true, now), true, now);
    const hard = review(review(null, true, now), true, now, { difficulty: "hard" });
    expect(hard.intervalMin).toBeLessThan(base.intervalMin);
    const guessed = review(review(null, true, now), true, now, { confidence: 1 });
    expect(guessed.box).toBeLessThan(base.box);
  });
  it("une erreur sur une question maîtrisée la fait redescendre", () => {
    let s = review(null, true, now);
    for (let i = 0; i < 5; i++) s = review(s, true, now);
    s = review(s, false, now);
    expect(s.box).toBe(1);
    expect(masteryOf(s)).toBe("fragile");
    expect(masteryOf(null)).toBe("unknown");
  });
  it("les questions dues et souvent ratées sont prioritaires", () => {
    const due = review(review(null, false, now), false, now);
    const later = review(review(review(null, true, now), true, now), true, now);
    const t = new Date(now.getTime() + 3600000);
    expect(priority(due, t)).toBeGreaterThan(priority(later, t));
  });
});

function pool(): PoolItem[] {
  const items: PoolItem[] = [];
  for (const th of structure.themes)
    for (const n of th.notions)
      for (let i = 0; i < 15; i++) items.push({ id: `${n.code}-${i}`, theme: th.theme, notion: n.code, type: n.kind === "scenario" ? "practice_scenario" : "official_knowledge" });
  return items;
}

describe("examen blanc", () => {
  it("respecte la répartition réglementaire : 40 questions, 28 connaissances + 12 mises en situation", () => {
    const p = pool();
    const c = composeExam(p);
    expect(c.questionIds).toHaveLength(40);
    expect(new Set(c.questionIds).size).toBe(40);
    const byId = new Map(p.map((x) => [x.id, x]));
    const per = (theme: string) => c.questionIds.filter((id) => byId.get(id)!.theme === theme).length;
    expect(per("Principes et valeurs de la République")).toBe(11);
    expect(per("Système institutionnel et politique")).toBe(6);
    expect(per("Droits et devoirs")).toBe(11);
    expect(per("Histoire, géographie et culture")).toBe(8);
    expect(per("Vivre dans la société française")).toBe(4);
    expect(c.questionIds.filter((id) => byId.get(id)!.type === "practice_scenario")).toHaveLength(12);
    for (const s of c.slots) expect(s.picked).toBe(s.wanted);
    expect(c.deviations).toEqual([]);
  });
  it("produit une sélection différente à chaque tentative et évite les questions récentes", () => {
    const p = pool();
    const a = composeExam(p);
    const b = composeExam(p, { avoid: new Set(a.questionIds) });
    const overlap = b.questionIds.filter((id) => a.questionIds.includes(id)).length;
    expect(overlap).toBe(0);
  });
  it("complète par une autre notion du thème quand le vivier est insuffisant, et le signale", () => {
    const p = pool().filter((x) => !(x.notion === "UE" ));
    const c = composeExam(p);
    expect(c.questionIds).toHaveLength(40);
    expect(c.deviations.join(" ")).toMatch(/Institutions européennes/);
  });
  it("calcule le score : 1 point par bonne réponse, 0 sinon ; réussite à 32/40", () => {
    const ids = Array.from({ length: 40 }, (_, i) => `q${i}`);
    const correct = Object.fromEntries(ids.map((id) => [id, `${id}_0`]));
    const resp = (n: number) => Object.fromEntries(ids.slice(0, n).map((id) => [id, `${id}_0`]));
    expect(PASS_THRESHOLD).toBe(32);
    expect(scoreExam(ids, resp(32), correct)).toMatchObject({ score: 32, passed: true, unanswered: 8 });
    expect(scoreExam(ids, resp(31), correct)).toMatchObject({ score: 31, passed: false });
    const wrong = { ...resp(40), q0: "q0_1" };
    expect(scoreExam(ids, wrong, correct).score).toBe(39);
  });
  it("chronomètre : temps restant et expiration", () => {
    expect(remainingSeconds(new Date(now.getTime() + 45 * 60000).toISOString(), now)).toBe(2700);
    expect(remainingSeconds(new Date(now.getTime() - 1000).toISOString(), now)).toBe(0);
  });
});

describe("indicateur de préparation", () => {
  it("reste bas sans travail et atteint « avancé » seulement si tous les critères sont remplis", () => {
    expect(computeReadiness({ officialTotal: 209, officialStudied: 0, recentKnowledgeRate: null, recentKnowledgeCount: 0, lastExamScores: [], scenarioRate: null, scenarioCount: 0 }).level).toBe("debut");
    const r = computeReadiness({ officialTotal: 209, officialStudied: 209, recentKnowledgeRate: 0.93, recentKnowledgeCount: 200, lastExamScores: [37, 38, 36], scenarioRate: 0.9, scenarioCount: 50 });
    expect(r.level).toBe("avance");
    expect(r.score).toBe(100);
    const almost = computeReadiness({ officialTotal: 209, officialStudied: 209, recentKnowledgeRate: 0.93, recentKnowledgeCount: 200, lastExamScores: [37, 30, 36], scenarioRate: 0.9, scenarioCount: 50 });
    expect(almost.level).not.toBe("avance");
  });
});
