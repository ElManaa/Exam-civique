"use client";
import type { ExamType } from "./constants";
import type { PoolItem, QData } from "./types";

const pools = new Map<ExamType, Promise<PoolItem[]>>();
const questions = new Map<string, Promise<QData>>();

export function loadPool(exam: ExamType): Promise<PoolItem[]> {
  if (!pools.has(exam)) pools.set(exam, fetch(`/api/pool/${exam}`).then((r) => r.json()));
  return pools.get(exam)!;
}

export function loadQuestion(id: string): Promise<QData> {
  if (!questions.has(id)) questions.set(id, fetch(`/api/q/${id}`).then((r) => { if (!r.ok) throw new Error("Question introuvable"); return r.json(); }));
  return questions.get(id)!;
}

export const loadQuestions = (ids: string[]) => Promise.all(ids.map(loadQuestion));
