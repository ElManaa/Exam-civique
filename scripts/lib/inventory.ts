/**
 * Construit l'inventaire unifié des questions officielles à partir des
 * extractions par mention. Deux libellés sont considérés comme la même
 * question si leur clé normalisée est identique (casse, accents, ponctuation,
 * espaces ignorés). Le libellé exact de chaque mention est conservé.
 */
import { type ExamType, type OfficialEntry, type Theme, stableId } from "./official-sources";

export interface OfficialOccurrence {
  examType: ExamType;
  position: number;
  theme: Theme;
  text: string;
}

export interface InventoryQuestion {
  id: string;
  key: string;
  /** Libellé de référence (première occurrence, ordre CR > CSP > NAT) */
  text: string;
  theme: Theme;
  examTypes: ExamType[];
  occurrences: OfficialOccurrence[];
}

export interface Inventory {
  generatedAt: string;
  sources: Record<ExamType, { documentUrl: string; verifiedAt: string; count: number; uniqueCount: number; duplicates: string[]; warnings: string[] }>;
  questions: InventoryQuestion[];
}

const ORDER: ExamType[] = ["CR", "CSP", "NAT"];

export function buildInventory(byExam: Record<ExamType, OfficialEntry[]>): InventoryQuestion[] {
  const map = new Map<string, InventoryQuestion>();
  for (const exam of ORDER) {
    for (const e of byExam[exam] ?? []) {
      let q = map.get(e.key);
      if (!q) {
        q = { id: stableId(e.key), key: e.key, text: e.text, theme: e.theme, examTypes: [], occurrences: [] };
        map.set(e.key, q);
      }
      if (!q.examTypes.includes(exam)) q.examTypes.push(exam);
      q.occurrences.push({ examType: exam, position: e.position, theme: e.theme, text: e.text });
    }
  }
  return [...map.values()];
}

export function duplicatesWithin(entries: OfficialEntry[]): string[] {
  const seen = new Map<string, number>();
  for (const e of entries) seen.set(e.key, (seen.get(e.key) ?? 0) + 1);
  return entries.filter((e, i) => (seen.get(e.key) ?? 0) > 1 && entries.findIndex((x) => x.key === e.key) === i).map((e) => e.text);
}
