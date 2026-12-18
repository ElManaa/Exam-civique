"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Accueil" },
  { href: "/entrainement", label: "S'entraîner" },
  { href: "/examen", label: "Examen blanc" },
  { href: "/questions", label: "Questions et réponses" },
  { href: "/parcours", label: "Parcours complet" },
  { href: "/apprendre", label: "Apprendre" },
  { href: "/statistiques", label: "Mes statistiques" },
  { href: "/examen-civique", label: "Guide" },
];

export function NavLinks() {
  const path = usePathname();
  return (
    <nav aria-label="Navigation principale" className="w-full overflow-x-auto -mx-1">
      <ul className="flex gap-1 text-sm whitespace-nowrap">
        {LINKS.map((l) => {
          const active = l.href === "/" ? path === "/" : path === l.href || path.startsWith(l.href + "/");
          return (
            <li key={l.href}>
              <Link href={l.href} aria-current={active ? "page" : undefined} className={`block rounded-lg px-3 py-1.5 font-medium ${active ? "bg-bleu-soft text-bleu" : "text-muted hover:text-text hover:bg-surface-2"}`}>
                {l.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
