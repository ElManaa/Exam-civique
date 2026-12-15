import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import * as schema from "./schema";

export type DB = BetterSQLite3Database<typeof schema> & { $client: Database.Database };

/** Chemin de la base : CIVIQUE_DB (tests) ou data/db/civique.sqlite */
export const dbPath = () => process.env.CIVIQUE_DB ?? join(process.cwd(), "data/db/civique.sqlite");

/** Applique les fichiers drizzle/*.sql non encore appliqués (idempotent). */
export function migrate(sqlite: Database.Database) {
  sqlite.exec("CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)");
  const dir = join(process.cwd(), "drizzle");
  const done = new Set((sqlite.prepare("SELECT name FROM _migrations").all() as { name: string }[]).map((r) => r.name));
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    if (done.has(f)) continue;
    sqlite.exec(readFileSync(join(dir, f), "utf8"));
    sqlite.prepare("INSERT INTO _migrations (name, applied_at) VALUES (?, ?)").run(f, new Date().toISOString());
  }
}

export function openDb(path = dbPath()): DB {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const sqlite = new Database(path);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  migrate(sqlite);
  return drizzle(sqlite, { schema }) as DB;
}

const g = globalThis as unknown as { __civiqueDb?: DB };
/** Connexion partagée côté serveur Next.js */
export function getDb(): DB {
  if (!g.__civiqueDb) g.__civiqueDb = openDb();
  return g.__civiqueDb;
}
