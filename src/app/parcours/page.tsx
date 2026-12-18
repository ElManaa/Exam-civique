import type { Metadata } from "next";
import Link from "next/link";
import { THEMES, themeBySlug } from "@/lib/constants";
import { ParcoursClient } from "@/components/Parcours";

export const metadata: Metadata = {
  title: "Parcours complet des questions officielles",
  description: "Révisez une par une toutes les questions officielles de l'examen civique de votre mention, avec reprise automatique là où vous vous êtes arrêté.",
  alternates: { canonical: "/parcours" },
};

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const theme = sp.theme && themeBySlug(sp.theme) ? sp.theme : undefined;
  const view = sp.vue === "liste" ? "liste" : "parcours";
  const qs = (o: Record<string, string | undefined>) => "?" + new URLSearchParams(Object.entries({ vue: view, theme, ...o }).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Parcours complet des questions officielles</h1>
      <p className="text-sm text-muted">
        Questions de connaissance publiées par le ministère de l&apos;Intérieur, libellé officiel conservé. Les mises en situation (non publiées officiellement) ne sont pas comptées ici. Pour lire les réponses directement, voir{" "}
        <Link className="underline" href="/questions">
          toutes les questions et réponses
        </Link>
        .
      </p>
      <div className="flex flex-wrap gap-2 text-sm">
        <Link href={qs({ vue: "parcours" })} className={`chip !text-sm !px-3 !py-1 ${view === "parcours" ? "bg-bleu-soft text-bleu" : "bg-surface-2"}`}>
          Une par une
        </Link>
        <Link href={qs({ vue: "liste" })} className={`chip !text-sm !px-3 !py-1 ${view === "liste" ? "bg-bleu-soft text-bleu" : "bg-surface-2"}`}>
          Liste complète
        </Link>
        <span className="mx-1 text-muted">|</span>
        <Link href={qs({ theme: undefined })} className={`chip !text-sm !px-3 !py-1 ${!theme ? "bg-bleu-soft text-bleu" : "bg-surface-2"}`}>
          Tous les thèmes
        </Link>
        {THEMES.map((t) => (
          <Link key={t.slug} href={qs({ theme: t.slug })} className={`chip !text-sm !px-3 !py-1 ${theme === t.slug ? "bg-bleu-soft text-bleu" : "bg-surface-2"}`}>
            {t.short}
          </Link>
        ))}
      </div>
      <ParcoursClient view={view} theme={theme ? themeBySlug(theme)!.name : undefined} />
    </div>
  );
}
