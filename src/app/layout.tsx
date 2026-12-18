import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Script from "next/script";
import "./globals.css";
import { ExamSelector } from "@/components/ExamChoice";
import { ThemeToggle } from "@/components/ThemeToggle";
import { NavLinks } from "@/components/NavLinks";
import { ConsentButton } from "@/components/Ads";
import { ADSENSE_CLIENT, GOOGLE_SITE_VERIFICATION, SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `Examen civique 2026 : questions, réponses et QCM gratuits | ${SITE_NAME}`, template: `%s | ${SITE_NAME}` },
  description:
    "Préparez gratuitement l'examen civique (carte de résident, carte de séjour pluriannuelle, naturalisation) : toutes les questions officielles avec réponses expliquées, examens blancs de 40 questions et révision intelligente.",
  applicationName: SITE_NAME,
  manifest: "/manifest.webmanifest",
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "fr_FR", siteName: SITE_NAME, url: SITE_URL, title: `Examen civique 2026 : entraînement gratuit`, description: SITE_TAGLINE },
  twitter: { card: "summary_large_image", title: "Examen civique 2026 : entraînement gratuit", description: SITE_TAGLINE },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large" } },
  verification: GOOGLE_SITE_VERIFICATION ? { google: GOOGLE_SITE_VERIFICATION } : undefined,
  formatDetection: { telephone: false },
  other: ADSENSE_CLIENT ? { "google-adsense-account": ADSENSE_CLIENT } : {},
};
export const viewport: Viewport = { themeColor: "#1d3f8f", width: "device-width", initialScale: 1 };

const themeScript = `try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

const siteJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL, name: SITE_NAME, inLanguage: "fr-FR", description: SITE_TAGLINE },
    { "@type": "Organization", "@id": `${SITE_URL}/#org`, name: SITE_NAME, url: SITE_URL, logo: `${SITE_URL}/icon.svg` },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd) }} />
      </head>
      <body className="min-h-screen">
        {ADSENSE_CLIENT && <Script id="adsense" async strategy="afterInteractive" crossOrigin="anonymous" src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`} />}
        <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:p-2">
          Aller au contenu
        </a>
        <div className="tricolore" aria-hidden />
        <header className="border-b border-border bg-surface/90 backdrop-blur sticky top-0 z-20">
          <div className="mx-auto max-w-5xl px-4 py-3 flex flex-wrap items-center gap-3">
            <Link href="/" className="font-bold text-lg tracking-tight">
              <span className="text-bleu">Prépa</span> <span className="text-rouge">Examen Civique</span>
            </Link>
            <div className="ml-auto flex items-center gap-2">
              <ExamSelector />
              <ThemeToggle />
            </div>
            <NavLinks />
          </div>
        </header>
        <main id="contenu" className="mx-auto max-w-5xl px-4 py-6">
          {children}
        </main>
        <footer className="border-t border-border mt-10">
          <div className="mx-auto max-w-5xl px-4 py-6 text-xs text-muted space-y-3">
            <nav aria-label="Liens utiles" className="flex flex-wrap gap-x-4 gap-y-1">
              <Link className="underline" href="/examen-civique">Guide de l&apos;examen civique</Link>
              <Link className="underline" href="/questions">Questions et réponses</Link>
              <Link className="underline" href="/examen-civique/carte-de-resident">Carte de résident</Link>
              <Link className="underline" href="/examen-civique/carte-de-sejour-pluriannuelle">Carte pluriannuelle</Link>
              <Link className="underline" href="/examen-civique/naturalisation">Naturalisation</Link>
              <Link className="underline" href="/sources">Sources</Link>
              <Link className="underline" href="/mentions-legales">Mentions légales</Link>
              <Link className="underline" href="/confidentialite">Confidentialité</Link>
              <Link className="underline" href="/cookies">Cookies</Link>
              <ConsentButton />
            </nav>
            <p>
              <strong>Site indépendant, non affilié à l&apos;État ni au ministère de l&apos;Intérieur.</strong> Les listes de questions proviennent des publications officielles (Licence Ouverte Etalab) ; les propositions de réponses, explications et mises en situation sont rédigées pour l&apos;entraînement. La préparation officielle est gratuite sur{" "}
              <a className="underline" href="https://formation-civique.interieur.gouv.fr/" rel="noopener" target="_blank">
                formation-civique.interieur.gouv.fr
              </a>
              . Votre progression est stockée uniquement dans votre navigateur.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
