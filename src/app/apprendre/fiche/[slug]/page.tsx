import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import { currentExamType } from "@/lib/exam-type";
import { fiches, sectionLabel, THEME_DIRS } from "@/lib/fiches";
import { MiniQuiz } from "@/components/MiniQuiz";
import { shuffle } from "@/lib/exam";

export const dynamic = "force-dynamic";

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
  const exam = await currentExamType();
  const themeSlug = Object.entries(THEME_DIRS).find(([, d]) => d === f.theme)?.[0];
  const related = getDb().$client.prepare(`SELECT q.id, COALESCE(qe.official_text, q.text) text, q.type FROM questions q LEFT JOIN question_exams qe ON qe.question_id = q.id AND qe.exam_type = ? WHERE q.reference_url = ? AND q.retired = 0 AND q.confidence != 'unverified'`).all(exam, f.url) as { id: string; text: string; type: string }[];
  const quiz = shuffle(related).slice(0, 5).map((r) => r.id);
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
          <MiniQuiz ids={quiz} exam={exam} />
          <details className="card p-4">
            <summary className="cursor-pointer font-medium">{related.length} question(s) liée(s) à cette fiche</summary>
            <ul className="mt-2 text-sm list-disc pl-5">{related.map((r) => <li key={r.id}>{r.text}{r.type !== "official_knowledge" ? " (mise en situation reconstituée)" : ""}</li>)}</ul>
          </details>
        </section>
      )}
    </article>
  );
}
