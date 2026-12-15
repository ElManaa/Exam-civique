/**
 * npm run sync:official [-- --offline] [-- --check-links] [-- --force]
 *
 * 1. Interroge les sources officielles (ou, avec --offline, la dernière copie locale).
 * 2. Extrait et normalise les listes de questions.
 * 3. Compare avec la version précédente (ajouts, suppressions, modifications).
 * 4. Écrit les nouvelles listes, l'inventaire unifié, un instantané brut et un rapport.
 * 5. Signale les questions dont le contenu (réponses) doit être (ré)examiné.
 *
 * Règles de sécurité :
 * - une source inaccessible n'est JAMAIS déclarée « à jour » : on conserve la liste précédente
 *   et le rapport indique l'échec ;
 * - une baisse de plus de 30 % du nombre de questions, ou une liste vide, est considérée comme
 *   suspecte (changement de structure de page) et n'est pas appliquée sans --force ;
 * - la progression utilisateur n'est pas touchée ici (voir scripts/seed.ts, qui retire sans supprimer).
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { OFFICIAL_SOURCES, fetchSource, parseSource, type ExamType, type OfficialEntry } from "./lib/official-sources";
import { buildInventory, duplicatesWithin } from "./lib/inventory";
import { diffLists, type ListDiff } from "./lib/diff";

const ROOT = process.cwd();
const OFFICIAL_DIR = join(ROOT, "data/official");
const LISTS_DIR = join(OFFICIAL_DIR, "lists");
const HISTORY_DIR = join(OFFICIAL_DIR, "history");
const SNAP_DIR = join(ROOT, "data/sources/snapshots");
const args = new Set(process.argv.slice(2));
const OFFLINE = args.has("--offline");
/** --use-snapshot=NAT,CR : utilise la dernière copie locale pour ces mentions uniquement */
const SNAPSHOT_ONLY = new Set(
  process.argv.filter((a) => a.startsWith("--use-snapshot=")).flatMap((a) => a.split("=")[1].split(",")).map((s) => s.trim().toUpperCase()),
);
/** --file NAT=chemin/vers/fichier.pdf : importe un document téléchargé manuellement */
const MANUAL_FILES = new Map<string, string>();
process.argv.forEach((a, i) => {
  if (a === "--file" && process.argv[i + 1]) {
    const [k, ...v] = process.argv[i + 1].split("=");
    MANUAL_FILES.set(k.toUpperCase(), v.join("="));
  }
});
const FORCE = args.has("--force");
const CHECK_LINKS = args.has("--check-links");

export interface StoredList {
  examType: ExamType;
  title: string;
  pageUrl: string;
  documentUrl: string;
  /** Date de la dernière extraction réussie */
  verifiedAt: string;
  sha256: string;
  snapshot: string;
  count: number;
  uniqueCount: number;
  duplicates: string[];
  warnings: string[];
  emptyRows?: number;
  entries: OfficialEntry[];
}

interface SourceResult {
  examType: ExamType;
  status: "updated" | "unchanged" | "failed" | "suspicious" | "offline";
  message: string;
  previousCount: number | null;
  newCount: number | null;
  diff?: ListDiff;
}

const snapshotDate = (name: string) => (name.match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? today()) + "T00:00:00.000Z";
const today = () => new Date().toISOString().slice(0, 10);
const nowIso = () => new Date().toISOString();
const readJson = <T>(p: string): T | null => (existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as T) : null);

function latestSnapshot(exam: ExamType): string | null {
  if (!existsSync(SNAP_DIR)) return null;
  const files = readdirSync(SNAP_DIR).filter((f) => f.startsWith(exam + "-")).sort();
  return files.length ? join(SNAP_DIR, files[files.length - 1]) : null;
}

async function checkLinks(): Promise<{ url: string; ok: boolean; status?: number; error?: string }[]> {
  const refs = readJson<Record<string, { url: string }>>(join(ROOT, "data/content/references.json")) ?? {};
  const urls = Object.entries(refs).filter(([k]) => !k.startsWith("_")).map(([, v]) => v.url);
  const out = [];
  for (const url of urls) {
    try {
      const r = await fetch(url, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(20000), headers: { "User-Agent": "civique-prep-linkcheck/1.0" } });
      // 403 = protection anti-robot (Cloudflare, Légifrance) : lien probablement valide mais non vérifiable automatiquement
      out.push({ url, ok: r.ok, status: r.status, error: r.status === 403 ? "403 (protection anti-robot : vérification manuelle requise)" : undefined });
    } catch (e) {
      out.push({ url, ok: false, error: (e as Error).message });
    }
  }
  return out;
}

async function main() {
  mkdirSync(LISTS_DIR, { recursive: true });
  mkdirSync(HISTORY_DIR, { recursive: true });
  mkdirSync(SNAP_DIR, { recursive: true });

  const results: SourceResult[] = [];
  const current = {} as Record<ExamType, StoredList>;

  for (const def of OFFICIAL_SOURCES) {
    const listPath = join(LISTS_DIR, `${def.examType}.json`);
    const previous = readJson<StoredList>(listPath);
    let body: Uint8Array | null = null;
    let snapshotName = "";
    let fetchedLive = false;

    const manual = MANUAL_FILES.get(def.examType);
    const useSnapshot = OFFLINE || SNAPSHOT_ONLY.has(def.examType);
    if (manual) {
      body = new Uint8Array(readFileSync(manual));
      fetchedLive = true; // traité comme une nouvelle version (copie fournie par l'utilisateur)
    } else if (useSnapshot) {
      const snap = latestSnapshot(def.examType);
      if (snap) {
        body = new Uint8Array(readFileSync(snap));
        snapshotName = snap.split(/[\\/]/).pop()!;
      }
    } else {
      const res = await fetchSource(def);
      if (res.ok) {
        body = res.body;
        fetchedLive = true;
      } else {
        results.push({ examType: def.examType, status: "failed", message: `Source inaccessible : ${res.error}. Liste précédente conservée.`, previousCount: previous?.count ?? null, newCount: null });
        if (previous) current[def.examType] = previous;
        continue;
      }
    }
    if (!body) {
      results.push({ examType: def.examType, status: "failed", message: "Aucune copie locale disponible en mode --offline.", previousCount: previous?.count ?? null, newCount: null });
      if (previous) current[def.examType] = previous;
      continue;
    }

    const sha = createHash("sha256").update(body).digest("hex");
    const parsed = await parseSource(def, body);
    const count = parsed.entries.length;
    const prevCount = previous?.count ?? null;

    if (count === 0 || (prevCount && count < prevCount * 0.7 && !FORCE)) {
      results.push({ examType: def.examType, status: "suspicious", message: `Extraction suspecte (${count} questions contre ${prevCount ?? "?"} précédemment). Non appliquée — relancer avec --force après vérification manuelle.`, previousCount: prevCount, newCount: count });
      if (previous) current[def.examType] = previous;
      continue;
    }

    if (fetchedLive) {
      snapshotName = `${def.examType}-${today()}.${def.format === "pdf" ? "pdf" : "html"}`;
      if (!previous || previous.sha256 !== sha) writeFileSync(join(SNAP_DIR, snapshotName), body);
      else snapshotName = previous.snapshot;
    }

    const diff = diffLists(previous?.entries ?? [], parsed.entries);
    const unchanged = previous && previous.sha256 === sha;
    const stored: StoredList = {
      examType: def.examType,
      title: def.title,
      pageUrl: def.pageUrl,
      documentUrl: def.documentUrl,
      verifiedAt: fetchedLive ? nowIso() : previous?.verifiedAt ?? snapshotDate(snapshotName),
      sha256: sha,
      snapshot: snapshotName,
      count,
      uniqueCount: new Set(parsed.entries.map((e) => e.key)).size,
      duplicates: duplicatesWithin(parsed.entries),
      warnings: parsed.warnings,
      entries: parsed.entries,
    };
    writeFileSync(listPath, JSON.stringify(stored, null, 1));
    current[def.examType] = stored;
    results.push({
      examType: def.examType,
      status: useSnapshot ? "offline" : unchanged ? "unchanged" : "updated",
      message: useSnapshot
        ? `Analyse de la copie locale ${snapshotName} (aucune vérification en ligne effectuée).`
        : manual
          ? `Import manuel du fichier ${manual}.`
          : unchanged
            ? "Document identique à la version précédente."
            : "Nouvelle version extraite.",
      previousCount: prevCount,
      newCount: count,
      diff,
    });
  }

  // Inventaire unifié
  const byExam = Object.fromEntries(Object.entries(current).map(([k, v]) => [k, v.entries])) as Record<ExamType, OfficialEntry[]>;
  const inventory = buildInventory(byExam);
  writeFileSync(
    join(OFFICIAL_DIR, "inventory.json"),
    JSON.stringify({ generatedAt: nowIso(), counts: Object.fromEntries(Object.entries(current).map(([k, v]) => [k, { count: v.count, unique: v.uniqueCount, verifiedAt: v.verifiedAt }])), unique: inventory.length, questions: inventory }, null, 1),
  );

  // Questions sans contenu validé / à réexaminer
  const contentIds = new Set<string>();
  const contentDir = join(ROOT, "data/content");
  for (const f of readdirSync(contentDir).filter((f) => f.endsWith(".json") && f !== "references.json")) {
    const arr = JSON.parse(readFileSync(join(contentDir, f), "utf8"));
    if (Array.isArray(arr)) arr.forEach((q: { id: string }) => contentIds.add(q.id));
  }
  const missingContent = inventory.filter((q) => !contentIds.has(q.id)).map((q) => ({ id: q.id, text: q.text, examTypes: q.examTypes }));
  const flagsPath = join(OFFICIAL_DIR, "review-flags.json");
  const flags = readJson<Record<string, { reason: string; since: string }>>(flagsPath) ?? {};
  for (const r of results) {
    for (const m of r.diff?.modified ?? []) {
      const id = inventory.find((q) => q.key === m.after.key)?.id;
      if (id) flags[id] = { reason: `Libellé officiel modifié (${r.examType}) : « ${m.before.text} » → « ${m.after.text} »`, since: today() };
    }
  }
  writeFileSync(flagsPath, JSON.stringify(flags, null, 1));

  const links = CHECK_LINKS ? await checkLinks() : null;
  const failed = results.filter((r) => r.status === "failed" || r.status === "suspicious");
  const anyOffline = results.some((r) => r.status === "offline");
  const status = failed.length === 0 ? (OFFLINE ? "offline" : anyOffline ? "partial-offline" : "success") : failed.length === results.length ? "failed" : "partial";
  const report = { runAt: nowIso(), status, offline: OFFLINE, results, uniqueQuestions: inventory.length, missingContent, reviewFlags: Object.keys(flags).length, links };
  const stamp = nowIso().replace(/[:.]/g, "-");
  writeFileSync(join(HISTORY_DIR, `sync-${stamp}.json`), JSON.stringify(report, null, 1));
  writeFileSync(join(HISTORY_DIR, `sync-${stamp}.md`), renderMarkdown(report));

  console.log(renderMarkdown(report));
  if (status === "failed") process.exitCode = 2;
  else if (status === "partial") process.exitCode = 1;
}

function renderMarkdown(r: { runAt: string; status: string; results: SourceResult[]; uniqueQuestions: number; missingContent: { id: string; text: string }[]; reviewFlags: number; links: { url: string; ok: boolean; status?: number; error?: string }[] | null }): string {
  const L: string[] = [];
  L.push(`# Rapport de synchronisation — ${r.runAt}`, "", `**Statut global : ${r.status}**`, "");
  L.push("| Mention | Statut | Avant | Après | Ajouts | Retraits | Modifications | Message |", "|---|---|---:|---:|---:|---:|---:|---|");
  for (const s of r.results) L.push(`| ${s.examType} | ${s.status} | ${s.previousCount ?? "—"} | ${s.newCount ?? "—"} | ${s.diff?.added.length ?? "—"} | ${s.diff?.removed.length ?? "—"} | ${s.diff?.modified.length ?? "—"} | ${s.message} |`);
  L.push("", `Questions officielles uniques : **${r.uniqueQuestions}**`, `Questions sans QCM rédigé (exclues des entraînements) : **${r.missingContent.length}**`, `Questions signalées à réexaminer : **${r.reviewFlags}**`, "");
  for (const s of r.results) {
    if (!s.diff || (!s.diff.added.length && !s.diff.removed.length && !s.diff.modified.length)) continue;
    L.push(`## ${s.examType}`);
    s.diff.added.forEach((e) => L.push(`- ➕ ${e.text}`));
    s.diff.removed.forEach((e) => L.push(`- ➖ ${e.text}`));
    s.diff.modified.forEach((m) => L.push(`- ✏️ « ${m.before.text} » → « ${m.after.text} »`));
    L.push("");
  }
  if (r.missingContent.length) {
    L.push("## Questions sans contenu validé", ...r.missingContent.slice(0, 50).map((m) => `- ${m.id} — ${m.text}`), "");
  }
  if (r.links) {
    L.push("## Vérification des liens de référence", ...r.links.map((l) => `- ${l.ok ? "✅" : "⚠️"} ${l.url} ${l.status ?? ""} ${l.error ?? ""}`), "");
  }
  return L.join("\n");
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 3;
});
