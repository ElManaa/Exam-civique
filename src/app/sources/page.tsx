import type { Metadata } from "next";
import { AdSlot } from "@/components/Ads";
import { getDb } from "@/db/client";
import { examLabel } from "@/lib/constants";


interface SyncReport {
  runAt: string;
  status: string;
  results: { examType: string; status: string; message: string; previousCount: number | null; newCount: number | null; diff?: { added: unknown[]; removed: unknown[]; modified: unknown[] } }[];
  missingContent: unknown[];
  reviewFlags: number;
}

const STATUS: Record<string, string> = {
  success: "✅ Réussie", "partial-offline": "⚠️ Partielle (copie locale utilisée)", partial: "⚠️ Partielle", failed: "❌ Échec", offline: "ℹ️ Hors ligne",
  updated: "mise à jour", unchanged: "inchangée", offline_s: "copie locale", suspicious: "suspecte (non appliquée)",
};

export const metadata: Metadata = { title: 'Sources officielles et mises à jour des questions', description: "Sources officielles des questions de l'examen civique, dates de vérification et historique des mises à jour.", alternates: { canonical: '/sources' } };

export default function Page() {
  const db = getDb().$client;
  const sources = db.prepare(`SELECT * FROM sources ORDER BY exam_type`).all() as Record<string, string | number>[];
  const runs = (db.prepare(`SELECT * FROM sync_runs ORDER BY run_at DESC LIMIT 20`).all() as { id: string; run_at: string; status: string; report: string }[]).map((r) => ({ ...r, report: JSON.parse(r.report) as SyncReport }));
  const lastOk = runs.find((r) => r.report.results.some((x) => x.status === "updated" || x.status === "unchanged"));
  const counts = db.prepare(`SELECT type, confidence, COUNT(*) n FROM questions WHERE retired = 0 GROUP BY type, confidence`).all() as { type: string; confidence: string; n: number }[];
  const review = db.prepare(`SELECT id, text, theme, review_reason FROM questions WHERE retired = 0 AND confidence = 'needs_review' ORDER BY type, theme`).all() as { id: string; text: string; theme: string; review_reason: string }[];
  const retired = db.prepare(`SELECT id, text FROM questions WHERE retired = 1`).all() as { id: string; text: string }[];
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Sources, couverture et mises à jour</h1>
      <section className="card p-5 overflow-x-auto">
        <h2 className="font-semibold mb-2">Listes officielles importées</h2>
        <table className="w-full text-sm min-w-[640px]">
          <thead className="text-left text-muted"><tr><th>Mention</th><th>Questions (lignes)</th><th>Uniques</th><th>Dernière extraction réussie</th><th>Document</th></tr></thead>
          <tbody>
            {sources.map((s) => (
              <tr key={s.exam_type} className="border-t border-border align-top">
                <td className="py-1.5 font-semibold">{examLabel(String(s.exam_type))}</td>
                <td>{s.count}</td>
                <td>{s.unique_count}{JSON.parse(String(s.duplicates)).length ? ` (doublon : ${JSON.parse(String(s.duplicates)).join(", ")})` : ""}</td>
                <td>{String(s.verified_at).slice(0, 10)}</td>
                <td><a className="underline text-bleu" href={String(s.page_url)} target="_blank" rel="noreferrer">page officielle</a></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-xs text-muted mt-2">Dernière synchronisation en ligne réussie (au moins une source) : {lastOk ? new Date(lastOk.run_at).toLocaleString("fr-FR") : "aucune"}. Une source inaccessible n&apos;est jamais déclarée à jour.</p>
      </section>
      <section className="card p-5">
        <h2 className="font-semibold mb-2">Statut des contenus</h2>
        <ul className="text-sm">{counts.map((c) => <li key={c.type + c.confidence}>{c.type === "official_knowledge" ? "Questions officielles" : "Mises en situation reconstituées"} — {c.confidence === "verified" ? "vérifiées" : c.confidence === "needs_review" ? "à confirmer" : "non vérifiées"} : <strong>{c.n}</strong></li>)}</ul>
      </section>
      <section className="card p-5">
        <h2 className="font-semibold mb-2">Historique des synchronisations</h2>
        <ul className="text-sm divide-y divide-border">
          {runs.map((r) => (
            <li key={r.id} className="py-2">
              <p><strong>{new Date(r.run_at).toLocaleString("fr-FR")}</strong> — {STATUS[r.status] ?? r.status}</p>
              <ul className="text-xs text-muted pl-4">
                {r.report.results.map((x) => (
                  <li key={x.examType}>{x.examType} : {x.status === "offline" ? STATUS.offline_s : STATUS[x.status] ?? x.status} — {x.diff ? `+${x.diff.added.length} / −${x.diff.removed.length} / ~${x.diff.modified.length}` : "—"} — {x.message}</li>
                ))}
                <li>Questions sans QCM rédigé : {r.report.missingContent.length} · réponses à revalider : {r.report.reviewFlags}</li>
              </ul>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted mt-2">Commande : <code>npm run sync:official</code> (hebdomadaire via GitHub Actions ou le planificateur de tâches).</p>
      </section>
      <section className="card p-5" id="a-confirmer">
        <h2 className="font-semibold mb-2">Réponses à confirmer ({review.length}) — exclues des examens blancs</h2>
        <ul className="text-sm space-y-1 list-disc pl-5">{review.map((q) => <li key={q.id}>{q.text} <span className="text-xs text-muted">({q.theme}) — {q.review_reason}</span></li>)}</ul>
      </section>
      <section className="card p-5">
        <h2 className="font-semibold mb-2">Questions retirées des listes officielles ({retired.length})</h2>
        {retired.length === 0 ? <p className="text-sm text-muted">Aucune à ce jour.</p> : <ul className="text-sm list-disc pl-5">{retired.map((q) => <li key={q.id}>{q.text}</li>)}</ul>}
      </section>
      <AdSlot kind="footer" />
    </div>
  );
}
