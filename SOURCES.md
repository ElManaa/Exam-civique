# SOURCES — références et dates de vérification

Toutes les sources ci-dessous ont été consultées le **7 novembre 2026**. L'état courant de chaque source (date de dernière extraction réussie, empreinte du document) est visible dans l'application, page **Sources**, et dans `data/official/lists/*.json`.

## Sources officielles primaires

| Source | URL | Utilisation | Accès le 07/11/2026 |
|---|---|---|---|
| Liste officielle des questions de connaissance — CR | https://formation-civique.interieur.gouv.fr/examen-civique/liste-officielle-des-questions-de-connaissance-cr/ | 209 questions (import automatique) | ✅ HTTP 200 |
| Liste officielle des questions de connaissance — CSP | https://formation-civique.interieur.gouv.fr/examen-civique/liste-officielle-des-questions-de-connaissance-csp/ | 191 questions (import automatique) | ✅ HTTP 200 |
| Questions de connaissance — Nationalité française (DGEF, publié le 12/01/2026) | https://www.immigration.interieur.gouv.fr/documentation/guides-textes-et-brochures/questions-de-connaissance-pour-lexamen-civique-nationalite-francaise.html | Page de référence NAT | ⚠️ 403 pour les clients automatiques (Cloudflare) ; consultée via un navigateur |
| PDF « examen-civique-naturalisation-questions-de-connaissance-20251212.pdf » | https://www.immigration.interieur.gouv.fr/sites/dgef/files/medias/documents/2026-01/examen-civique-naturalisation-questions-de-connaissance-20251212.pdf | 244 lignes / 243 questions uniques | ✅ téléchargé ; ⚠️ 403 pour le client de synchronisation |
| Informations générales sur l'examen civique | https://formation-civique.interieur.gouv.fr/examen-civique/informations-g%C3%A9n%C3%A9rales-sur-lexamen-civique/ | Format (40 questions, 45 min, 32/40), organismes agréés | ✅ |
| Fiches par thématiques (227 fiches) | https://formation-civique.interieur.gouv.fr/fiches-par-thematiques/ | Vérification des réponses, section « Apprendre » | ✅ |
| Arrêté du 10 octobre 2025 (programme, épreuves, organisation) | https://www.legifrance.gouv.fr/loda/id/JORFTEXT000052381620 | Répartition par thème et notion, référentiel (annexe I), règlement | ✅ via navigateur (403 pour curl) |
| Constitution du 4 octobre 1958 | https://www.legifrance.gouv.fr/loda/id/JORFTEXT000000571356 | Réponses institutionnelles (art. 1, 2, 3, 5, 6, 7, 8, 20, 21, 67, 68, 89) | référence |
| Codes électoral, pénal, du travail, de la route, de la santé publique | https://www.legifrance.gouv.fr/ (identifiants dans `data/content/references.json`) | Réponses « droits et devoirs » / « vivre en France » | référence |
| Service-Public.fr | https://www.service-public.gouv.fr/ | Lien de référence pour les démarches (pages détaillées non ouvertes dans cette session) | référence |
| Vie-publique.fr | https://www.vie-publique.fr/ | Lien de référence (non ouvert dans cette session) | référence |
| data.gouv.fr | https://www.data.gouv.fr/ | **Non consulté** dans cette session (recherche d'un éventuel jeu de données à faire) | — |

**Licence** : les contenus de formation-civique.interieur.gouv.fr sont publiés sous [Licence Ouverte Etalab](https://github.com/etalab/licence-ouverte/blob/master/LO.md) (lien en pied de page du site). Les textes législatifs sont publics. La plateforme cite systématiquement la source et n'est **pas affiliée** à l'État.

## Sources secondaires (non officielles)

| Source | URL | Date | Fiabilité | Usage |
|---|---|---|---|---|
| Forum France Accueil — « Retour d'expérience examen Civique 2026 » | https://forum.franceaccueil.com/t/retour-dexperience-examen-civique-2026/114 | 20/01/2026 | Faible (message unique, lien promotionnel) | Témoignage communautaire |
| FrenchCitizen — témoignage et guide naturalisation 2026 | https://www.frenchcitizen.fr/blog/reussir-lexamen-civique-naturalisation-2026-temoignage-et-guide-pratique/ | 07/01/2026 | Faible (anonyme, site commercial) | Témoignage ; inspiration de la mise en situation `s_d05` |
| Examen-civique-france.fr — statistiques de plateforme | https://examen-civique-france.fr/blog/examen-civique-taux-reussite-2026/ | non datée (vue dans un résumé de résultats de recherche) | Faible (données internes) | Contradiction signalée |
| Kit Civique — chiffres de questions | https://www.kitcivique.fr/questions | vue dans un résumé de résultats de recherche, page non ouverte | Faible | Écart de comptage signalé (214 / 196) |

Ces sources ne sont **jamais** présentées comme officielles ; aucune question n'en a été tirée.

## Vérification des liens de référence (07/11/2026)

`npm run sync:official -- --check-links` : service-public.gouv.fr, francetravail.fr, europa.eu, vie-publique.fr et formation-civique répondent 200. Légifrance (Constitution, arrêté, codes électoral, pénal, de la santé publique, de la route, du travail) et education.gouv.fr répondent **403 aux clients automatiques** ; ces 8 liens ont été **ouverts manuellement dans un navigateur** et mènent bien au texte attendu.

## Copies locales

- `data/sources/snapshots/` : copies brutes datées des documents officiels (HTML, PDF) ;
- `data/sources/fiches-officielles.json` : texte des 227 fiches (extrait le 07/11/2026) ;
- `data/official/history/` : rapports de chaque synchronisation (JSON + Markdown), y compris les échecs.
