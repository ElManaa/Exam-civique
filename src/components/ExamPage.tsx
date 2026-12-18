"use client";
import { useSearchParams } from "next/navigation";
import { RequireExam } from "./ExamChoice";
import { ExamHistory, ExamSession, StartExam } from "./ExamFlow";
import { examLabel } from "@/lib/constants";

export function ExamStartBlock() {
  return (
    <RequireExam>
      {(exam) => (
        <div className="space-y-4">
          <p className="text-sm">
            Mention : <strong>{examLabel(exam)}</strong> (modifiable en haut de page)
          </p>
          <StartExam exam={exam} />
          <div>
            <h2 className="font-semibold mb-1 mt-4">Mes examens précédents</h2>
            <ExamHistory exam={exam} />
          </div>
        </div>
      )}
    </RequireExam>
  );
}

export function ExamSessionPage() {
  const id = useSearchParams().get("id") ?? "";
  return <ExamSession id={id} />;
}
