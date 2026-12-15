import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { currentExamType } from "@/lib/exam-type";
import { ExamSelector } from "@/components/ExamSelector";
import { ThemeToggle } from "@/components/ThemeToggle";
import { NavLinks } from "@/components/NavLinks";

export const metadata: Metadata = {
  title: "Civique Prépa — préparation à l'examen civique",
  description: "Outil personnel de préparation à l'examen civique français (carte de résident, carte pluriannuelle, naturalisation). Non affilié à l'État.",
  manifest: "/manifest.webmanifest",
};
export const viewport: Viewport = { themeColor: "#1d3f8f", width: "device-width", initialScale: 1 };

const themeScript = `try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const exam = await currentExamType();
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen">
        <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:p-2">Aller au contenu</a>
        <div className="tricolore" aria-hidden />
        <header className="border-b border-border bg-surface/90 backdrop-blur sticky top-0 z-20">
          <div className="mx-auto max-w-5xl px-4 py-3 flex flex-wrap items-center gap-3">
            <Link href="/" className="font-bold text-lg tracking-tight">
              <span className="text-bleu">Civique</span> <span className="text-rouge">Prépa</span>
            </Link>
            <div className="ml-auto flex items-center gap-2">
              <ExamSelector current={exam} />
              <ThemeToggle />
            </div>
            <NavLinks />
          </div>
        </header>
        <main id="contenu" className="mx-auto max-w-5xl px-4 py-6">{children}</main>
        <footer className="mx-auto max-w-5xl px-4 pb-10 pt-4 text-xs text-muted space-y-1">
          <p>
            Outil personnel de révision, <strong>non affilié à l&apos;État ni au ministère de l&apos;Intérieur</strong>. Les listes de questions proviennent des publications officielles (Licence Ouverte) ; les propositions de réponses, explications et mises en situation sont rédigées pour l&apos;entraînement.{" "}
            <Link className="underline" href="/sources">Sources et mises à jour</Link>.
          </p>
        </footer>
      </body>
    </html>
  );
}
