import type { Metadata } from "next";
import { getDb } from "@/db/client";
import { examLabel } from "@/lib/constants";
import { AdSlot } from "@/components/Ads";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const metadata: Metadata = {
  title: "Retours de candidats à l'examen civique 2026",
  description: "Témoignages publics de candidats à l'examen civique : sujets évoqués, difficultés et niveau de fiabilité de chaque source.",
  alternates: { canonical: "/retours" },
};

const REL: Record<string, [string, string]> = {
  high: ["Fiabilité élevée", "bg-ok-soft text-ok"],
  medium: ["Fiabilité moyenne", "bg-warn-soft text-warn"],
  low: ["Non vérifié", "bg-rouge-soft text-rouge"],
};
const KIND: Record<string, string> = {
  documented: "Expérience documentée",
  community: "Information communautaire non vérifiée",
  reconstructed: "Reconstitution pédagogique",
};

export default function Page() {
  const items = getDb().$client.prepare(`SELECT * FROM testimonies ORDER BY published_at DESC`).all() as Record<string, string>[];
  const topicCount = new Map<string, number>();
  for (const t of items) for (const s of JSON.parse(t.topics) as string[]) topicCount.set(s, (topicCount.get(s) ?? 0) + 1);
  return (
    <div className="space-y-5">
      <Breadcrumbs items={[{ name: "Retours de candidats", href: "/retours" }]} />
      <h1 className="text-2xl font-bold">Retours de candidats à l&apos;examen civique</h1>
      <div className="card p-4 text-sm bg-warn-soft">
        Ces témoignages ne sont <strong>pas des questions officielles</strong>. Ils sont publics, souvent anonymes, parfois publiés par des sites commerciaux. Le nombre de mentions d&apos;un sujet ne dit rien de sa probabilité de tomber à l&apos;examen. Les mises en situation officielles ne sont pas publiées.
      </div>
      <section className="space-y-3">
        {items.map((t) => (
          <article key={t.id} className="card p-4 space-y-1.5">
            <div className="flex flex-wrap gap-1.5">
              <span className={`chip ${REL[t.reliability][1]}`}>{REL[t.reliability][0]}</span>
              <span className="chip bg-surface-2">{KIND[t.kind] ?? t.kind}</span>
              {(JSON.parse(t.exam_types) as string[]).map((e) => (
                <span key={e} className="chip bg-bleu-soft text-bleu">
                  {examLabel(e)}
                </span>
              ))}
            </div>
            <h2 className="font-semibold">
              {t.url ? (
                <a className="underline" href={t.url} target="_blank" rel="noreferrer nofollow">
                  {t.title}
                </a>
              ) : (
                t.title
              )}
            </h2>
            <p className="text-sm">{t.summary}</p>
            <p className="text-xs text-muted">Sujets évoqués : {(JSON.parse(t.topics) as string[]).join(" · ")}</p>
            {(JSON.parse(t.difficulties) as string[]).length > 0 && <p className="text-xs text-muted">Difficultés : {(JSON.parse(t.difficulties) as string[]).join(" · ")}</p>}
            {t.caveats && <p className="text-xs text-warn">Réserves : {t.caveats}</p>}
            <p className="text-xs text-muted">
              Publié : {t.published_at ?? "date non indiquée"} · vérifié le {t.verified_at}
            </p>
          </article>
        ))}
      </section>
      <section className="card p-5">
        <h2 className="font-semibold mb-2">Sujets évoqués (regroupés)</h2>
        <ul className="flex flex-wrap gap-1.5">
          {[...topicCount.entries()]
            .sort((a, b) => b[1] - a[1])
            .map(([s, n]) => (
              <li key={s} className="chip bg-surface-2">
                {s}
                {n > 1 ? ` (${n})` : ""}
              </li>
            ))}
        </ul>
      </section>
      <AdSlot kind="footer" />
      <section className="card p-5 text-sm space-y-2">
        <h2 className="font-semibold">Vous avez passé l&apos;examen ?</h2>
        <p>
          Signalez un sujet ou une difficulté rencontrée (sans donnée personnelle) via{" "}
          <a className="underline text-bleu" href="https://github.com/ElManaa/Exam-civique/issues/new" target="_blank" rel="noreferrer">
            le suivi public du projet
          </a>
          . Chaque signalement est relu avant d&apos;être ajouté ici.
        </p>
      </section>
    </div>
  );
}
