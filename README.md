# Civique Prépa — préparation à l'examen civique (CR, CSP, Naturalisation)

Outil **personnel et local** pour préparer l'examen civique français. Il couvre **100 % des questions de connaissance officiellement publiées** :

- 209 questions pour la carte de résident ;
- 191 lignes (190 questions uniques) pour la carte de séjour pluriannuelle ;
- 244 lignes (243 questions uniques) pour la naturalisation ;
- soit **516 questions uniques**.

Chaque question est proposée en QCM avec correction, explication, astuce mémoire, piège à éviter et source. L'application propose aussi des examens blancs conformes à l'arrêté du 10 octobre 2025, une révision intelligente (répétition espacée), des fiches officielles, des statistiques et un pipeline de mise à jour.

> ⚠️ Ce site **n'est pas affilié à l'État**. Les listes de questions viennent des publications officielles. Les propositions de réponses, les explications et les **mises en situation (reconstituées, non officielles)** ont été rédigées pour l'entraînement et sont sourcées.

## Installation

Prérequis : **Node.js 20 ou plus** (testé avec Node 24) et npm. Aucun compte cloud n'est nécessaire.

```bash
npm install
```

```bash
npm run setup
```

`npm run setup` valide les contenus puis crée la base `data/db/civique.sqlite`.

```bash
npm run build
```

```bash
npm start
```

Ouvrez ensuite http://localhost:3000. Pour le développement, utilisez `npm run dev`.

> Sous Windows avec npm ≥ 11, si `better-sqlite3` signale un module natif manquant, autorisez son script d'installation (`npm install-scripts approve better-sqlite3`) puis relancez `npm install`.

## Utilisation

| Page | Contenu |
|---|---|
| **Accueil** | Mention choisie (carte de résident par défaut ; sélecteur en haut à droite), couverture de la banque officielle, réussite, questions maîtrisées, fragiles ou non vues, indicateur de préparation, stratégie du jour, activité |
| **S'entraîner** | Entraînement libre (A), révision intelligente, erreurs, questions difficiles (D), mises en situation, révision rapide de 5, 10, 20 ou 40 questions (E), confiance déclarée |
| **Toutes les questions** | Parcours de toute la liste officielle avec reprise automatique (B), liste filtrable par thème, statut ou recherche |
| **Examen blanc** | 40 questions, 45 minutes, 32/40, répartition réglementaire, grille de navigation, questions marquées, fin automatique, corrections, points faibles (C) |
| **Apprendre** | 227 fiches officielles avec mini-QCM, frise chronologique interactive, comparatif des institutions, laïcité en pratique, Union européenne |
| **Statistiques** | Réussite globale, par thème, par notion, en première tentative, sur les questions jamais vues ; temps moyen ; progression |
| **Retours de candidats** | Témoignages publics classés par fiabilité, formulaire anonyme modéré |
| **Sources** | Sources, dates, historique des synchronisations, réponses à confirmer, questions retirées |

Les statistiques sont **propres à chaque mention**. La maîtrise d'une question commune à plusieurs mentions est **partagée**.

## Commandes

| Commande | Rôle |
|---|---|
| `npm run sync:official` | Interroge les sources officielles, extrait les questions, compare avec la version précédente, écrit le rapport (`data/official/history/`) |
| `npm run sync:official -- --use-snapshot=NAT` | Même chose, en utilisant la copie locale du PDF NAT (le serveur refuse les clients automatiques) |
| `npm run sync:official -- --file NAT=C:\chemin\liste.pdf` | Importe un PDF téléchargé manuellement depuis la page officielle |
| `npm run sync:official -- --check-links` | Vérifie aussi les liens de référence |
| `npm run validate` | Contrôle qualité de tous les QCM (bloquant en cas d'erreur) |
| `npm run db:seed` | Met à jour la base sans toucher à la progression |
| `npm run coverage:report` | Régénère `DATA_COVERAGE.md` |
| `npm test` | Tests unitaires et d'intégration (Vitest) |
| `npm run test:e2e` | Scénarios de bout en bout (Playwright, sur Microsoft Edge ; `PW_CHANNEL=chrome` pour Chrome) |

## Maintenance

### Mise à jour hebdomadaire

- **GitHub Actions** : `.github/workflows/sync-official.yml` s'exécute chaque lundi. Il synchronise, valide, teste et **ouvre une pull request** à relire.
- **Windows (local)** : dans le Planificateur de tâches, créez une tâche hebdomadaire qui exécute :

  ```
  cmd /c "cd /d C:\chemin\Civique && npm run sync:official -- --use-snapshot=NAT && npm run db:seed && npm run coverage:report"
  ```

Une source inaccessible est **toujours** signalée comme un échec : elle n'est jamais présentée comme à jour.

### Quand une liste officielle change

1. Lancez `npm run sync:official` et lisez le rapport (ajouts, retraits, modifications).
2. Pour chaque **nouvelle question**, ajoutez son QCM dans `data/content/<thème>.json`. L'identifiant figure dans le rapport, section « Questions sans contenu validé ». Une question sans QCM n'est jamais proposée.
3. Pour chaque **question modifiée**, relisez le QCM puis retirez l'entrée correspondante de `data/official/review-flags.json`.
4. Lancez `npm run validate`, puis `npm run db:seed`, puis `npm test`.

### Format d'un QCM (`data/content/*.json`)

```json
{"id":"q_…","a":"bonne réponse","w":["faux 1","faux 2","faux 3"],"e":"Pourquoi ? (2 à 4 phrases)","m":"astuce mémoire spécifique","p":"piège à éviter","r":"slug-de-fiche-officielle ou clé de references.json","d":"easy|medium|hard","c":"verified|needs_review"}
```

## Documentation

- [`RESEARCH_REPORT.md`](RESEARCH_REPORT.md) — collecte, écarts, contradictions, décisions
- [`DATA_COVERAGE.md`](DATA_COVERAGE.md) — inventaire et couverture (généré)
- [`SOURCES.md`](SOURCES.md) — références et dates de vérification
- [`ARCHITECTURE.md`](ARCHITECTURE.md) — architecture, schéma, algorithmes, limites

## Mise en ligne (Railway)

Le site public stocke **toute la progression dans le navigateur du visiteur** (localStorage) : aucun compte, aucune donnée utilisateur côté serveur. Le contenu (questions, corrections) est généré en pages et JSON statiques au build.

- Configuration : `railway.json` (build `npm run build` = import de la base + `next build`, démarrage `npm start`, healthcheck `/api/health`).
- Déploiement : `railway up --service web` (ou connexion du dépôt GitHub dans Railway).

| Variable | Rôle |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | URL publique (canonicals, sitemap) — à changer après l'achat du domaine, puis redéployer |
| `NEXT_PUBLIC_SITE_NAME` | Nom affiché dans les titres |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Code de vérification Google Search Console (balise meta) |
| `NEXT_PUBLIC_ADSENSE_CLIENT` | Identifiant éditeur AdSense (`ca-pub-…`) ; vide = aucune publicité, aucun cookie |
| `NEXT_PUBLIC_ADSENSE_SLOT_INARTICLE`, `NEXT_PUBLIC_ADSENSE_SLOT_FOOTER` | Blocs d'annonces AdSense |
| `LEGAL_EDITOR_NAME`, `LEGAL_EDITOR_CONTACT`, `LEGAL_PUBLICATION_DIRECTOR` | Mentions légales (LCEN) |
| `NPM_CONFIG_INCLUDE=dev` | Installe les outils de build même si `NODE_ENV=production` |

Les variables `NEXT_PUBLIC_*` sont intégrées au build : tout changement nécessite un redéploiement.
