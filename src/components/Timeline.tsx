"use client";
import { useMemo, useState } from "react";

export interface TLEvent { year: number; date?: string; title: string; detail: string; period: string }

const PERIODS = ["Monarchie et Révolution", "XIXe siècle", "Guerres mondiales", "Ve République", "Europe"];

export function Timeline({ events }: { events: TLEvent[] }) {
  const [period, setPeriod] = useState<string | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [quiz, setQuiz] = useState(false);
  const shown = events.filter((e) => !period || e.period === period);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button className={`chip !text-sm !px-3 !py-1 ${!period ? "bg-bleu-soft text-bleu" : "bg-surface-2"}`} onClick={() => setPeriod(null)}>Toutes</button>
        {PERIODS.map((p) => (
          <button key={p} className={`chip !text-sm !px-3 !py-1 ${period === p ? "bg-bleu-soft text-bleu" : "bg-surface-2"}`} onClick={() => setPeriod(p)}>{p}</button>
        ))}
        <button className="btn btn-primary !py-1 ml-auto" onClick={() => setQuiz(!quiz)}>{quiz ? "Voir la frise" : "🎲 Quiz des dates"}</button>
      </div>
      {quiz ? (
        <DateQuiz events={shown} />
      ) : (
        <ol className="relative border-l-2 border-bleu ml-3 space-y-3">
          {shown.map((e, i) => (
            <li key={e.title} className="ml-5">
              <span className="absolute -left-[9px] mt-1.5 h-4 w-4 rounded-full bg-surface border-2 border-bleu" aria-hidden />
              <button className="text-left w-full card p-3 hover:border-bleu" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
                <span className="font-bold text-bleu mr-2">{e.date ?? e.year}</span>
                <span className="font-medium">{e.title}</span>
                {open === i && <p className="text-sm text-muted mt-2">{e.detail}</p>}
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function DateQuiz({ events }: { events: TLEvent[] }) {
  const [seed, setSeed] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState({ n: 0, ok: 0 });
  const { ev, options } = useMemo(() => {
    const ev = events[Math.floor(Math.random() * events.length)];
    const years = [...new Set(events.map((e) => e.year).filter((y) => y !== ev.year))].sort(() => Math.random() - 0.5).slice(0, 3);
    return { ev, options: [ev.year, ...years].sort(() => Math.random() - 0.5) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, events]);
  if (!ev) return null;
  return (
    <div className="card p-5 space-y-3">
      <p className="text-sm text-muted">Score : {score.ok}/{score.n}</p>
      <p className="text-xl font-semibold">En quelle année ? — {ev.title}</p>
      <div className="grid grid-cols-2 gap-2">
        {options.map((y) => (
          <button
            key={y}
            disabled={picked !== null}
            onClick={() => { setPicked(y); setScore((s) => ({ n: s.n + 1, ok: s.ok + (y === ev.year ? 1 : 0) })); }}
            className={`rounded-xl border-2 p-3 text-lg font-bold ${picked === null ? "border-border hover:border-bleu" : y === ev.year ? "border-ok bg-ok-soft" : y === picked ? "border-rouge bg-rouge-soft" : "border-border"}`}
          >
            {y}
          </button>
        ))}
      </div>
      {picked !== null && (
        <div className="anim-pop">
          <p className="text-sm">{ev.detail}</p>
          <button className="btn btn-primary mt-3" onClick={() => { setPicked(null); setSeed(seed + 1); }}>Suivante →</button>
        </div>
      )}
    </div>
  );
}
