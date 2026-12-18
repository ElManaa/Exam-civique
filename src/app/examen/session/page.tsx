import type { Metadata } from "next";
import { Suspense } from "react";
import { ExamSessionPage } from "@/components/ExamPage";

export const metadata: Metadata = { title: "Examen blanc en cours", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <Suspense fallback={<p className="text-muted">Chargement…</p>}>
      <ExamSessionPage />
    </Suspense>
  );
}
