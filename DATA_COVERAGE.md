# DATA_COVERAGE — inventaire et couverture des questions

_Généré automatiquement par `npm run coverage:report` le 2026-11-07 (inventaire du 2026-11-07)._

## 1. Listes officielles importées

| Mention | Lignes extraites | Questions uniques | Doublons internes | Dernière extraction | Document |
|---|---:|---:|---|---|---|
| CR | 209 | 209 | — | 2026-11-07 | https://formation-civique.interieur.gouv.fr/examen-civique/liste-officielle-des-questions-de-connaissance-cr/ |
| CSP | 191 | 190 | Pour qui l'école est-elle obligatoire ? | 2026-11-07 | https://formation-civique.interieur.gouv.fr/examen-civique/liste-officielle-des-questions-de-connaissance-csp/ |
| NAT | 244 | 243 | Qui peut se présenter aux élections présidentielles ? | 2026-11-07 | https://www.immigration.interieur.gouv.fr/sites/dgef/files/medias/documents/2026-01/examen-civique-naturalisation-questions-de-connaissance-20251212.pdf |

**Questions officielles uniques, toutes mentions : 516.**

## 2. Questions communes entre mentions

| Combinaison | Questions |
|---|---:|
| NAT | 150 |
| CR | 124 |
| CSP | 120 |
| CR + NAT | 52 |
| CSP + NAT | 37 |
| CR + CSP | 29 |
| CR + CSP + NAT | 4 |

Le rapprochement se fait sur une clé normalisée (casse, accents, ponctuation et espaces ignorés). Deux questions proches mais formulées différemment (ex. « Quelle est la devise de la France ? » / « Quelle est la devise de la République française ? ») restent distinctes, comme dans les listes officielles.

## 3. Répartition par mention et par thème (questions uniques)

| Thème | CR | CSP | NAT |
|---|---:|---:|---:|
| Principes et valeurs de la République | 40 | 37 | 35 |
| Système institutionnel et politique | 50 | 46 | 53 |
| Droits et devoirs | 38 | 30 | 36 |
| Histoire, géographie et culture | 49 | 47 | 76 |
| Vivre dans la société française | 32 | 30 | 43 |

Remarque : « Que dit l'article 1er de la Constitution française ? » est classée en *Principes et valeurs* dans la liste CR et en *Droits et devoirs* dans la liste NAT ; chaque mention conserve son classement.

## 4. Répartition par notion de l'arrêté (questions de connaissance)

| Notion | CR | CSP | NAT |
|---|---:|---:|---:|
| Devise et symboles de la République | 25 | 29 | 20 |
| Laïcité | 15 | 8 | 15 |
| Démocratie et droit de vote | 14 | 20 | 13 |
| Organisation de la République française | 21 | 19 | 27 |
| Institutions européennes | 15 | 7 | 14 |
| Droits fondamentaux | 17 | 16 | 18 |
| Obligations et devoirs des personnes résidant en France | 21 | 14 | 18 |
| Principales périodes et personnages historiques | 18 | 17 | 27 |
| Territoires et géographie | 18 | 15 | 25 |
| Patrimoine français | 13 | 15 | 24 |
| S'installer et résider en France | 7 | 4 | 10 |
| L'accès aux soins | 5 | 11 | 9 |
| Travailler en France | 7 | 8 | 11 |
| Autorité parentale et système éducatif | 13 | 8 | 13 |

Le rattachement à une notion est déduit (fiche de référence, mots-clés) : les listes officielles ne publient pas la notion de chaque question.

## 5. Couverture des QCM rédigés

| | Questions | QCM rédigés | Vérifiés | À confirmer | Non vérifiés |
|---|---:|---:|---:|---:|---:|
| CR | 209 | 209 | 200 | 9 | 0 |
| CSP | 190 | 190 | 185 | 5 | 0 |
| NAT | 243 | 243 | 224 | 19 | 0 |
| **Total unique** | 516 | 516 | 489 | 27 | 0 |

Mises en situation reconstituées (non officielles) : **60** (30 en Principes et valeurs, 30 en Droits et devoirs), dont 6 à confirmer.

## 6. Réponses à confirmer (exclues des examens blancs)

- `q_2a0e584d64` — À quel âge est la majorité numérique en France ? → réponse retenue : « 15 ans »
- `q_2fbb799364` — Dans lequel de ces endroits est-on autorisé à fumer ? → réponse retenue : « À son domicile privé »
- `q_7eae7fd77b` — Qu'est-ce que la citoyenneté numérique ? → réponse retenue : « L'usage responsable et respectueux d'internet et des réseaux sociaux, en connaissant ses droits et devoirs en ligne »
- `q_12f8a62d3c` — Lequel de ces personnages a un lien avec la République française ? → réponse retenue : « Marianne »
- `q_6f349dc00d` — Lequel de ces départements de France est le plus touristique ? → réponse retenue : « Paris »
- `q_0db8641d73` — Quel est le classement de la langue française parmi les langues les plus parlées dans le monde ? → réponse retenue : « 5e langue la plus parlée au monde »
- `q_f8a9c40d7d` — Lequel de ces personnages historiques est français ? → réponse retenue : « Jeanne d'Arc »
- `q_c26618bedd` — Qui était Jean de la Fontaine ? → réponse retenue : « Un écrivain du XVIIe siècle, auteur de fables »
- `q_86b31a2f83` — Dans quelle ville les rois de France étaient-ils couronnés ? → réponse retenue : « Reims »
- `q_cd42171dd3` — Quel célèbre philosophe des Lumières a dénoncé l'esclavage ? → réponse retenue : « Montesquieu »
- `q_74240eb08a` — Qui était Marie Curie ? → réponse retenue : « Une scientifique, deux fois prix Nobel (physique et chimie) »
- `q_10c15856dc` — Où peut-on voir des peintures préhistoriques en France ? → réponse retenue : « Dans la grotte de Lascaux (Dordogne) »
- `q_c7a38faae9` — Quel est le principal port maritime de France ? → réponse retenue : « Marseille-Fos »
- `q_b0f09d159c` — L'inscription sur les listes électorales est : → réponse retenue : « Obligatoire selon le Code électoral, mais aucune sanction n'est prévue »
- `q_79fa7371cf` — En France, il est possible pour l'État de financer : → réponse retenue : « L'entretien des édifices religieux construits avant 1905 dont il est propriétaire »
- `q_a96ea23562` — Quel jour célèbre-t-on officiellement la laïcité en France ? → réponse retenue : « Le 9 décembre »
- `q_e48d2c6ca2` — Quelles sont les affaires traitées par le conseil de prud'hommes ? → réponse retenue : « Les litiges entre un salarié et son employeur liés au contrat de travail »
- `q_39b690ce75` — Quelle est la mission de France Travail ? → réponse retenue : « Accompagner les demandeurs d'emploi, les aider à trouver un travail et verser les allocations chômage »
- `q_22884d6b32` — Quelles sont les conditions pour toucher les allocations chômage ? → réponse retenue : « Avoir perdu involontairement son emploi, avoir suffisamment travaillé et être inscrit à France Travail »
- `q_9373fe0546` — À l'école, il est interdit aux parents de : → réponse retenue : « Menacer, insulter ou agresser un membre du personnel »
- `q_a32de0eb03` — Quel motif d'absence est accepté par l'école ? → réponse retenue : « La maladie de l'enfant »
- `q_10389ea3c5` — Des parents ne respectent pas l'obligation d'instruction pour leurs enfants. Quelle sanction maximale risquent-ils ? → réponse retenue : « Une amende et une peine de prison »
- `q_40b492ee0a` — Que doit faire un employeur pour fixer un salaire ? → réponse retenue : « Respecter au minimum le SMIC (ou le salaire minimum de la convention collective) »
- `q_2ef72747f7` — Qu'est-ce que le SMIC ? → réponse retenue : « Le salaire minimum interprofessionnel de croissance (salaire horaire minimum légal) »
- `q_659d73181b` — Une personne étrangère en situation régulière peut créer son entreprise : → réponse retenue : « Oui, si son titre de séjour l'y autorise »
- `q_ab2d88524b` — Quelle action peut réaliser le locataire d'un logement sans l'autorisation du propriétaire ? → réponse retenue : « Repeindre les murs ou changer le papier peint »
- `q_c077e8f4fa` — Depuis le 1er juillet 2021, quelle est la durée du congé paternité ? → réponse retenue : « 25 jours calendaires (28 jours avec les 3 jours de congé de naissance) »
- `s_d10` — Ali trouve un portefeuille contenant de l'argent et une carte d'identité dans la rue. Que doit-il faire ? → réponse retenue : « Le déposer au commissariat, à la gendarmerie ou au service des objets trouvés de la mairie »
- `s_d27` — Un propriétaire veut expulser son locataire en changeant lui-même les serrures pendant son absence. Est-ce légal ? → réponse retenue : « Non, seul un juge peut ordonner une expulsion, exécutée par un commissaire de justice »
- `s_d28` — Lors d'un contrôle d'identité, une personne de nationalité étrangère n'a pas son titre de séjour sur elle. Quelle attitude est la plus adaptée ? → réponse retenue : « Rester calme, donner son identité et indiquer où se trouve le document, sans mentir »
- `s_p17` — Lors d'une sortie scolaire au musée, un parent accompagnateur porte un foulard. La maîtresse peut-elle le lui interdire au seul motif de la laïcité ? → réponse retenue : « Non, les parents accompagnateurs ne sont pas soumis à la neutralité des agents publics »
- `s_p20` — Une cantine scolaire publique ne propose pas de menu conforme aux prescriptions religieuses de certains élèves. Les parents exigent un menu religieux. Que dit la règle ? → réponse retenue : « La commune n'a pas l'obligation de proposer des menus religieux ; elle peut proposer des menus de substitution si elle le souhaite »
- `s_p30` — Un club sportif municipal réserve certains créneaux de piscine aux seules femmes d'une communauté religieuse, à leur demande. Quelle réponse est la plus conforme aux principes républicains ? → réponse retenue : « Un service public ne doit pas organiser des créneaux réservés selon l'appartenance religieuse »

## 7. Questions sans QCM rédigé

Aucune : 100 % des questions officielles uniques disposent d'un QCM.
