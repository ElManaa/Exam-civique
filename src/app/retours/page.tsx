import { getDb } from "@/db/client";
import { examLabel } from "@/lib/constants";
import { ContributionForm, ModerationButtons } from "@/components/Contributions";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

const REL: Record<string, [string, string]> = {
  high: ["Fiabilité élevée", "bg-ok-soft text-ok"],
  medium: ["Fiabilité moyenne", "bg-warn-soft text-warn"],
  low: ["Non vérifié", "bg-rouge-soft text-rouge"],
};
const KIND: Record<string, string> = {
  documented: "Expérience documentée",
  community: "Information communautaire non vérifiée",
  reconstructed: "Reconstitution pédagogique",
  contribution: "Contribution d'utilisateur (modérée)",
};

export default async function Page() {
  const db = getDb();
  const items = db.$client.prepare(`SELECT * FROM testimonies ORDER BY published_at DESC`).all() as Record<string, string>[];
  const contribs = db.$client.prepare(`SELECT * FROM contributions ORDER BY created_at DESC`).all() as Record<string, string | number>[];
  const host = (await headers()).get("host") ?? "";
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
  const approved = contribs.filter((c) => c.status === "approved");
  const pending = contribs.filter((c) => c.status === "pending");
  // Regroupement des sujets similaires (sans en déduire une probabilité de tomber à l'examen)
  const topicCount = new Map<string, number>();
  for (const t of items) for (const s of JSON.parse(t.topics) as string[]) topicCount.set(s, (topicCount.get(s) ?? 0) + 1);
  for (const c of approved) topicCount.set(String(c.topic), (topicCount.get(String(c.topic)) ?? 0) + 1);
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Retours de candidats</h1>
      <div className="card p-4 text-sm bg-warn-soft">
        Ces témoignages ne sont <strong>pas des questions officielles</strong>. Ils sont publics, souvent anonymes, parfois publiés par des sites commerciaux. Le nombre de mentions d&apos;un sujet ne dit rien de sa probabilité de tomber à l&apos;examen. Les mises en situation officielles ne sont pas publiées.
      </div>
      <section className="space-y-3">
        {items.map((t) => (
          <article key={t.id} className="card p-4 space-y-1.5">
            <div className="flex flex-wrap gap-1.5">
              <span className={`chip ${REL[t.reliability][1]}`}>{REL[t.reliability][0]}</span>
              <span className="chip bg-surface-2">{KIND[t.kind]}</span>
              {(JSON.parse(t.exam_types) as string[]).map((e) => <span key={e} className="chip bg-bleu-soft text-bleu">{examLabel(e)}</span>)}
            </div>
            <h2 className="font-semibold">{t.url ? <a className="underline" href={t.url} target="_blank" rel="noreferrer">{t.title}</a> : t.title}</h2>
            <p className="text-sm">{t.summary}</p>
            <p className="text-xs text-muted">Sujets évoqués : {(JSON.parse(t.topics) as string[]).join(" · ")}</p>
            {(JSON.parse(t.difficulties) as string[]).length > 0 && <p className="text-xs text-muted">Difficultés : {(JSON.parse(t.difficulties) as string[]).join(" · ")}</p>}
            {t.caveats && <p className="text-xs text-warn">Réserves : {t.caveats}</p>}
            <p className="text-xs text-muted">Publié : {t.published_at ?? "date non indiquée"} · vérifié le {t.verified_at}</p>
          </article>
        ))}
      </section>
      <section className="card p-5">
        <h2 className="font-semibold mb-2">Sujets évoqués (regroupés)</h2>
        <ul className="flex flex-wrap gap-1.5">{[...topicCount.entries()].sort((a, b) => b[1] - a[1]).map(([s, n]) => <li key={s} className="chip bg-surface-2">{s}{n > 1 ? ` (${n})` : ""}</li>)}</ul>
      </section>
      {approved.length > 0 && (
        <section className="card p-5">
          <h2 className="font-semibold mb-2">Contributions publiées</h2>
          <ul className="text-sm space-y-2">{approved.map((c) => <li key={c.id}><span className="chip bg-surface-2 mr-2">{examLabel(String(c.exam_type))}{c.exam_month ? ` · ${c.exam_month}` : ""}</span>{c.topic}{c.details ? ` — ${c.details}` : ""}</li>)}</ul>
        </section>
      )}
      <section className="card p-5 space-y-3">
        <h2 className="font-semibold">Signaler un sujet rencontré</h2>
        <p className="text-sm text-muted">Aucune donnée personnelle n&apos;est demandée (pas de nom, de courriel ni de numéro de dossier). Votre contribution est enregistrée localement et n&apos;apparaît qu&apos;après modération.</p>
        <ContributionForm />
      </section>
      {local && pending.length > 0 && (
        <section className="card p-5">
          <h2 className="font-semibold mb-2">Modération ({pending.length} en attente)</h2>
          <ul className="space-y-2 text-sm">{pending.map((c) => <li key={c.id} className="flex flex-wrap items-center gap-2"><span className="flex-1">[{c.exam_type}] {c.topic} {c.details ? `— ${c.details}` : ""}</span><ModerationButtons id={Number(c.id)} /></li>)}</ul>
        </section>
      )}
    </div>
  );
}
