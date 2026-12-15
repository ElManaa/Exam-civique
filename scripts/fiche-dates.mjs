// Fiche « dernières minutes » : dates + écrivains/peintres, en PDF A4 d'une page.
// Usage : node scripts/fiche-dates.mjs   → fiches-pdf/examen-civique-dates-artistes.pdf
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { A, CAL, D, PRES } from "./fiche-data.mjs";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const rows = (arr) => arr.map(([d, e]) => `<tr><td class="d">${esc(d)}</td><td>${esc(e)}</td></tr>`).join("");
const half = Math.ceil(D.length / 2);
const artistTable = (part) =>
  `<div><table><tr><th>Domaine</th><th>Nom</th><th>Dates</th><th>À retenir</th></tr>${part
    .map(([k, n, d, w]) => `<tr><td>${esc(k)}</td><td class="k">${esc(n)}</td><td class="nw">${esc(d)}</td><td>${esc(w)}</td></tr>`)
    .join("")}</table></div>`;

const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>
@page { size: A4; margin: 6mm; }
* { box-sizing: border-box; }
body { font-family: "Segoe UI", Arial, sans-serif; font-size: 7pt; color: #111; margin: 0; }
h1 { font-size: 11pt; margin: 0 0 0.5mm; color: #1d3f8f; }
h1 span { color: #c1272d; }
h2 { font-size: 8.5pt; margin: 1.5mm 0 1mm; color: #1d3f8f; border-bottom: 1.5px solid #c1272d; }
.sub { font-size: 6.5pt; color: #555; }
.cols { display: flex; gap: 3mm; }
.cols > div { flex: 1; }
table { width: 100%; border-collapse: collapse; }
td, th { border: 0.5px solid #c9cfdb; padding: 0.3mm 1mm; vertical-align: top; line-height: 1.17; }
th { background: #1d3f8f; color: #fff; text-align: left; font-size: 6.8pt; }
tr:nth-child(even) td { background: #f1f4fa; }
td.d { white-space: nowrap; font-weight: 700; color: #1d3f8f; width: 21mm; }
.nw { white-space: nowrap; }
.k { font-weight: 700; white-space: nowrap; }
.pres { margin-top: 1mm; font-size: 6.6pt; }
</style></head><body>
<h1>Examen civique — <span>dates et artistes à retenir</span></h1>
<div class="sub">Tiré des questions officielles (CR, CSP, Naturalisation) et de leurs corrections · ordre chronologique · un événement par ligne</div>
<h2>Dates et événements</h2>
<div class="cols">
<div><table><tr><th>Date</th><th>Événement</th></tr>${rows(D.slice(0, half))}</table></div>
<div><table><tr><th>Date</th><th>Événement</th></tr>${rows(D.slice(half))}</table></div>
</div>
<div class="cols" style="margin-top:1mm">
<div><table><tr><th>Jour</th><th>Ce qu'on célèbre</th></tr>${rows(CAL.slice(0, 4))}</table></div>
<div><table><tr><th>Jour</th><th>Ce qu'on célèbre</th></tr>${rows(CAL.slice(4))}</table></div>
</div>
<div class="pres"><b>Présidents de la Ve République :</b> ${esc(PRES)}</div>
<h2>Écrivains, peintres et artistes</h2>
<div class="cols">${artistTable(A.slice(0, 11))}${artistTable(A.slice(11))}</div>
</body></html>`;

mkdirSync("fiches-pdf", { recursive: true });
writeFileSync("fiches-pdf/dates-artistes.html", html);
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "msedge" });
const page = await browser.newPage();
await page.setContent(html, { waitUntil: "load" });
const h = await page.evaluate(() => document.body.scrollHeight);
await page.pdf({ path: "fiches-pdf/examen-civique-dates-artistes.pdf", format: "A4", printBackground: true, preferCSSPageSize: true });
await browser.close();
console.log(`Hauteur du contenu : ${h}px (page A4 utile ≈ 1077px)`);
