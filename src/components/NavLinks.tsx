"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Accueil" },
  { href: "/entrainement", label: "S'entraîner" },
  { href: "/parcours", label: "Toutes les questions" },
  { href: "/examen", label: "Examen blanc" },
  { href: "/apprendre", label: "Apprendre" },
  { href: "/statistiques", label: "Statistiques" },
  { href: "/retours", label: "Retours de candidats" },
  { href: "/sources", label: "Sources" },
];

export function NavLinks() {
  const path = usePathname();
  return (
    <nav aria-label="Navigation principale" className="w-full overflow-x-auto -mx-1">
      <ul className="flex gap-1 text-sm whitespace-nowrap">
        {LINKS.map((l) => {
          const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`block rounded-lg px-3 py-1.5 font-medium ${active ? "bg-bleu-soft text-bleu" : "text-muted hover:text-text hover:bg-surface-2"}`}
              >
                {l.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
