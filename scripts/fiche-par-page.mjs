// Fiche « une page par date » : chaque année a sa page (grand titre + événements en grand),
// puis une page par catégorie d'artistes (PEINTRES, ÉCRIVAINS…), les jours fériés et les présidents.
// Usage : node scripts/fiche-par-page.mjs → fiches-pdf/examen-civique-une-date-par-page.pdf
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { A, CAL, D } from "./fiche-data.mjs";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

// --- Regroupement par année ---------------------------------------------------
// « 14 juil. 1789 » → clé 1789 (précision « 14 juil. » affichée devant l'événement) ;
// « 1914-1918 » → page propre (période).
const groups = new Map();
for (const [date, event] of D) {
  const range = date.match(/^(\d{4})-(\d{4})$/);
  const year = range ? date : date.match(/\d{4}/)[0];
  const precision = range || date === year ? "" : date.replace(year, "").trim();
  if (!groups.has(year)) groups.set(year, []);
  groups.get(year).push({ precision, event });
}
const years = [...groups.entries()].sort((a, b) => parseInt(a[0]) - parseInt(b[0]) || a[0].length - b[0].length);

// --- Pages artistes -----------------------------------------------------------
const CATS = [
  ["PEINTRES", ["Peintre"]],
  ["ÉCRIVAINS ET POÈTES", ["Écrivain", "Écrivaine", "Poète"]],
  ["PHILOSOPHES DES LUMIÈRES", ["Philosophe"]],
  ["SCULPTEUR · MUSIQUE · SPECTACLE", ["Sculpteur", "Compositeur", "Chanteuse", "Artiste", "Auteur"]],
  ["SCIENCES", ["Scientifique"]],
];

const size = (n) => (n <= 2 ? 40 : n <= 4 ? 34 : n <= 6 ? 28 : 23); // taille du texte selon le nombre de lignes

const yearPage = ([year, items]) => `
<section class="page">
  <header><div class="year${year.length > 4 ? " range" : ""}">${esc(year)}</div></header>
  <ul style="font-size:${size(items.length)}pt">
    ${items.map((i) => `<li>${i.precision ? `<span class="prec">${esc(i.precision)}</span>` : ""}${esc(i.event)}</li>`).join("")}
  </ul>
</section>`;

const artistPage = ([title, kinds]) => {
  const people = A.filter((a) => kinds.includes(a[0]));
  return `
<section class="page">
  <header><div class="cat">${esc(title)}</div></header>
  <ul class="people" style="font-size:${people.length > 6 ? 24 : 32}pt">
    ${people.map(([kind, name, dates, what]) => `<li><span class="name">${esc(name)}</span> <span class="dates">${esc(dates)}${kinds.length > 1 ? ` · ${esc(kind.toLowerCase())}` : ""}</span><div class="what">${esc(what)}</div></li>`).join("")}
  </ul>
</section>`;
};

const calPage = `
<section class="page">
  <header><div class="cat">JOURS À RETENIR</div></header>
  <ul style="font-size:28pt">${CAL.map(([d, e]) => `<li><span class="prec">${esc(d)}</span>${esc(e)}</li>`).join("")}</ul>
</section>`;

const presPage = `
<section class="page">
  <header><div class="cat">PRÉSIDENTS DE LA Ve RÉPUBLIQUE</div></header>
  <ul style="font-size:28pt">${[
    ["1959-1969", "Charles de Gaulle"], ["1969-1974", "Georges Pompidou"], ["1974-1981", "Valéry Giscard d'Estaing"],
    ["1981-1995", "François Mitterrand"], ["1995-2007", "Jacques Chirac"], ["2007-2012", "Nicolas Sarkozy"],
    ["2012-2017", "François Hollande"], ["Depuis 2017", "Emmanuel Macron"],
  ].map(([d, n]) => `<li><span class="prec">${d}</span>${n}</li>`).join("")}</ul>
</section>`;

const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
body { margin: 0; font-family: "Segoe UI", Arial, sans-serif; color: #111; }
.page { width: 210mm; height: 297mm; padding: 16mm 16mm 14mm; page-break-after: always; display: flex; flex-direction: column; position: relative; }
.page:last-child { page-break-after: auto; }
.page::before { content: ""; position: absolute; top: 0; left: 0; right: 0; height: 5mm; background: linear-gradient(90deg, #1d3f8f 0 33.3%, #fff 33.3% 66.6%, #c1272d 66.6%); }
header { border-bottom: 3px solid #c1272d; margin-bottom: 10mm; padding-bottom: 4mm; }
.year { font-size: 120pt; font-weight: 800; color: #1d3f8f; line-height: 1; letter-spacing: -2px; }
.year.range { font-size: 86pt; }
.cat { font-size: 44pt; font-weight: 800; color: #1d3f8f; line-height: 1.1; }
ul { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 7mm; }
li { line-height: 1.25; padding-left: 9mm; position: relative; font-weight: 600; }
li::before { content: ""; position: absolute; left: 0; top: 0.45em; width: 4mm; height: 4mm; border-radius: 50%; background: #c1272d; }
.prec { display: block; color: #c1272d; font-weight: 800; font-size: 0.8em; }
.people { gap: 6mm; }
.name { font-weight: 800; color: #111; }
.dates { color: #1d3f8f; font-weight: 700; font-size: 0.7em; }
.what { font-weight: 500; font-size: 0.75em; color: #333; }
</style></head><body>
${years.map(yearPage).join("")}
${CATS.map(artistPage).join("")}
${calPage}
${presPage}
</body></html>`;

mkdirSync("fiches-pdf", { recursive: true });
writeFileSync("fiches-pdf/une-date-par-page.html", html);
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "msedge" });
const page = await browser.newPage();
await page.setContent(html, { waitUntil: "load" });
// Vérifie qu'aucune page ne déborde (contenu plus haut que la page A4)
const overflow = await page.evaluate(() => [...document.querySelectorAll(".page")].filter((p) => p.scrollHeight > p.clientHeight + 1).map((p) => p.querySelector("header").innerText));
await page.pdf({ path: "fiches-pdf/examen-civique-une-date-par-page.pdf", format: "A4", printBackground: true, preferCSSPageSize: true });
await browser.close();
console.log(`${years.length} pages de dates + ${CATS.length} pages d'artistes + 2 pages (jours, présidents)`);
console.log(overflow.length ? `⚠ Pages qui débordent : ${overflow.join(", ")}` : "Aucune page ne déborde.");
