"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { ExamType } from "@/lib/constants";
import { examLabel } from "@/lib/constants";
import type { PoolItem } from "@/lib/types";
import { loadPool } from "@/lib/client-data";
import { exportJson, importJson, resetAll, useStore } from "@/lib/local-store";
import { dashboard } from "@/lib/practice";
import { NOTION_LABELS } from "@/lib/notion-labels";
import { Bar, Readiness, Stat } from "./Stats";
import { ExamPicker } from "./ExamChoice";

const pct = (x: number | null) => (x === null ? "—" : `${Math.round(x * 100)} %`);

function usePool(exam: ExamType | null) {
  const [pool, setPool] = useState<PoolItem[] | null>(null);
  useEffect(() => {
    if (exam) void loadPool(exam).then(setPool);
  }, [exam]);
  return pool;
}

/** Espace personnel de la page d'accueil (calculé dans le navigateur). */
export function HomeDashboard() {
  const store = useStore();
  const pool = usePool(store.exam);
  if (!store.exam)
    return (
      <section className="card p-5 sm:p-6 space-y-3" aria-labelledby="choisir">
        <h2 id="choisir" className="text-xl font-bold">
          Commencez maintenant : quel examen préparez-vous ?
        </h2>
        <p className="text-sm text-muted">Gratuit, sans inscription. Votre progression est enregistrée uniquement dans votre navigateur.</p>
        <ExamPicker />
      </section>
    );
  if (!pool) return <section className="card p-6 text-muted">Chargement de votre espace…</section>;
  const d = dashboard(pool, store, store.exam);
  return (
    <section className="space-y-4" aria-labelledby="espace">
      <div className="card p-5 sm:p-6">
        <p className="text-sm text-muted">Mon entraînement</p>
        <h2 id="espace" className="text-2xl font-bold">
          {examLabel(store.exam)}
        </h2>
        <p className="mt-2 text-muted">
          <strong className="text-text">
            {d.officialStudied} / {d.officialTotal}
          </strong>{" "}
          questions officielles de connaissance étudiées ({pct(d.coverage)}).
        </p>
        <div className="mt-3 h-3 rounded-full bg-surface-2 overflow-hidden" aria-hidden>
          <div className="h-full bg-bleu" style={{ width: `${d.coverage * 100}%` }} />
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/entrainement?mode=libre" className="btn btn-primary" data-testid="start-practice">
            ▶ {d.answers ? "Continuer l'entraînement" : "Commencer l'entraînement"}
          </Link>
          <Link href="/examen" className="btn btn-danger">
            ⏱ Examen blanc
          </Link>
          {d.due > 0 && (
            <Link href="/entrainement?mode=revision" className="btn btn-ghost">
              🧠 {d.due} révision(s) prévue(s)
            </Link>
          )}
          {d.errors > 0 && (
            <Link href="/entrainement?mode=erreurs" className="btn btn-ghost">
              🔁 Réviser mes erreurs ({d.errors})
            </Link>
          )}
        </div>
      </div>
      {d.answers > 0 && (
        <>
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
            <Stat label="Taux de réussite" value={pct(d.successRate)} sub={`${d.answers} réponses`} />
            <Stat label="Maîtrisées" value={String(d.mastery.mastered)} sub="questions officielles" tone="ok" />
            <Stat label="Fragiles" value={String(d.mastery.fragile)} sub="à consolider" tone="warn" />
            <Stat label="Non étudiées" value={String(d.mastery.unknown)} sub="jamais vues" />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="card p-5">
              <h3 className="font-semibold mb-3">Préparation à l&apos;examen</h3>
              <Readiness r={d.readiness} />
            </div>
            <div className="card p-5">
              <h3 className="font-semibold mb-3">Stratégie du jour</h3>
              <ul className="space-y-2 text-sm list-disc pl-5">
                {d.strategy.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
              <Link href="/statistiques" className="text-sm underline text-bleu mt-3 inline-block">
                Voir toutes mes statistiques →
              </Link>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

/** Page Statistiques complète. */
export function StatsPage() {
  const store = useStore();
  const pool = usePool(store.exam);
  if (!store.exam || !pool) return <p className="text-muted">Chargement…</p>;
  const d = dashboard(pool, store, store.exam);
  const ans = store.answers.filter((a) => a.e === store.exam);
  const notionMap = new Map<string, { n: number; ok: number }>();
  for (const a of ans) {
    const v = notionMap.get(a.n) ?? { n: 0, ok: 0 };
    v.n++;
    v.ok += a.ok;
    notionMap.set(a.n, v);
  }
  const notions = [...notionMap.entries()].sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n);
  const weekMap = new Map<string, { n: number; ok: number }>();
  for (const a of ans) {
    const d0 = new Date(a.t);
    const monday = new Date(d0.getTime() - ((d0.getDay() + 6) % 7) * 86400000).toISOString().slice(0, 10);
    const v = weekMap.get(monday) ?? { n: 0, ok: 0 };
    v.n++;
    v.ok += a.ok;
    weekMap.set(monday, v);
  }
  const weeks = [...weekMap.entries()].sort((a, b) => b[0].localeCompare(a[0])).slice(0, 12);
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Mes statistiques — {examLabel(store.exam)}</h1>
      <p className="text-sm text-muted">Calculées dans votre navigateur. Elles sont propres à chaque mention ; la maîtrise d&apos;une question commune à plusieurs mentions est partagée.</p>
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
        <Stat label="Réussite globale" value={pct(d.successRate)} sub={`${d.answers} réponses`} />
        <Stat label="1re tentative" value={pct(d.firstAttemptRate)} sub="1re réponse à une question" />
        <Stat label="Questions jamais vues" value={pct(d.unseenRate)} sub="réussite à la découverte" />
        <Stat label="Temps moyen" value={d.avgResponseMs ? `${Math.round(d.avgResponseMs / 1000)} s` : "—"} sub="par réponse" />
        <Stat label="5 derniers examens" value={d.avgLast5 === null ? "—" : `${d.avgLast5.toFixed(1)} / 40`} sub="score moyen" />
        <Stat label="Questions fragiles" value={String(d.mastery.fragile)} sub="à réviser" tone="warn" />
        <Stat label="Mises en situation" value={pct(d.scenarioRate)} sub="50 dernières" />
        <Stat label="Révisions dues" value={String(d.due)} sub="répétition espacée" />
      </div>
      <section className="card p-5">
        <h2 className="font-semibold mb-3">Indicateur de préparation</h2>
        <Readiness r={d.readiness} />
      </section>
      <section className="card p-5">
        <h2 className="font-semibold mb-3">Réussite par thème</h2>
        {d.byTheme.map((t) => (
          <div key={t.slug} className="mb-2">
            <div className="flex justify-between text-sm">
              <Link className="hover:underline" href={`/entrainement?mode=libre&theme=${t.slug}`}>
                {t.theme}
              </Link>
              <span className="text-muted">
                {pct(t.rate)} · {t.answered} rép.
              </span>
            </div>
            <Bar value={t.rate ?? 0} />
          </div>
        ))}
      </section>
      <section className="card p-5">
        <h2 className="font-semibold mb-3">Par notion de l&apos;arrêté (de la plus faible à la plus forte)</h2>
        {notions.length === 0 ? (
          <p className="text-sm text-muted">Pas encore de réponses.</p>
        ) : (
          notions.map(([n, v]) => (
            <div key={n} className="mb-2">
              <div className="flex justify-between text-sm">
                <span>{NOTION_LABELS[n] ?? n}</span>
                <span className="text-muted">
                  {Math.round((v.ok / v.n) * 100)} % · {v.n} rép.
                </span>
              </div>
              <Bar value={v.ok / v.n} />
            </div>
          ))
        )}
      </section>
      <section className="card p-5">
        <h2 className="font-semibold mb-3">Progression par semaine</h2>
        {weeks.length === 0 ? (
          <p className="text-sm text-muted">Pas encore de données.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th>Semaine du</th>
                <th>Réponses</th>
                <th>Réussite</th>
              </tr>
            </thead>
            <tbody>
              {weeks.map(([w, v]) => (
                <tr key={w} className="border-t border-border">
                  <td className="py-1">{w}</td>
                  <td>{v.n}</td>
                  <td>{Math.round((v.ok / v.n) * 100)} %</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <DataControls />
    </div>
  );
}

/** Export / import / effacement de la progression locale. */
export function DataControls() {
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <section className="card p-5 space-y-3">
      <h2 className="font-semibold">Mes données</h2>
      <p className="text-sm text-muted">Votre progression est stockée uniquement dans ce navigateur. Exportez-la pour la retrouver sur un autre appareil.</p>
      <div className="flex flex-wrap gap-2">
        <button
          className="btn btn-ghost"
          onClick={() => {
            const blob = new Blob([exportJson()], { type: "application/json" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = "ma-progression-examen-civique.json";
            a.click();
          }}
        >
          Exporter ma progression
        </button>
        <label className="btn btn-ghost cursor-pointer">
          Importer
          <input
            type="file"
            accept="application/json"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                importJson(await f.text());
                setMsg("Progression importée.");
              } catch {
                setMsg("Fichier invalide.");
              }
            }}
          />
        </label>
        <button
          className="btn btn-ghost text-rouge"
          data-testid="reset-progress"
          onClick={() => {
            if (window.confirm("Effacer définitivement toute votre progression dans ce navigateur ?")) {
              resetAll();
              setMsg("Progression effacée.");
            }
          }}
        >
          Effacer ma progression
        </button>
      </div>
      {msg && (
        <p className="text-sm" role="status">
          {msg}
        </p>
      )}
    </section>
  );
}
