"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function StartExamButton({ exam }: { exam: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="btn btn-danger text-lg"
      disabled={busy}
      data-testid="start-exam"
      onClick={async () => {
        setBusy(true);
        const r = await fetch("/api/exam/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ exam }) });
        const { id } = await r.json();
        router.push(`/examen/${id}`);
      }}
    >
      ⏱ Démarrer un examen blanc
    </button>
  );
}
