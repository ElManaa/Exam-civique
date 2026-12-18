"use client";
import { useRouter } from "next/navigation";
import type { ExamType } from "@/lib/constants";
import { setExam } from "@/lib/local-store";

/** Choisit la mention de la page puis lance l'entraînement ou un examen blanc. */
export function StartMention({ code, label }: { code: ExamType; label: string }) {
  const router = useRouter();
  const go = (href: string) => {
    setExam(code);
    router.push(href);
  };
  return (
    <div className="flex flex-wrap gap-2 pt-1">
      <button className="btn btn-primary" onClick={() => go("/entrainement?mode=libre")}>
        ▶ M&apos;entraîner ({label})
      </button>
      <button className="btn btn-danger" onClick={() => go("/examen")}>
        ⏱ Examen blanc ({label})
      </button>
    </div>
  );
}
