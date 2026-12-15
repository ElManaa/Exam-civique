# RESEARCH_REPORT — collecte des questions de l'examen civique

Date de la recherche et de toutes les vérifications : **7 novembre 2026**.
Détail chiffré et toujours à jour : [`DATA_COVERAGE.md`](DATA_COVERAGE.md) (généré par script). Références : [`SOURCES.md`](SOURCES.md).

## 1. Résultat principal

| Mention | Chiffre de départ annoncé | Lignes officielles extraites | Questions uniques | Écart expliqué |
|---|---:|---:|---:|---|
| Carte de résident (CR) | 209 | **209** | **209** | aucun |
| Carte de séjour pluriannuelle (CSP) | 191 | **191** | **190** | 1 question figure deux fois (« Pour qui l'école est-elle obligatoire ? » / « …est elle… ») |
| Naturalisation (NAT) | 258 | **244** | **243** | le PDF contient 244 lignes renseignées, **14 lignes de tableau vides** (244 + 14 = 258) et une cellule ne contenant que « ? » ; 1 question est en double (« Qui peut se présenter aux élections présidentielles ? ») |
| **Toutes mentions** | — | 644 | **516 questions uniques** | 122 questions sont communes à au moins deux mentions, dont 4 aux trois |

- **100 % des questions de connaissance publiées** pour les trois mentions sont importées, avec leur **libellé exact** (seuls les espaces multiples et retours à la ligne internes au PDF sont normalisés).
- **516 / 516** questions disposent d'un QCM rédigé : 4 propositions, une seule bonne réponse, explication, astuce mémoire, piège et référence.
- **489** réponses sont **vérifiées** et **27** sont **à confirmer** (données évolutives, formulations ambiguës, source secondaire). Les questions à confirmer restent visibles à l'entraînement, avec un avertissement, mais elles sont exclues des examens blancs.
- **60 mises en situation reconstituées** (30 en Principes et valeurs, 30 en Droits et devoirs) sont signalées partout comme **non officielles**.

Selon un résumé de résultats de recherche, le site Kit Civique annonce 214 questions pour la CR et 196 pour la CSP. Ces chiffres ne correspondent pas aux pages officielles consultées le 7 novembre 2026. Il peut s'agir d'une version antérieure des listes ou d'un autre mode de comptage : je n'ai pas pu le vérifier.

## 2. Méthode de collecte

1. **CR et CSP** : les pages HTML officielles de formation-civique.interieur.gouv.fr sont téléchargées puis analysées. La structure est `<p><b>Thème :</b></p><ul><li>question</li>…</ul>`. Chaque page sert de copie de référence, datée et identifiée par son empreinte SHA-256, dans `data/sources/snapshots/`.
2. **NAT** : la page de la DGEF (publiée le 12 janvier 2026) renvoie vers un PDF de 11 pages daté du 12 décembre 2025. La page HTML est protégée par Cloudflare : elle a été consultée avec un navigateur. Le PDF a été téléchargé directement. Deux extracteurs indépendants ont été comparés :
   - pdfjs-dist, utilisé par le pipeline du projet ;
   - pdfplumber, qui lit la structure du tableau.

   Ils donnent les **mêmes 244 lignes**. Seules différences : 3 espaces typographiques avant « ? » (par exemple « européenne? » contre « européenne ? »). Ces espaces sont ambigus dans le PDF et sans effet sur le rapprochement.
3. **Rapprochement entre mentions** : la comparaison se fait sur une clé normalisée qui ignore la casse, les accents, la ponctuation et les espaces. Les variantes réellement différentes restent des questions distinctes, comme dans les listes officielles.
4. **Référentiel** : l'arrêté du 10 octobre 2025 a été lu sur Légifrance (article 3 et annexes I à III). Il fixe la répartition des questions par thème et par notion, et le référentiel de connaissances.
5. **Corpus de vérification** : les **227 fiches officielles** de formation civique (5 thèmes, 23 rubriques) ont été extraites dans `data/sources/fiches-officielles.json`, sous Licence Ouverte. Elles servent de source pour les réponses et pour la section « Apprendre ».

## 3. Construction et validation des réponses

Les listes officielles ne publient ni les propositions ni les réponses. Pour chaque question :

- la bonne réponse est établie à partir des **fiches officielles**, de la **Constitution**, de la **DDHC**, des codes (Légifrance) et du **référentiel de l'arrêté**. Les faits sensibles ont été recherchés dans le corpus : nombre de régions, de communes, population 2025, langue française, ports, IVG, PMA, permis, cantine, travail des mineurs, numéros d'urgence, etc. ;
- les trois mauvaises réponses sont choisies pour être plausibles et **sans ambiguïté**. Quand deux réponses pourraient être défendues selon la source, la seconde **n'est volontairement pas proposée**. Exemples : 2002 (fiche officielle) contre 1999 pour l'euro ; 1962 contre 1965 pour l'élection au suffrage universel direct ; Montesquieu, sans proposer Voltaire ;
- les contrôles automatiques (`npm run validate`, tests) vérifient pour chaque question :
  - 4 propositions distinctes et une seule correcte ;
  - une explication et une astuce spécifique ;
  - une référence existante ;
  - l'absence de doublon et la correspondance avec l'inventaire officiel ;
- **aucune réponse n'est publiée sur la seule foi d'un modèle d'IA** : chaque QCM renvoie à une fiche officielle ou à un texte de loi. Les cas où cette vérification reste incomplète sont marqués `needs_review`.

### Décisions notables

| Sujet | Décision | Motif |
|---|---|---|
| Rang du français dans le monde | « 5e langue mondiale » ; « 4e » non proposée | Le référentiel de l'arrêté (321 millions, 5e) contredit la fiche officielle (396 millions, 4e). Le référentiel sert de cadre aux questions. Marquée à confirmer. |
| Nombre de francophones | « Plus de 300 millions » | Réponse compatible avec les deux sources (321 et 396 millions). |
| Communes | « Environ 35 000 » | La fiche officielle indique « plus de 35 000 », l'INSEE environ 34 900. On retient l'ordre de grandeur. |
| Euro | 2002 | Date de la fiche officielle et du référentiel (« naissance de l'euro (2002) »). 1999 n'est pas proposé. |
| Inscription sur les listes électorales | « Obligatoire, sans sanction » | Article L9 du Code électoral. Marquée à confirmer : la formulation officielle attendue est inconnue. |
| Principal port | Marseille-Fos | Premier port par tonnage ; Le Havre est premier pour les conteneurs. Marquée à confirmer. |
| Majorité numérique | 15 ans | Loi du 7 juillet 2023, dont l'application reste partielle. Marquée à confirmer. |
| Congé paternité | 25 jours (28 avec la naissance) | Réforme du 1er juillet 2021, explicitement visée par la question. À surveiller en cas de nouvelle réforme. |

## 4. Contradictions détectées

1. **Rang et nombre de francophones** : la fiche officielle dit 4e langue et 396 millions ; l'annexe I de l'arrêté dit 5e langue et 321 millions.
2. **Population urbaine** : la fiche indique que 81 % de la population vit en ville ; le référentiel indique que 9 personnes sur 10 vivent dans des aires urbaines. Les deux définitions sont différentes et compatibles.
3. **Thème d'une même question** : l'article 1er de la Constitution est classé en Principes dans la liste CR et en Droits et devoirs dans la liste NAT. Chaque mention garde son classement.
4. **Thème le plus difficile** : deux plateformes privées affirment des résultats opposés. Aucune donnée officielle n'était publiée à la date de vérification.
5. **Chiffres de questions** annoncés par des sites tiers (214 CR, 196 CSP) : ils ne correspondent pas aux sources officielles du jour.

## 5. Questions manquantes ou invérifiables

- **Aucune question de connaissance officielle n'est manquante.**
- **Mises en situation officielles** : elles ne sont pas publiées. Elles sont donc **absentes par nature**. La plateforme ne prétend pas en détenir la banque.
- **Lignes vides du PDF NAT** : 14 lignes vides et 1 cellule « ? ». Il pourrait s'agir de questions retirées avant publication : ce n'est pas vérifiable, et rien n'est inventé pour les remplacer.
- **Synchronisation automatique du PDF NAT** : le serveur répond **403** (protection anti-robot) au client de synchronisation. Le pipeline le signale comme « échec » et conserve la version précédente. On peut fournir manuellement une copie (`--file NAT=…`), mais la protection n'est pas contournée.

## 6. Recherche communautaire

| Source | Résultat |
|---|---|
| Forum France Accueil (message du 20/01/2026) | 1 témoignage NAT : structure 28 + 12 confirmée, score 38/40. Aucune question précise. Message associé à une offre commerciale. |
| FrenchCitizen (article du 07/01/2026) | 1 témoignage NAT anonyme. Il cite une mise en situation (trouble de voisinage) et des thèmes : mandats, Libération de Paris, loi de 1905, Pyrénées, Rennes, peintres. |
| Plateformes privées (statistiques d'entraînement) | Données internes contradictoires et non vérifiables. |
| Reddit | Aucun fil pertinent trouvé par la recherche web du 7 novembre 2026 : **non exploré plus en détail**. |
| Facebook (groupes) | **Non consulté** : les groupes nécessitent une connexion. Aucun contrôle d'accès n'a été contourné. |
| YouTube | **Non consulté** dans cette session. |

Ces témoignages sont rangés dans la catégorie **« information communautaire non vérifiée »** (`data/community/testimonies.json`). Ils ont guidé une seule mise en situation (`s_d05`, marquée `inspire-temoignage`) et ne sont jamais présentés comme officiels. La recherche communautaire reste **incomplète** : il faudra la poursuivre, en respectant les conditions des plateformes.

## 7. Questions reconstituées pour l'entraînement

Les 60 mises en situation (`data/scenarios/`) ont été rédigées à partir des notions du référentiel :

- **laïcité** : agents, usagers, école, entreprise, espace public, prosélytisme, blasphème ;
- **égalité et discriminations** ;
- **fraternité et engagement** ;
- **droits fondamentaux** ;
- **obligations** : impôts, juré, environnement, code de la route, alcool ;
- **violences et témoins**, **protection de l'enfance**, **traite des êtres humains**.

Elles portent le type `practice_scenario` et un identifiant `s_…`. Leur source est indiquée comme « Exercice rédigé pour l'entraînement… — non officiel ». Six d'entre elles, dont la réponse relève d'une interprétation, sont marquées à confirmer.
