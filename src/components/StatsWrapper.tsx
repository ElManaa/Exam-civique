"use client";
import { RequireExam } from "./ExamChoice";
import { StatsPage } from "./Dashboard";

export function RequireExamStats() {
  return <RequireExam>{() => <StatsPage />}</RequireExam>;
}
