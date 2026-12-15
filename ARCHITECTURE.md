# ARCHITECTURE

## Vue d'ensemble

```
Sources officielles ──► scripts/sync-official.ts ──► data/official/ (listes, inventaire, historique)
                                                         │
Contenus rédigés (data/content, data/scenarios) ─────────┤
Témoignages (data/community) ────────────────────────────┤
                                                         ▼
                                     scripts/seed.ts ──► SQLite (data/db/civique.sqlite)
                                                         │
                                       Next.js (App Router, serveur Node) ──► navigateur
```

- **Les données font foi dans `data/`, versionnées en Git.** La base SQLite est reconstruite à partir de ces fichiers. Les tables utilisateur ne sont jamais effacées.
- **Aucun service payant ni service d'IA n'est appelé à l'exécution** : tout fonctionne en local, hors ligne une fois installé.

## Technologies

| Besoin | Choix | Raison |
|---|---|---|
| Application | Next.js 15 (App Router), React 19, TypeScript | Rendu serveur et routes API dans un seul projet |
| Style | Tailwind CSS 4, variables CSS (mode clair/sombre) | Couleurs sobres bleu/rouge, accessibles |
| Base | SQLite (better-sqlite3) + Drizzle ORM (`src/db/schema.ts`) | Locale, sans serveur ; évolution vers PostgreSQL en changeant le pilote et `sqliteTable` → `pgTable` |
| Migrations | SQL versionné dans `drizzle/`, appliqué au démarrage (`src/db/client.ts`) | Simple et idempotent |
| PDF | pdfjs-dist | Extraction du PDF NAT sans dépendance native |
| Tests | Vitest (unitaires et intégration), Playwright (end-to-end, navigateur Edge du système) | — |

## Données

### Fichiers

| Fichier | Contenu |
|---|---|
| `data/official/lists/{CR,CSP,NAT}.json` | Liste extraite : libellé exact, position, thème, clé normalisée, empreinte SHA-256, date |
| `data/official/inventory.json` | Union des 516 questions uniques, avec leurs occurrences par mention (identifiant stable `q_` + SHA-1 de la clé) |
| `data/official/exam-structure.json` | Répartition réglementaire (article 3 de l'arrêté) |
| `data/official/review-flags.json` | Questions dont le libellé officiel a changé et qui sont à revalider |
| `data/official/history/` | Rapports de synchronisation |
| `data/content/*.json` | QCM des questions officielles, en format compact : `a` bonne réponse, `w` 3 mauvaises, `e` pourquoi, `m` astuce, `p` piège, `r` référence, `c` statut, `d` difficulté, `n` notion |
| `data/content/references.json` | Références externes ; les autres valeurs de `r` sont des identifiants de fiches officielles |
| `data/scenarios/*.json` | Mises en situation reconstituées (`s_…`) |
| `data/community/testimonies.json` | Témoignages publics avec fiabilité, date, réserves |

### Tables SQLite

- **Contenu** : `questions`, `question_exams`, `choices`, `sources`, `sync_runs`, `testimonies`.
  - `questions` : type (`official_knowledge` | `practice_scenario` | `community_report`), notion, statut (`verified` | `needs_review` | `unverified`), source et date de vérification, `retired`.
  - `question_exams` : une ligne par question et par mention, avec le thème, la notion, la position et le libellé officiel propres à cette mention.
  - `choices` : propositions, avec le drapeau de bonne réponse.
- **Utilisateur** : `answers`, `srs_state`, `exam_sessions`, `browse_cursor`, `settings`, `contributions`.
  - `answers` : historique complet (mention, mode, temps de réponse, confiance, première tentative).
  - `srs_state` : partagé entre mentions, pour qu'une question commune ne soit apprise qu'une fois.
  - `exam_sessions` : composition, réponses, marques, score.
  - `browse_cursor` : reprise du parcours.
  - `contributions` : contributions modérées.

### Règles de publication

- Un QCM n'est publié que s'il passe `validateItem` (4 propositions distinctes, une seule correcte, explication, astuce, référence). Sinon il reste `unverified` et n'apparaît nulle part.
- `needs_review` : la question est disponible à l'entraînement avec un avertissement, mais **exclue des examens blancs**.
- Une question retirée d'une liste officielle reste en base, marquée `retired = 1`, avec sa progression conservée ; elle n'est plus proposée.

## Logique métier (`src/lib`)

- **`srs.ts`** — système de Leitner à 7 boîtes enrichi de règles SM-2 :
  - une erreur renvoie en boîte 1 (retour dans 10 minutes) et baisse le facteur de facilité ;
  - chaque réussite fait monter d'une boîte, avec un intervalle de base de 1, 3, 7, 16 puis 35 jours, multiplié par la facilité (régularité des réussites), la difficulté (×0,8 pour une question difficile, ×1,2 pour une facile) et la confiance (« hésitant » ×0,8 ; « au hasard » : pas de montée).
  - Priorité de présentation : questions dues et en retard, puis jamais vues, puis selon les échecs.
  - Une question est **maîtrisée** en boîte ≥ 4 avec une dernière réponse juste ; **fragile** si elle a déjà été vue sans être maîtrisée.
- **`exam.ts`** — `composeExam` tire, pour chaque notion de l'arrêté, le nombre prévu de questions **vérifiées** de la mention. Il évite les questions des 3 derniers examens. Si le vivier d'une notion est insuffisant, il complète avec le même thème et le signale. `scoreExam` donne 1 point par bonne réponse ; la réussite est à 32/40.
- **`readiness.ts`** — indicateur de préparation à 4 critères transparents :
  - couverture de la banque officielle : 100 % ;
  - réussite récente sur les questions de connaissance : ≥ 90 % sur au moins 100 réponses ;
  - 3 derniers examens à 36/40 ou plus ;
  - mises en situation : ≥ 85 % sur au moins 30 réponses.
- **`notions.ts`** (`scripts/lib`) — rattachement de chaque question à une notion de l'arrêté. L'ordre de priorité est : champ explicite, puis rubrique de la fiche de référence, puis mots-clés. C'est une approximation documentée.

## Pipeline de synchronisation

`npm run sync:official` (`scripts/sync-official.ts`) :

1. Télécharge chaque source avec un agent utilisateur explicite. Une réponse non-200, une page anti-robot ou un format inattendu est traité comme un **échec**.
2. Extrait les questions :
   - HTML : `parseHtmlList` ;
   - PDF : `parsePdfList`, qui regroupe les fragments par ligne puis recolle les questions coupées.
3. Contrôle de cohérence : une liste vide ou une baisse de plus de 30 % est jugée **suspecte** et n'est pas appliquée sans `--force`.
4. Compare avec la version précédente (`diff.ts`) :
   - ajouts et retraits ;
   - modifications, détectées par une similarité de Levenshtein ≥ 0,8.
5. Écrit la liste, l'instantané brut, l'inventaire, les marqueurs de révision et un rapport JSON et Markdown.
6. Codes de sortie : 0 = succès, 1 = partiel, 2 = échec total.

Options :

- `--offline` : analyse les copies locales de toutes les sources ;
- `--use-snapshot=NAT` : utilise la copie locale pour la mention indiquée ;
- `--file NAT=chemin.pdf` : importe un document téléchargé manuellement ;
- `--check-links` : vérifie les liens de référence.

Après une synchronisation, `npm run db:seed` met la base à jour :

- les nouvelles questions sans QCM restent invisibles ;
- les questions modifiées passent en `needs_review` ;
- les questions retirées passent en `retired`.

La planification hebdomadaire se fait par GitHub Actions (`.github/workflows/sync-official.yml`), qui ouvre une pull request à relire, ou par le Planificateur de tâches Windows (voir README).

## Limites connues

- Le PDF NAT et Légifrance refusent les clients automatiques (403). La synchronisation automatique de la NAT est donc signalée en échec, ce qui est voulu ; il faut alors importer le PDF manuellement.
- Les mises en situation officielles ne sont pas publiques : les exercices reconstitués approchent le format sans le reproduire.
- Le rattachement aux notions est heuristique.
- **Biais de longueur des QCM** : au 07/11/2026, la bonne réponse est strictement la plus longue dans **61 % des QCM** (317/516), ce qui peut permettre de deviner. Le taux est affiché par `npm run validate` ; objectif : moins de 40 %, en allongeant ou précisant les distracteurs. C'est la priorité de relecture des contenus.
- Application mono-utilisateur, sans authentification : outil personnel local. La modération des contributions n'est possible que depuis `localhost`.
