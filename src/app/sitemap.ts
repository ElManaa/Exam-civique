import type { MetadataRoute } from "next";
import { slugs } from "@/lib/server-data";
import { MENTION_SLUGS, THEMES } from "@/lib/constants";
import { abs } from "@/lib/site";

const UPDATED = new Date("2026-12-18");

export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, priority: number, changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] = "monthly") => ({ url: abs(path), lastModified: UPDATED, changeFrequency, priority });
  return [
    page("/", 1, "weekly"),
    page("/examen-civique", 0.95, "monthly"),
    ...MENTION_SLUGS.map((m) => page(`/examen-civique/${m.slug}`, 0.9)),
    page("/questions", 0.9, "weekly"),
    page("/entrainement", 0.8),
    page("/examen", 0.8),
    page("/parcours", 0.5),
    page("/apprendre", 0.6),
    ...THEMES.map((t) => page(`/apprendre/${t.slug}`, 0.4)),
    page("/apprendre/frise", 0.7),
    page("/apprendre/institutions", 0.7),
    page("/apprendre/laicite", 0.7),
    page("/apprendre/europe", 0.7),
    page("/retours", 0.4),
    page("/sources", 0.3),
    page("/mentions-legales", 0.1, "yearly"),
    page("/confidentialite", 0.1, "yearly"),
    page("/cookies", 0.1, "yearly"),
    ...[...slugs().bySlug.keys()].map((s) => page(`/questions/${s}`, 0.7)),
  ];
}
