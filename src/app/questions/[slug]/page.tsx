import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getQData, relatedQuestions, slugs } from "@/lib/server-data";
import { NOTION_LABELS } from "@/lib/notion-labels";
import { mentionByCode, themeByName, type ExamType } from "@/lib/constants";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { AdSlot } from "@/components/Ads";
import { TryQuestion } from "@/components/TryQuestion";
import { abs } from "@/lib/site";

export const dynamicParams = false;
export const generateStaticParams = () => [...slugs().bySlug.keys()].map((slug) => ({ slug }));

const load = (slug: string) => {
  const id = slugs().bySlug.get(slug);
  return id ? getQData(id) : null;
};

const clip = (s: string, n: number) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(" ", n - 1)) + "…");

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const q = load(slug);
  if (!q) return {};
  const answer = q.choices.find((c) => c.id === q.correctChoiceId)!.text;
  const base = q.text.trim().endsWith("?") ? `${q.text.trim()} Réponse` : `${q.text.trim().replace(/\s*[:.…]+\s*$/, "")} : réponse`;
  const title = clip(base, 66);
  const description = clip(`Réponse : ${answer}. ${q.explanation} Question officielle de l'examen civique, avec astuce pour la retenir.`, 158);
  return { title, description, alternates: { canonical: `/questions/${slug}` }, openGraph: { title, description, url: `/questions/${slug}`, type: "article" } };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const q = load(slug);
  if (!q) notFound();
  const answer = q.choices.find((c) => c.id === q.correctChoiceId)!.text;
  const theme = themeByName(q.theme);
  const exams = Object.keys(q.exams) as ExamType[];
  const related = relatedQuestions(q);
  const ld = {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: q.text,
    description: `${answer}. ${q.explanation}`,
    inLanguage: "fr-FR",
    learningResourceType: "Question de révision",
    about: q.theme,
    url: abs(`/questions/${slug}`),
    isBasedOn: q.sourceUrl,
  };
  return (
    <article className="space-y-6 max-w-3xl">
      <Breadcrumbs items={[{ name: "Questions et réponses", href: "/questions" }, ...(theme ? [{ name: theme.short, href: `/questions#${theme.slug}` }] : []), { name: clip(q.text, 48), href: `/questions/${slug}` }]} />
      <header className="space-y-2">
        <p className="text-sm text-muted">
          Question officielle de l&apos;examen civique · {q.theme} · {NOTION_LABELS[q.notion] ?? q.notion}
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold leading-snug">{q.text}</h1>
        <p className="text-sm">
          Figure dans la liste officielle :{" "}
          {exams.map((e, i) => (
            <span key={e}>
              {i > 0 && ", "}
              <Link className="underline text-bleu" href={`/examen-civique/${mentionByCode(e)!.slug}`}>
                {mentionByCode(e)!.title}
              </Link>
              {` (n° ${q.exams[e]!.position})`}
            </span>
          ))}
          .
        </p>
      </header>

      <section className="card p-5 sm:p-6 space-y-3 border-ok" aria-labelledby="reponse">
        <h2 id="reponse" className="text-lg font-bold text-ok">
          ✅ Réponse : {answer}
        </h2>
        <p>
          <strong>Pourquoi ?</strong> {q.explanation}
        </p>
        <p className="rounded-lg bg-surface-2 p-3">
          <strong>💡 Astuce pour retenir :</strong> {q.memoryTip}
        </p>
        {q.commonMistake && (
          <p>
            <strong>⚠️ Piège à éviter :</strong> {q.commonMistake}
          </p>
        )}
        {q.confidence === "needs_review" && <p className="text-sm text-warn">Réponse à confirmer : {q.reviewReason}</p>}
        <p className="text-sm">
          <strong>Pour aller plus loin :</strong>{" "}
          <a className="underline text-bleu" href={q.referenceUrl} target="_blank" rel="noreferrer">
            {q.referenceTitle}
          </a>
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold">Les 4 propositions du QCM</h2>
        <ul className="grid gap-2">
          {q.choices.map((c) => (
            <li key={c.id} className={`rounded-xl border px-4 py-2.5 ${c.id === q.correctChoiceId ? "border-ok bg-ok-soft font-semibold" : "border-border"}`}>
              {c.id === q.correctChoiceId ? "✔ " : "✘ "}
              {c.text}
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted">Les listes officielles publient les questions mais pas les propositions : celles-ci sont rédigées pour l&apos;entraînement, à partir de sources officielles.</p>
      </section>

      <TryQuestion id={q.id} />

      <AdSlot kind="inArticle" />

      {related.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-bold">Questions proches à réviser</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {related.map((r) => (
              <li key={r.id}>
                <Link href={`/questions/${r.slug}`} className="card p-3 block hover:border-bleu text-sm">
                  {r.text}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card p-5 flex flex-wrap items-center gap-3">
        <p className="flex-1 min-w-52">Testez-vous sur toutes les questions de ce thème, ou passez un examen blanc de 40 questions.</p>
        {theme && (
          <Link className="btn btn-primary" href={`/entrainement?mode=libre&theme=${theme.slug}`}>
            S&apos;entraîner : {theme.short}
          </Link>
        )}
        <Link className="btn btn-ghost" href="/examen">
          Examen blanc
        </Link>
      </section>

      <p className="text-xs text-muted">
        Source de la question :{" "}
        <a className="underline" href={q.sourceUrl} target="_blank" rel="noreferrer">
          {q.sourceTitle}
        </a>
        , vérifiée le {q.sourceVerifiedAt.slice(0, 10)}. Site indépendant, non affilié au ministère de l&apos;Intérieur.
      </p>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </article>
  );
}
