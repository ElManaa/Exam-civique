/** npm run db:seed — crée/met à jour la base locale SQLite à partir de data/. */
import { openDb, dbPath } from "../src/db/client";
import { seed } from "./lib/seed-core";

const db = openDb();
const r = seed(db);
console.log(`Base : ${dbPath()}`);
console.log(`Questions officielles : ${r.official} (publiables en QCM : ${r.officialPublished})`);
console.log(`Mises en situation (exercices reconstitués) : ${r.scenarios}`);
console.log(`Questions retirées des listes (conservées pour l'historique) : ${r.retired}`);
if (r.missingContent.length) console.log(`Sans QCM rédigé : ${r.missingContent.length}`, r.missingContent.slice(0, 10));
if (r.skippedInvalid.length) console.log(`QCM invalides non publiés : ${r.skippedInvalid.length}`, r.skippedInvalid.slice(0, 10));
