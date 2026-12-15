"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { EXAM_TYPES, type ExamType } from "@/lib/constants";

export function ExamSelector({ current }: { current: ExamType }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="sr-only">Mention d&apos;examen</span>
      <select
        aria-label="Mention d'examen"
        className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm font-semibold"
        value={current}
        disabled={pending}
        onChange={(e) => {
          document.cookie = `exam=${e.target.value}; path=/; max-age=31536000; samesite=lax`;
          start(() => router.refresh());
        }}
      >
        {EXAM_TYPES.map((e) => (
          <option key={e.code} value={e.code}>
            {e.label}
          </option>
        ))}
      </select>
    </label>
  );
}
