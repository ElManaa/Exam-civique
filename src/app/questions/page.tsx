import type { Metadata } from "next";
import Link from "next/link";
import { seoQuestions, contentStats } from "@/lib/server-data";
import { THEMES, MENTION_SLUGS } from "@/lib/constants";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { AdSlot } from "@/components/Ads";

export const metadata: Metadata = {
  title: "Questions de l'examen civique 2026 et leurs réponses (liste complète)",
  description: "Toutes les questions officielles de l'examen civique (carte de résident, carte pluriannuelle, naturalisation) avec leur réponse expliquée, classées par thème.",
  alternates: { canonical: "/questions" },
};

export default function Page() {
  const qs = seoQuestions();
  const s = contentStats();
  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ name: "Questions et réponses", href: "/questions" }]} />
      <header className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold">Questions de l&apos;examen civique et leurs réponses</h1>
        <p className="text-muted">
          Les {s.unique} questions de connaissance publiées par le ministère de l&apos;Intérieur, toutes mentions confondues, avec la bonne réponse, l&apos;explication et une astuce mémoire. Cliquez sur une question pour voir sa correction.
        </p>
        <p className="text-sm">
          Par mention :{" "}
          {MENTION_SLUGS.map((m, i) => (
            <span key={m.slug}>
              {i > 0 && " · "}
              <Link className="underline text-bleu" href={`/examen-civique/${m.slug}`}>
                {m.title} ({s.perExam[m.code]} questions)
              </Link>
            </span>
          ))}
        </p>
      </header>
      <nav aria-label="Thèmes" className="flex flex-wrap gap-2">
        {THEMES.map((t) => (
          <a key={t.slug} href={`#${t.slug}`} className="chip bg-surface-2 !text-sm !px-3 !py-1">
            {t.short}
          </a>
        ))}
      </nav>
      {THEMES.map((t, i) => {
        const list = qs.filter((q) => q.theme === t.name);
        return (
          <section key={t.slug} id={t.slug} className="space-y-2 scroll-mt-32">
            <h2 className="text-xl font-bold">
              {t.name} ({list.length} questions)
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
    </div>
  );
}
