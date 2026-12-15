"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { EXAM_TYPES } from "@/lib/constants";

export function ContributionForm() {
  const [msg, setMsg] = useState<string | null>(null);
  const router = useRouter();
  return (
    <form
      className="grid gap-2 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const r = await fetch("/api/contributions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(f)) });
        const d = await r.json();
        setMsg(d.message ?? d.error);
        if (r.ok) {
          (e.target as HTMLFormElement).reset();
          router.refresh();
        }
      }}
    >
      <label className="text-sm">Mention
        <select name="exam" className="mt-1 w-full rounded-lg border border-border bg-surface px-2 py-2">{EXAM_TYPES.map((x) => <option key={x.code} value={x.code}>{x.label}</option>)}</select>
      </label>
      <label className="text-sm">Mois de l&apos;examen (facultatif)
        <input type="month" name="examMonth" className="mt-1 w-full rounded-lg border border-border bg-surface px-2 py-2" />
      </label>
      <label className="text-sm sm:col-span-2">Sujet ou type de question rencontré *
        <input name="topic" required minLength={5} maxLength={300} placeholder="Ex. : mise en situation sur un conflit de voisinage" className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2" />
      </label>
      <label className="text-sm">Difficulté ressentie
        <select name="difficulty" className="mt-1 w-full rounded-lg border border-border bg-surface px-2 py-2"><option value="">—</option><option>facile</option><option>moyenne</option><option>difficile</option></select>
      </label>
      <label className="text-sm sm:col-span-2">Précisions (facultatif)
        <textarea name="details" maxLength={2000} rows={3} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2" />
      </label>
      <div className="sm:col-span-2 flex items-center gap-3">
        <button className="btn btn-primary">Envoyer pour modération</button>
        {msg && <span className="text-sm" role="status">{msg}</span>}
      </div>
    </form>
  );
}

export function ModerationButtons({ id }: { id: number }) {
  const router = useRouter();
  const act = async (status: string) => {
    await fetch(`/api/contributions/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    router.refresh();
  };
  return (
    <span className="flex gap-1">
      <button className="btn btn-ghost !py-1 !px-2" onClick={() => act("approved")}>Publier</button>
      <button className="btn btn-ghost !py-1 !px-2" onClick={() => act("rejected")}>Rejeter</button>
    </span>
  );
}
