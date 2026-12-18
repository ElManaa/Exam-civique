import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { AdSlot } from "@/components/Ads";
import { StartMention } from "@/components/StartMention";
import { seoQuestions } from "@/lib/server-data";
import { MENTION_SLUGS, THEMES, mentionBySlug } from "@/lib/constants";

export const dynamicParams = false;
export const generateStaticParams = () => MENTION_SLUGS.map((m) => ({ mention: m.slug }));

export async function generateMetadata({ params }: { params: Promise<{ mention: string }> }): Promise<Metadata> {
  const m = mentionBySlug((await params).mention);
  if (!m) return {};
  const n = seoQuestions(m.code).length;
  return {
    title: `Examen civique ${m.title} : les ${n} questions officielles et réponses`,
    description: `Liste complète des ${n} questions officielles de l'examen civique mention ${m.title}, avec les réponses expliquées, et entraînement gratuit en QCM et examens blancs.`,
    alternates: { canonical: `/examen-civique/${m.slug}` },
  };
}

export default async function Page({ params }: { params: Promise<{ mention: string }> }) {
  const m = mentionBySlug((await params).mention);
  if (!m) notFound();
  const qs = seoQuestions(m.code);
  const others = MENTION_SLUGS.filter((x) => x.slug !== m.slug);
  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ name: "Guide de l'examen civique", href: "/examen-civique" }, { name: `Mention ${m.title}`, href: `/examen-civique/${m.slug}` }]} />
      <header className="space-y-2 max-w-3xl">
        <h1 className="text-2xl sm:text-3xl font-bold">
          Examen civique {m.title} : les {qs.length} questions officielles
        </h1>
        <p>
          L&apos;examen civique mention <strong>{m.title}</strong> concerne {m.who}. Il comporte 40 questions en 45 minutes (28 questions de connaissance et 12 mises en situation) et se réussit avec 32 bonnes réponses. Voici la liste complète des {qs.length} questions de connaissance publiées par le ministère de l&apos;Intérieur pour cette mention, dans l&apos;ordre officiel, avec la réponse de chacune.
        </p>
        <StartMention code={m.code} label={m.title} />
      </header>
      {THEMES.map((t, i) => {
        const list = qs.filter((q) => q.theme === t.name);
        if (!list.length) return null;
        return (
          <section key={t.slug} className="space-y-2">
            <h2 className="text-xl font-bold">
              {t.name} — {list.length} questions
            </h2>
            <ol className="card divide-y divide-border">
              {list.map((q) => (
                <li key={q.id} className="p-3">
                  <Link href={`/questions/${q.slug}`} className="hover:underline font-medium">
                    {q.text}
                  </Link>
                  <p className="text-xs text-muted mt-0.5">Réponse : {q.answer}</p>
                </li>
              ))}
            </ol>
            {i === 1 && <AdSlot kind="inArticle" />}
          </section>
        );
      })}
      <p className="text-sm">
        Voir aussi :{" "}
        {others.map((o, i) => (
          <span key={o.slug}>
            {i > 0 && " · "}
            <Link className="underline text-bleu" href={`/examen-civique/${o.slug}`}>
              examen civique {o.title}
            </Link>
          </span>
        ))}
      </p>
    </div>
  );
}
