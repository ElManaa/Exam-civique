import Link from "next/link";
import { notFound } from "next/navigation";
import { themeBySlug } from "@/lib/constants";
import { fiches, sectionLabel, THEME_DIRS } from "@/lib/fiches";

export default async function Page({ params }: { params: Promise<{ theme: string }> }) {
  const { theme } = await params;
  const t = themeBySlug(theme);
  if (!t) notFound();
  const list = fiches().filter((f) => f.theme === THEME_DIRS[theme]);
  const sections = [...new Set(list.map((f) => f.section))];
  return (
    <div className="space-y-5">
      <Link href="/apprendre" className="text-sm text-muted underline">← Apprendre</Link>
      <h1 className="text-2xl font-bold">{t.name}</h1>
      <div className="flex gap-2 flex-wrap">
        <Link className="btn btn-primary" href={`/entrainement?mode=libre&theme=${theme}`}>S&apos;entraîner sur ce thème</Link>
        <Link className="btn btn-ghost" href={`/parcours?vue=liste&theme=${theme}`}>Questions officielles du thème</Link>
      </div>
      {sections.map((s) => (
        <section key={s} className="card p-5">
          <h2 className="font-semibold mb-2">{sectionLabel(s)}</h2>
          <ul className="grid gap-1 sm:grid-cols-2">
            {list.filter((f) => f.section === s).map((f) => (
              <li key={f.slug}><Link className="text-bleu hover:underline" href={`/apprendre/fiche/${f.slug}`}>{f.title}</Link></li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
