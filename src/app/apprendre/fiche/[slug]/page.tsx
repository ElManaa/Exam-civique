import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import type { Metadata } from "next";
import { fiches, sectionLabel, THEME_DIRS } from "@/lib/fiches";
import { MiniQuiz } from "@/components/MiniQuiz";
import { slugs } from "@/lib/server-data";

export const dynamicParams = false;
export const generateStaticParams = () => fiches().map((f) => ({ slug: f.slug }));

/** Texte officiel reproduit : non indexé (contenu dupliqué) et sans publicité. */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const f = fiches().find((x) => x.slug === decodeURIComponent(slug));
  return { title: f ? `${f.title} — fiche de révision` : "Fiche", robots: { index: false, follow: true } };
}

/** Rendu simple du texte extrait (titres « ## », listes « - »). */
function Body({ text }: { text: string }) {
  const lines = text.split("\n").filter((l) => !/^\(Ouvre une nouvelle fenêtre\)|^Transcription$|^Agrandir$|^Fermer$|^Aller à la page/.test(l));
  return (
    <div className="space-y-2 leading-relaxed">
      {lines.map((l, i) =>
        l.startsWith("## ") ? <h2 key={i} className="text-lg font-semibold pt-3">{l.slice(3)}</h2> : l.startsWith("- ") ? <p key={i} className="pl-4">• {l.slice(2)}</p> : <p key={i}>{l}</p>,
      )}
    </div>
  );
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const f = fiches().find((x) => x.slug === decodeURIComponent(slug));
  if (!f) notFound();
  const themeSlug = Object.entries(THEME_DIRS).find(([, d]) => d === f.theme)?.[0];
  const related = getDb().$client.prepare(`SELECT q.id, q.text, q.type FROM questions q WHERE q.reference_url = ? AND q.retired = 0 AND q.confidence != 'unverified' ORDER BY q.type, q.id`).all(f.url) as { id: string; text: string; type: string }[];
  const quiz = related.slice(0, 5).map((r) => r.id);
  const s = slugs().byId;
  return (
    <article className="space-y-5">
      <Link href={themeSlug ? `/apprendre/${themeSlug}` : "/apprendre"} className="text-sm text-muted underline">← {sectionLabel(f.section)}</Link>
      <div className="card p-5 sm:p-6">
        <h1 className="text-2xl font-bold mb-3">{f.title}</h1>
        <Body text={f.text} />
        <p className="text-xs text-muted mt-5">
          Source : <a className="underline" href={f.url} target="_blank" rel="noreferrer">fiche officielle — formation-civique.interieur.gouv.fr</a> (Licence Ouverte Etalab), texte extrait le 2026-11-07. Les images et vidéos de la fiche d&apos;origine ne sont pas reproduites.
        </p>
      </div>
      {related.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold">Mini-QCM sur cette fiche</h2>
          <MiniQuiz ids={quiz} />
          <details className="card p-4">
            <summary className="cursor-pointer font-medium">{related.length} question(s) liée(s) à cette fiche</summary>
            <ul className="mt-2 text-sm list-disc pl-5">{related.map((r) => <li key={r.id}>{s.get(r.id) ? <Link className="underline" href={`/questions/${s.get(r.id)}`}>{r.text}</Link> : r.text}{r.type !== "official_knowledge" ? " (mise en situation reconstituée)" : ""}</li>)}</ul>
          </details>
        </section>
      )}
    </article>
  );
}
