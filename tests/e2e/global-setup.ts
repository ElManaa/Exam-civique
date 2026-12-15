import { openDb } from "../../src/db/client";
import { seed } from "../../scripts/lib/seed-core";

export default function globalSetup() {
  const path = process.env.CIVIQUE_DB!;
  const db = openDb(path);
  seed(db);
  db.$client.close();
}
