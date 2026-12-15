/**
 * Extraction des listes officielles de questions de connaissance.
 *
 * - CR et CSP : pages HTML de formation-civique.interieur.gouv.fr
 *   (structure : <p><b>Thème :</b></p><ul><li>question</li>…</ul>)
 * - NAT : PDF publié sur immigration.interieur.gouv.fr (tableau à une colonne,
 *   11 pages, contenant des lignes vides et une cellule « ? » isolée).
 *
 * Le texte officiel est conservé tel quel ; seuls les espaces multiples et les
 * retours à la ligne internes aux cellules sont normalisés en un espace.
 */
import { createHash } from "node:crypto";

export type ExamType = "CR" | "CSP" | "NAT";

export const OFFICIAL_THEMES = [
  "Principes et valeurs de la République",
  "Système institutionnel et politique",
  "Droits et devoirs",
  "Histoire, géographie et culture",
  "Vivre dans la société française",
] as const;
export type Theme = (typeof OFFICIAL_THEMES)[number];

export const THEME_SLUGS: Record<Theme, string> = {
  "Principes et valeurs de la République": "principes",
  "Système institutionnel et politique": "institutions",
  "Droits et devoirs": "droits",
  "Histoire, géographie et culture": "histoire",
  "Vivre dans la société française": "societe",
};

export interface OfficialSourceDef {
  examType: ExamType;
  title: string;
  /** Page publique de référence */
  pageUrl: string;
  /** Document effectivement analysé (HTML ou PDF) */
  documentUrl: string;
  format: "html" | "pdf";
}

export const OFFICIAL_SOURCES: OfficialSourceDef[] = [
  {
    examType: "CR",
    title: "Liste officielle des questions de connaissance - CR (formation-civique.interieur.gouv.fr)",
    pageUrl: "https://formation-civique.interieur.gouv.fr/examen-civique/liste-officielle-des-questions-de-connaissance-cr/",
    documentUrl: "https://formation-civique.interieur.gouv.fr/examen-civique/liste-officielle-des-questions-de-connaissance-cr/",
    format: "html",
  },
  {
    examType: "CSP",
    title: "Liste officielle des questions de connaissance - CSP (formation-civique.interieur.gouv.fr)",
    pageUrl: "https://formation-civique.interieur.gouv.fr/examen-civique/liste-officielle-des-questions-de-connaissance-csp/",
    documentUrl: "https://formation-civique.interieur.gouv.fr/examen-civique/liste-officielle-des-questions-de-connaissance-csp/",
    format: "html",
  },
  {
    examType: "NAT",
    title: "Questions de connaissance pour l'examen civique - Nationalité française (DGEF, PDF du 12/12/2025)",
    pageUrl: "https://www.immigration.interieur.gouv.fr/documentation/guides-textes-et-brochures/questions-de-connaissance-pour-lexamen-civique-nationalite-francaise.html",
    documentUrl: "https://www.immigration.interieur.gouv.fr/sites/dgef/files/medias/documents/2026-01/examen-civique-naturalisation-questions-de-connaissance-20251212.pdf",
    format: "pdf",
  },
];

export interface OfficialEntry {
  examType: ExamType;
  theme: Theme;
  /** Position (1-based) dans la liste officielle */
  position: number;
  /** Texte officiel exact (espaces normalisés) */
  text: string;
  /** Clé de rapprochement entre mentions (voir normalizeKey) */
  key: string;
}

export interface ParseResult {
  entries: OfficialEntry[];
  warnings: string[];
  /** Nombre de lignes de tableau vides (PDF uniquement) */
  emptyRows?: number;
}

const decodeEntities = (s: string) =>
  s
    .replace(/&nbsp;|&#160;|&#xa0;/gi, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));

export const cleanText = (s: string) => s.replace(/[\s  ]+/g, " ").trim();

/**
 * Clé de rapprochement : minuscules, sans accents, apostrophes/guillemets
 * unifiés, ponctuation et espaces retirés. Sert uniquement à détecter les
 * questions identiques entre mentions — jamais à modifier le libellé affiché.
 */
export function normalizeKey(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’'`´]/g, "'")
    .replace(/[«»“”"]/g, "")
    .replace(/\[…\]|\[\.\.\.\]|…|\.\.\./g, "")
    .replace(/[^a-z0-9]+/g, "");
}

export const stableId = (key: string) => "q_" + createHash("sha1").update(key).digest("hex").slice(0, 10);

function matchTheme(raw: string): Theme | null {
  const k = normalizeKey(raw);
  for (const t of OFFICIAL_THEMES) if (normalizeKey(t) === k) return t;
  return null;
}

/** Parse une page HTML CR ou CSP. */
export function parseHtmlList(html: string, examType: ExamType): ParseResult {
  const warnings: string[] = [];
  const entries: OfficialEntry[] = [];
  const blockRe = /<p[^>]*>\s*<b>([^<]+?)<\/b>\s*<\/p>\s*<ul>([\s\S]*?)<\/ul>/g;
  let m: RegExpExecArray | null;
  let position = 0;
  while ((m = blockRe.exec(html))) {
    const theme = matchTheme(decodeEntities(m[1]).replace(/:\s*$/, ""));
    if (!theme) {
      warnings.push(`Bloc ignoré (thème inconnu) : « ${cleanText(decodeEntities(m[1]))} »`);
      continue;
    }
    const liRe = /<li[^>]*>([\s\S]*?)<\/li>/g;
    let li: RegExpExecArray | null;
    while ((li = liRe.exec(m[2]))) {
      const text = cleanText(decodeEntities(li[1].replace(/<[^>]+>/g, "")));
      if (!text) {
        warnings.push(`Élément vide ignoré dans « ${theme} »`);
        continue;
      }
      entries.push({ examType, theme, position: ++position, text, key: normalizeKey(text) });
    }
  }
  if (entries.length === 0) warnings.push("Aucune question extraite : la structure de la page a peut-être changé.");
  return { entries, warnings };
}

const PDF_NOISE = [/^Examen civique - Naturalisation/, /^Questions de connaissance à choix multiples/, /^Intitulé de la question$/];

/**
 * Regroupe des lignes de texte (déjà triées dans l'ordre de lecture) en
 * questions. Une ligne est considérée comme la suite de la précédente quand
 * celle-ci ne se termine pas par une ponctuation de fin de question
 * (? : … ...") ou quand la ligne commence par une minuscule.
 */
export function linesToQuestions(lines: string[], examType: ExamType): ParseResult {
  const warnings: string[] = [];
  const entries: OfficialEntry[] = [];
  let theme: Theme | null = null;
  let buf = "";
  let position = 0;
  const ends = /(\?|:|\.\.\.|…|\.\.\."|…")\s*$/;
  const flush = () => {
    const text = cleanText(buf);
    buf = "";
    if (!text) return;
    if (!theme) {
      warnings.push(`Texte hors thème ignoré : « ${text} »`);
      return;
    }
    entries.push({ examType, theme, position: ++position, text, key: normalizeKey(text) });
  };
  for (const raw of lines) {
    const l = cleanText(raw);
    if (!l || PDF_NOISE.some((r) => r.test(l))) continue;
    const t = matchTheme(l);
    if (t) {
      flush();
      theme = t;
      continue;
    }
    if (l === "?") {
      warnings.push(`Cellule ne contenant que « ? » ignorée (après : « ${buf || entries.at(-1)?.text} »)`);
      continue;
    }
    if (buf && (/^[a-zà-ÿ]/.test(l) || !ends.test(buf))) buf += " " + l;
    else {
      flush();
      buf = l;
    }
  }
  flush();
  return { entries, warnings };
}

/** Parse le PDF Naturalisation via pdfjs-dist (positions des fragments de texte). */
export async function parsePdfList(data: Uint8Array, examType: ExamType): Promise<ParseResult> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data, useSystemFonts: true, isEvalSupported: false }).promise;
  const lines: string[] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    const rows = new Map<number, { x: number; s: string }[]>();
    for (const it of tc.items as { str: string; transform: number[] }[]) {
      if (!("str" in it) || !it.str.trim()) continue;
      const y = Math.round(it.transform[5]);
      // fusionne les fragments à ±2 points de la même ligne
      const key = [...rows.keys()].find((k) => Math.abs(k - y) <= 2) ?? y;
      if (!rows.has(key)) rows.set(key, []);
      rows.get(key)!.push({ x: it.transform[4], s: it.str });
    }
    [...rows.entries()]
      .sort((a, b) => b[0] - a[0])
      .forEach(([, frags]) => lines.push(frags.sort((a, b) => a.x - b.x).map((f) => f.s).join("")));
  }
  return linesToQuestions(lines, examType);
}

export async function fetchSource(def: OfficialSourceDef, timeoutMs = 30000): Promise<{ ok: true; body: Uint8Array; status: number } | { ok: false; error: string; status?: number }> {
  try {
    const res = await fetch(def.documentUrl, {
      headers: { "User-Agent": "civique-prep-sync/1.0 (outil personnel de révision; respect robots)" },
      signal: AbortSignal.timeout(timeoutMs),
      redirect: "follow",
    });
    if (!res.ok) return { ok: false, status: res.status, error: `HTTP ${res.status}` };
    const body = new Uint8Array(await res.arrayBuffer());
    const head = new TextDecoder().decode(body.slice(0, 600));
    if (def.format === "pdf" && !head.startsWith("%PDF")) return { ok: false, status: res.status, error: "Réponse non PDF (probable page de protection anti-robot)" };
    if (def.format === "html" && /Just a moment|challenge-platform/.test(head)) return { ok: false, status: res.status, error: "Page de protection anti-robot reçue" };
    return { ok: true, body, status: res.status };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function parseSource(def: OfficialSourceDef, body: Uint8Array): Promise<ParseResult> {
  if (def.format === "html") return parseHtmlList(new TextDecoder("utf-8").decode(body), def.examType);
  return parsePdfList(body, def.examType);
}
