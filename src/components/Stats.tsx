import type { Readiness as R } from "@/lib/readiness";

export function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "ok" | "warn" }) {
  return (
    <div className="card p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className={`text-2xl font-bold ${tone === "ok" ? "text-ok" : tone === "warn" ? "text-warn" : ""}`}>{value}</p>
      {sub && <p className="text-xs text-muted">{sub}</p>}
    </div>
  );
}

export function Bar({ value, tone }: { value: number; tone?: string }) {
  const color = tone ?? (value >= 0.85 ? "bg-ok" : value >= 0.6 ? "bg-warn" : "bg-rouge");
  return (
    <div className="h-2 mt-1 rounded-full bg-surface-2 overflow-hidden" aria-hidden>
      <div className={`h-full ${value ? color : ""}`} style={{ width: `${Math.round(value * 100)}%` }} />
    </div>
  );
}

export function Readiness({ r }: { r: R }) {
  return (
    <div>
      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-bold text-bleu">{r.score}</span>
        <span className="text-muted">/ 100</span>
        <span className="ml-2 font-medium">{r.label}</span>
      </div>
      <ul className="mt-3 space-y-2 text-sm">
        {r.criteria.map((c) => (
          <li key={c.key}>
            <div className="flex justify-between gap-2">
              <span>{c.met ? "✅" : "◻️"} {c.label}</span>
              <span className="text-muted whitespace-nowrap">{c.value}</span>
            </div>
            <Bar value={c.progress} tone="bg-bleu" />
            <span className="text-xs text-muted">Objectif : {c.target}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted">Indicateur pédagogique interne et prudent : il ne garantit pas la réussite à l&apos;examen officiel.</p>
    </div>
  );
}
