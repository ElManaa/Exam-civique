import Link from "next/link";
import { getDb } from "@/db/client";
import { currentExamType } from "@/lib/exam-type";
import { browseList } from "@/lib/repo";
import { THEMES, examLabel, themeBySlug } from "@/lib/constants";
import { NOTION_LABELS } from "@/lib/notion-labels";
import { BrowseRunner } from "@/components/BrowseRunner";

export const dynamic = "force-dynamic";

const MASTERY: Record<string, [string, string]> = {
  mastered: ["Maîtrisée", "bg-ok-soft text-ok"],
  fragile: ["Fragile", "bg-warn-soft text-warn"],
  unknown: ["Non vue", "bg-surface-2 text-muted"],
};

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const exam = await currentExamType();
  const theme = sp.theme && themeBySlug(sp.theme) ? sp.theme : undefined;
  const view = sp.vue === "liste" ? "liste" : "parcours";
  const list = view === "liste" ? browseList(getDb(), exam, { theme: theme ? themeBySlug(theme)!.name : undefined, status: sp.statut, q: sp.q }) : [];
  const qs = (o: Record<string, string | undefined>) => "?" + new URLSearchParams(Object.entries({ vue: view, theme, ...o }).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Toutes les questions officielles — {examLabel(exam)}</h1>
      <p className="text-sm text-muted">
        Questions de connaissance publiées par le ministère de l&apos;Intérieur, libellé officiel conservé. Les mises en situation (non publiées officiellement) ne sont pas comptées ici.
      </p>
      <div className="flex flex-wrap gap-2 text-sm">
        <Link href={qs({ vue: "parcours" })} className={`chip !text-sm !px-3 !py-1 ${view === "parcours" ? "bg-bleu-soft text-bleu" : "bg-surface-2"}`}>Parcours une par une</Link>
        <Link href={qs({ vue: "liste" })} className={`chip !text-sm !px-3 !py-1 ${view === "liste" ? "bg-bleu-soft text-bleu" : "bg-surface-2"}`}>Liste complète</Link>
        <span className="mx-1 text-muted">|</span>
        <Link href={qs({ theme: undefined })} className={`chip !text-sm !px-3 !py-1 ${!theme ? "bg-bleu-soft text-bleu" : "bg-surface-2"}`}>Tous les thèmes</Link>
        {THEMES.map((t) => (
          <Link key={t.slug} href={qs({ theme: t.slug })} className={`chip !text-sm !px-3 !py-1 ${theme === t.slug ? "bg-bleu-soft text-bleu" : "bg-surface-2"}`}>{t.short}</Link>
        ))}
      </div>
      {view === "parcours" ? (
        <BrowseRunner key={`${exam}-${theme}`} exam={exam} theme={theme} />
      ) : (
        <>
          <form className="flex flex-wrap gap-2" action="/parcours">
            <input type="hidden" name="vue" value="liste" />
            {theme && <input type="hidden" name="theme" value={theme} />}
            <input name="q" defaultValue={sp.q} placeholder="Rechercher dans les libellés…" className="flex-1 min-w-48 rounded-lg border border-border bg-surface px-3 py-2" />
            <select name="statut" defaultValue={sp.statut ?? ""} className="rounded-lg border border-border bg-surface px-2 py-2">
              <option value="">Tous statuts</option>
              <option value="unknown">Non vues</option>
              <option value="fragile">Fragiles</option>
              <option value="mastered">Maîtrisées</option>
            </select>
            <button className="btn btn-primary">Filtrer</button>
          </form>
          <p className="text-sm text-muted">{list.length} question(s)</p>
          <ol className="card divide-y divide-border">
            {list.map((q) => (
              <li key={q.id} className="p-3 flex gap-3 items-start">
                <span className="text-xs text-muted w-10 shrink-0 pt-0.5">n° {q.position}</span>
                <div className="flex-1">
                  <p>{q.text}</p>
                  <p className="text-xs text-muted mt-1">
                    {q.theme} · {NOTION_LABELS[q.notion] ?? q.notion}
                    {q.nexams > 1 ? " · commune à plusieurs mentions" : ""}
                    {q.confidence === "needs_review" ? " · réponse à confirmer" : ""}
                  </p>
                </div>
                <span className={`chip ${MASTERY[q.mastery][1]}`}>{MASTERY[q.mastery][0]}</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
