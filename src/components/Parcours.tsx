"use client";
import { RequireExam } from "./ExamChoice";
import { BrowseList, BrowseRunner } from "./BrowseRunner";

export function ParcoursClient({ view, theme }: { view: "liste" | "parcours"; theme?: string }) {
  return <RequireExam>{(exam) => (view === "liste" ? <BrowseList exam={exam} theme={theme} /> : <BrowseRunner key={`${exam}-${theme}`} exam={exam} theme={theme} />)}</RequireExam>;
}
