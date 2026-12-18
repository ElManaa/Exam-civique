"use client";
import { EXAM_TYPES, examLabel, type ExamType } from "@/lib/constants";
import { setExam, useHydrated, useStore } from "@/lib/local-store";

const DESC: Record<ExamType, string> = {
  CR: "Première carte de résident (10 ans)",
  NAT: "Naturalisation ou réintégration dans la nationalité",
  CSP: "Première carte de séjour pluriannuelle",
};

/** Grandes cartes de choix de la mention (premier passage d'un visiteur). */
export function ExamPicker({ compact = false }: { compact?: boolean }) {
  const store = useStore();
  return (
    <div className={`grid gap-3 ${compact ? "sm:grid-cols-3" : "sm:grid-cols-3"}`}>
      {EXAM_TYPES.map((e) => (
        <button
          key={e.code}
          type="button"
          data-testid={`pick-${e.code}`}
          onClick={() => setExam(e.code)}
          className={`card p-4 text-left hover:border-bleu transition ${store.exam === e.code ? "border-bleu ring-2 ring-bleu" : ""}`}
        >
          <p className="font-semibold">{e.label}</p>
          <p className="text-xs text-muted mt-1">{DESC[e.code]}</p>
        </button>
      ))}
    </div>
  );
}

/** Sélecteur compact dans l'en-tête. */
export function ExamSelector() {
  const store = useStore();
  const hydrated = useHydrated();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="sr-only">Mention d&apos;examen</span>
      <select
        aria-label="Mention d'examen"
        className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm font-semibold max-w-[11rem]"
        value={hydrated ? store.exam ?? "" : ""}
        onChange={(e) => e.target.value && setExam(e.target.value as ExamType)}
      >
        <option value="" disabled>
          Choisir mon examen
        </option>
        {EXAM_TYPES.map((e) => (
          <option key={e.code} value={e.code}>
            {e.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Affiche le contenu seulement une fois la mention choisie (sinon le sélecteur). */
export function RequireExam({ children }: { children: (exam: ExamType) => React.ReactNode }) {
  const store = useStore();
  const hydrated = useHydrated();
  if (!hydrated) return <p className="text-muted">Chargement…</p>;
  if (!store.exam)
    return (
      <div className="card p-5 space-y-3">
        <p className="font-semibold">Pour quel examen vous entraînez-vous ?</p>
        <p className="text-sm text-muted">Vous pourrez changer à tout moment. Votre progression reste dans ce navigateur.</p>
        <ExamPicker compact />
      </div>
    );
  return <>{children(store.exam)}</>;
}

export const ExamName = () => {
  const s = useStore();
  const h = useHydrated();
  return <>{h && s.exam ? examLabel(s.exam) : ""}</>;
};
