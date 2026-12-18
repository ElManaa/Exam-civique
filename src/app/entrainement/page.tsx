import type { Metadata } from "next";
import Link from "next/link";
import { THEMES, themeBySlug } from "@/lib/constants";
import { TrainingRunner, TrainingCounts } from "@/components/Training";

export const metadata: Metadata = {
  title: "QCM examen civique gratuit : entraînement avec correction",
  description: "Entraînez-vous à l'examen civique avec les questions officielles en QCM : correction immédiate, explication, astuce mémoire, révision des erreurs et séries rapides de 5 à 40 questions.",
  alternates: { canonical: "/entrainement" },
};

const MODES: Record<string, { title: string; desc: string; empty: string }> = {
  libre: { title: "Entraînement libre", desc: "Questions variées, correction immédiate. Priorité aux questions à revoir et jamais vues.", empty: "Aucune question disponible." },
  revision: { title: "Révision intelligente", desc: "Uniquement les questions dont la date de révision est arrivée (répétition espacée).", empty: "Rien à réviser pour le moment 🎉 Revenez plus tard ou passez à l'entraînement libre." },
  erreurs: { title: "Réviser mes erreurs", desc: "Les questions dont votre dernière réponse était fausse.", empty: "Aucune erreur à revoir. Bravo !" },
  difficiles: { title: "Questions difficiles", desc: "Questions ratées plusieurs fois ou marquées difficiles.", empty: "Aucune question difficile pour l'instant." },
  situations: { title: "Mises en situation", desc: "Exercices reconstitués à partir du référentiel officiel (non officiels).", empty: "Aucune mise en situation disponible." },
  rapide: { title: "Révision rapide", desc: "Une série courte avec corrections instantanées.", empty: "Aucune question disponible." },
};

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const mode = sp.mode && MODES[sp.mode] ? sp.mode : undefined;
  const theme = sp.theme && themeBySlug(sp.theme) ? sp.theme : undefined;
  if (mode) {
    const n = mode === "rapide" ? ([5, 10, 20, 40].find((x) => String(x) === sp.n) ?? 10) : undefined;
    return (
      <div className="space-y-4">
        <div>
          <Link href="/entrainement" className="text-sm text-muted underline">
            ← Modes d&apos;entraînement
          </Link>
          <h1 className="text-2xl font-bold mt-1">
            {MODES[mode].title}
            {theme ? ` — ${themeBySlug(theme)!.short}` : ""}
          </h1>
          <p className="text-muted text-sm">{MODES[mode].desc}</p>
        </div>
        <TrainingRunner mode={mode} theme={theme ? themeBySlug(theme)!.name : undefined} limit={n} askConfidence={sp.confiance === "1"} emptyMessage={MODES[mode].empty} />
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">QCM d&apos;entraînement à l&apos;examen civique</h1>
      <p className="text-muted">Choisissez un mode. Chaque réponse est corrigée immédiatement, avec l&apos;explication et une astuce pour la retenir.</p>
      <TrainingCounts />
      <section className="card p-5">
        <h2 className="font-semibold mb-3">⚡ Révision rapide</h2>
        <div className="flex flex-wrap gap-2">
          {[5, 10, 20, 40].map((n) => (
            <Link key={n} className="btn btn-ghost" href={`/entrainement?mode=rapide&n=${n}`}>
              {n} questions
            </Link>
          ))}
        </div>
      </section>
      <section className="card p-5">
        <h2 className="font-semibold mb-3">Par thème</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {THEMES.map((t) => (
            <Link key={t.slug} href={`/entrainement?mode=libre&theme=${t.slug}`} className="rounded-xl border border-border px-4 py-3 hover:border-bleu">
              {t.name}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
