"use client";
/**
 * Toute la progression du visiteur est stockée dans SON navigateur (localStorage) :
 * aucun compte, aucune donnée envoyée au serveur. Chaque visiteur démarre à zéro.
 * Ce stockage est strictement nécessaire au service demandé (exempté de consentement, CNIL).
 */
import { useSyncExternalStore } from "react";
import type { ExamType } from "./constants";
import { review, type SrsState } from "./srs";

export interface AnswerRec {
  /** question */ q: string;
  /** mention */ e: ExamType;
  /** mode */ m: string;
  ok: 0 | 1;
  ms: number | null;
  /** confiance 1..3 */ c: number | null;
  /** première réponse à cette question (toutes mentions) */ f: 0 | 1;
  /** horodatage ISO */ t: string;
  /** thème */ th: string;
  /** notion */ n: string;
  /** o = officielle, s = mise en situation */ k: "o" | "s";
}

export interface ExamRec {
  id: string;
  exam: ExamType;
  startedAt: string;
  endsAt: string;
  finishedAt: string | null;
  ids: string[];
  responses: Record<string, string>;
  flags: string[];
  score: number | null;
  total: number;
  passed: boolean | null;
  deviations: string[];
}

export interface Store {
  v: 1;
  exam: ExamType | null;
  answers: AnswerRec[];
  srs: Record<string, SrsState>;
  exams: ExamRec[];
  cursors: Record<string, string>;
}

const KEY = "civique-prepa:v1";
const MAX_ANSWERS = 20000;
export const EMPTY: Store = Object.freeze({ v: 1, exam: null, answers: [], srs: {}, exams: [], cursors: {} }) as Store;

let current: Store | null = null;
const listeners = new Set<() => void>();

function read(): Store {
  try {
    const raw = typeof window !== "undefined" ? window.localStorage.getItem(KEY) : null;
    if (!raw) return { ...EMPTY, answers: [], srs: {}, exams: [], cursors: {} };
    const s = JSON.parse(raw) as Store;
    if (s.v !== 1) throw new Error("version");
    return { ...EMPTY, ...s };
  } catch {
    return { ...EMPTY, answers: [], srs: {}, exams: [], cursors: {} };
  }
}

export function getStore(): Store {
  if (!current) current = read();
  return current;
}

export function setStore(update: (s: Store) => Store) {
  current = update(getStore());
  try {
    window.localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* stockage plein ou désactivé : la session continue en mémoire */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      current = read();
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

/** Hook React : renvoie EMPTY pendant le rendu serveur, puis l'état du navigateur. */
export function useStore(): Store {
  return useSyncExternalStore(subscribe, getStore, () => EMPTY);
}

/** Vrai une fois le composant monté côté navigateur (évite d'afficher l'état vide comme réel). */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export function setExam(exam: ExamType) {
  setStore((s) => ({ ...s, exam }));
}

export function recordAnswer(
  q: { id: string; difficulty: string; type: string; theme: string; notion: string },
  exam: ExamType,
  mode: string,
  correct: boolean,
  extra: { ms?: number | null; confidence?: number | null; at?: Date } = {},
) {
  const at = extra.at ?? new Date();
  setStore((s) => {
    const first = !s.answers.some((a) => a.q === q.id);
    const rec: AnswerRec = { q: q.id, e: exam, m: mode, ok: correct ? 1 : 0, ms: extra.ms ?? null, c: extra.confidence ?? null, f: first ? 1 : 0, t: at.toISOString(), th: q.theme, n: q.notion, k: q.type === "practice_scenario" ? "s" : "o" };
    const answers = [...s.answers, rec].slice(-MAX_ANSWERS);
    const srs = { ...s.srs, [q.id]: review(s.srs[q.id] ?? null, correct, at, { difficulty: q.difficulty, confidence: extra.confidence ?? null }) };
    return { ...s, answers, srs };
  });
}

export function saveExam(rec: ExamRec) {
  setStore((s) => ({ ...s, exams: [rec, ...s.exams.filter((e) => e.id !== rec.id)].slice(0, 100) }));
}

export function setCursor(key: string, questionId: string) {
  setStore((s) => ({ ...s, cursors: { ...s.cursors, [key]: questionId } }));
}

/** Efface toute la progression stockée dans ce navigateur. */
export function resetAll() {
  setStore(() => ({ ...EMPTY, answers: [], srs: {}, exams: [], cursors: {} }));
}

export function exportJson(): string {
  return JSON.stringify(getStore());
}

export function importJson(raw: string) {
  const s = JSON.parse(raw) as Store;
  if (s.v !== 1 || !Array.isArray(s.answers)) throw new Error("Fichier invalide");
  setStore(() => ({ ...EMPTY, ...s }));
}
