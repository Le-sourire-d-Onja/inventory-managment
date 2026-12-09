# Exercice annuel : séparer les saisons de gestion

Status: ready-for-agent

## Problem Statement

L'application n'a aucune notion d'année de gestion. Tout s'accumule : les
**Donations**, les **Demandes**, les **Contenants** et le **Stock** d'une saison
restent mêlés à ceux de la saison suivante, indéfiniment.

Concrètement, à la fin d'une campagne, les données distribuées continuent
d'encombrer les vues de travail, et rien ne permet de repartir proprement sur la
campagne suivante. Le seul signe d'année existant est le préfixe des numéros de
**Contenant**, calculé à partir de l'année calendaire du serveur : des
**Contenants** saisis en décembre 2026 pour un envoi de 2027 sortent donc en
`26xxxx`, alors qu'ils appartiennent à la campagne 2027. Inversement, une
**Demande** ou une **Donation** ne porte aucune année, et une **Donation** de
2027 peut silencieusement alimenter le **Stock** d'une **Demande** de 2026.

L'utilisateur a besoin de séparer les campagnes, de travailler par défaut sur la
campagne en cours, de consulter et terminer une campagne passée, et de passer à
la suivante en un geste explicite, sans jamais mélanger les stocks de deux
campagnes.

## Solution

Introduire un **Exercice** : une entité explicite, identifiée par une année sur
quatre chiffres (par exemple `2027`), à laquelle sont rattachés les **Donations**,
les **Demandes** et les **Contenants**. Les **Associations** et les **Types
d'article** restent communs à tous les **Exercices**.

- Le premier **Exercice**, `2026`, est créé au déploiement et récupère toutes les
  données existantes.
- L'**Exercice courant** est celui du libellé le plus élevé. Il est affiché par
  défaut. Un **Exercice** antérieur reste consultable et modifiable, mais ne
  redevient jamais courant.
- Un sélecteur d'année dans la barre latérale permet de choisir l'**Exercice**
  affiché. La sélection vit dans l'adresse de la page, avec l'**Exercice**
  courant par défaut.
- Toutes les vues opérationnelles sont strictement filtrées par **Exercice** :
  listes, tableau de bord, **Stocks**, exports. Les **Associations** et **Types
  d'article** restent visibles partout, mais leurs chiffres suivent la sélection.
- Une page réglages contient une zone de danger avec le bouton « Passer à
  l'exercice suivant ». Il crée l'**Exercice** dont le libellé vaut le courant
  plus un, affiche un récapitulatif de ce qui reste derrière, puis bascule sur le
  nouvel **Exercice**. Aucune donnée n'est déplacée.
- Le reliquat — **Contenants** non distribués et **Stock** restant — reste dans
  l'**Exercice** précédent. Rien n'est reporté automatiquement. Les marchandises
  physiques destinées à la campagne suivante sont ressaisies comme **Donation**
  du nouvel **Exercice**.
- Les numéros de **Contenant** utilisent le code de l'**Exercice** (les deux
  derniers chiffres du libellé), et non plus l'année calendaire.
- Un **Contenant** ne peut être rattaché qu'à une **Demande** du même
  **Exercice**. Aucun objet ne change d'**Exercice** après sa création.
- Supprimer une **Association** est bloqué tant qu'elle porte des **Demandes**,
  toutes années confondues, pour ne jamais effacer l'historique d'un autre
  **Exercice** depuis la vue courante.

## User Stories

1. En tant que gestionnaire, je veux voir l'**Exercice** courant sélectionné par
   défaut, afin de commencer directement sur la bonne campagne.
2. En tant que gestionnaire, je veux choisir un autre **Exercice** dans la barre
   latérale, afin de consulter ou de terminer une campagne passée.
3. En tant que gestionnaire, je veux que mon choix d'**Exercice** survive au
   rafraîchissement et à un lien partagé, afin de rouvrir exactement la même vue.
4. En tant que gestionnaire, je veux que la navigation entre les pages conserve
   l'**Exercice** choisi, afin de ne pas y revenir à chaque clic.
5. En tant que gestionnaire, je veux que la liste des **Donations** ne montre que
   l'**Exercice** sélectionné, afin que les saisies des autres années ne
   polluent pas ma vue.
6. En tant que gestionnaire, je veux que la liste des **Demandes** ne montre que
   l'**Exercice** sélectionné, afin de suivre la campagne en cours.
7. En tant que gestionnaire, je veux que la liste des **Contenants** ne montre que
   l'**Exercice** sélectionné, afin de préparer l'envoi de la bonne campagne.
8. En tant que gestionnaire, je veux que la liste des **Contenants libres** ne
   propose que ceux de l'**Exercice** sélectionné, afin de ne pas rattacher un
   **Contenant** à une **Demande** d'une autre année.
9. En tant que gestionnaire, je veux que le **Stock** soit calculé par
   **Exercice**, afin qu'une **Donation** de 2027 ne puisse pas alimenter une
   **Demande** de 2026.
10. En tant que gestionnaire, je veux que le **Stock empoté** soit calculé par
    **Exercice**, afin que le tableau de bord reflète la campagne affichée.
11. En tant que gestionnaire, je veux que le tableau de bord ne montre que
    l'**Exercice** sélectionné, afin de lire des chiffres cohérents entre eux.
12. En tant que gestionnaire, je veux que chaque export ne contienne que
    l'**Exercice** sélectionné, afin de produire un document propre à une
    campagne.
13. En tant que gestionnaire, je veux que le nom du fichier exporté contienne
    l'année de l'**Exercice**, afin de retrouver le bon fichier sans l'ouvrir.
14. En tant que gestionnaire, je veux que les **Associations** restent communes à
    toutes les années, afin de ne pas ressaisir les partenaires.
15. En tant que gestionnaire, je veux que les **Types d'article** restent communs
    à toutes les années, afin de garder un catalogue unique.
16. En tant que gestionnaire, je veux que le nombre de **Demandes** d'une
    **Association** suive l'**Exercice** sélectionné, afin que ses chiffres
    correspondent à la campagne affichée.
17. En tant que gestionnaire, je veux que les quantités et valeurs affichées pour
    un **Type d'article** suivent l'**Exercice** sélectionné, afin de ne pas
    additionner deux campagnes.
18. En tant que gestionnaire, je veux qu'une **Donation** créée en consultant
    2026 soit automatiquement rattachée à 2026, afin de ne pas la classer dans la
    mauvaise année.
19. En tant que gestionnaire, je veux qu'une **Demande** créée en consultant 2026
    soit automatiquement rattachée à 2026, afin de garder la campagne cohérente.
20. En tant que gestionnaire, je veux qu'un **Contenant** créé en consultant 2026
    soit automatiquement rattaché à 2026, afin d'éviter toute dérive.
21. En tant que gestionnaire, je veux que les **Articles** d'une **Donation** et
    les **Contenus** d'un **Contenant** héritent de l'**Exercice** de leur
    parent, afin de ne jamais avoir à les taguer séparément.
22. En tant que gestionnaire, je veux qu'un **Contenant** ne puisse être rattaché
    qu'à une **Demande** du même **Exercice**, afin que les années ne se
    mélangent jamais.
23. En tant que gestionnaire, je veux qu'un **Exercice** passé reste entièrement
    modifiable, afin de pouvoir finir une distribution ou annuler un acte après
    être passé à l'année suivante.
24. En tant que gestionnaire, je veux qu'un **Exercice** passé ne puisse jamais
    redevenir courant, afin que « courant » reste sans ambiguïté.
25. En tant que gestionnaire, je veux qu'il n'existe pas d'option « toutes les
    années », afin de ne jamais mélanger les **Stocks** de deux campagnes.
26. En tant que gestionnaire, je veux une page réglages accessible depuis la
    barre latérale, afin de trouver le passage à l'année suivante à un endroit
    prévu pour les actions sensibles.
27. En tant que gestionnaire, je veux que le passage à l'année suivante soit dans
    une zone de danger, afin de ne pas le déclencher par erreur.
28. En tant que gestionnaire, je veux voir le libellé du prochain **Exercice**
    avant de confirmer, afin de savoir exactement quelle année sera créée.
29. En tant que gestionnaire, je veux voir le nombre de **Contenants** non
    distribués avant de confirmer, afin de savoir ce qui reste dans l'année que
    je quitte.
30. En tant que gestionnaire, je veux voir le **Stock** restant avant de
    confirmer, afin de mesurer le reliquat.
31. En tant que gestionnaire, je veux confirmer sans taper le libellé, afin que
    le geste reste rapide.
32. En tant que gestionnaire, je veux que le prochain libellé soit toujours le
    courant plus un, même si je clique en retard, afin qu'aucune année ne soit
    sautée.
33. En tant que gestionnaire, je veux être basculé sur le nouvel **Exercice**
    après confirmation, afin de commencer la saisie immédiatement.
34. En tant que gestionnaire, je veux que les données laissées derrière restent
    dans l'**Exercice** précédent, afin que rien ne soit déplacé à mon insu.
35. En tant que gestionnaire, je veux que le nouvel **Exercice** démarre avec un
    **Stock** à zéro, afin que deux campagnes ne partagent jamais leur inventaire.
36. En tant que gestionnaire, je veux ressaisir les marchandises physiques
    destinées à la campagne suivante comme une **Donation** du nouvel
    **Exercice**, afin que le **Stock** reste juste.
37. En tant que gestionnaire, je veux que les numéros de **Contenant** utilisent
    le code de l'**Exercice**, afin que des **Contenants** 2027 saisis en 2026
    sortent en `27xxxx`.
38. En tant que gestionnaire, je veux que la suppression d'une **Association**
    soit bloquée tant qu'elle porte une **Demande**, toutes années confondues,
    afin de ne pas effacer l'historique d'un autre **Exercice**.
39. En tant que gestionnaire, je veux qu'un **Exercice** ne puisse jamais être
    supprimé, afin de ne jamais perdre d'historique.
40. En tant que gestionnaire, je veux qu'un objet ne puisse pas changer
    d'**Exercice** après sa création, afin que les rattachements ne dérivent pas.
41. En tant que gestionnaire, je veux que les libellés d'**Exercice** soient
    uniques, afin qu'aucune année ne soit ambiguë.
42. En tant que gestionnaire, je veux que le déploiement place tout l'existant
    dans l'**Exercice** 2026, afin de ne rien perdre.
43. En tant que gestionnaire, je veux qu'une sélection d'année invalide retombe
    sur l'**Exercice** courant, afin de ne pas rester bloqué sur une page
    inutilisable.
44. En tant que gestionnaire, je veux que modifier ou supprimer un **Type
    d'article** garde le comportement actuel, afin que le catalogue reste
    cohérent entre les années.

## Implementation Decisions

- **Modèle** : un nouvel agrégat **Exercice** (nom de modèle `Exercise`, terme
  métier « Exercice ») avec un identifiant, un libellé sur quatre chiffres unique
  et une date de création. Pas de drapeau « courant » stocké : l'**Exercice**
  courant est celui du libellé le plus élevé. Le libellé n'est ni modifiable ni
  supprimable.
- **Rattachement** : `Donation`, `Demand` et `Container` reçoivent une clé
  étrangère non nulle vers `Exercise`. `Article` et `Content` n'en reçoivent pas
  et héritent de leur parent. `Association` et `ArticleType` restent globaux.
  Aucun rattachement de `Container` à `Demand` n'est possible entre deux
  **Exercices**.
- **Migration initiale** : créer la table des **Exercices**, insérer `2026`,
  ajouter les colonnes nullables, rattacher tout l'existant à `2026`, puis passer
  les colonnes en non nul. Les identifiants de **Contenant** existants sont
  conservés tels quels ; leur préfixe n'est plus la source de vérité, c'est la
  clé étrangère qui fait foi.
- **API exercices** : une route de liste renvoie l'**Exercice** courant et la
  liste triée du plus récent au plus ancien. Une route de passage à l'année
  suivante crée le libellé courant plus un. Elle reçoit le libellé attendu comme
  point de départ et refuse si l'**Exercice** courant a changé entre-temps, pour
  empêcher un double clic ou un onglet périmé de sauter une année. Pas de route
  de suppression, de renommage ni de changement d'**Exercice** courant.
- **Paramètre de portée** : toutes les routes de lecture existantes acceptent un
  paramètre d'**Exercice** (le libellé). Absent, il vaut l'**Exercice** courant.
  Un libellé inconnu est refusé. Cela couvre **Donations**, **Demandes**,
  **Contenants** (y compris le scope libre), **Stocks**, tableau de bord,
  **Associations**, **Types d'article** et tous les exports.
- **Écritures** : les créations de **Donation**, **Demande** et **Contenant**
  prennent l'**Exercice** de la sélection, courant par défaut. Les **Contenants**
  créés avec une **Demande** héritent de son **Exercice**. Les **Contenants**
  libres rattachés à une **Demande** doivent être du même **Exercice**. Toute
  tentative de changer l'**Exercice** d'un objet existant est refusée.
- **Numérotation** : le préfixe vient des deux derniers chiffres du libellé de
  l'**Exercice**, et la séquence repart par **Exercice**. Les identifiants de
  **Contenant** restent globalement uniques.
- **Stock** : le calcul devient strictement par **Exercice**. Le **Stock** est la
  somme des **Articles** des **Donations** de l'**Exercice** moins les
  **Contenus** des **Contenants** attribués du même **Exercice**. Le **Stock
  empoté** suit la même portée. Un **Type d'article** sans donnée dans l'année
  affiche zéro.
- **Exports** : chaque export est filtré par **Exercice**, y compris l'export
  d'une **Association**, et le nom du fichier contient le libellé.
- **Suppression d'une Association** : refusée dès qu'une **Demande** existe,
  toutes années confondues, avec un conflit explicite côté API. Le cascade actuel
  ne doit plus pouvoir traverser les **Exercices**.
- **Interface** : un sélecteur d'année en haut de la barre latérale, avec
  l'**Exercice** courant signalé. La sélection est portée par un paramètre
  d'adresse (`exercise`), par défaut l'**Exercice** courant. La navigation de la
  barre latérale propage ce paramètre. Une valeur inconnue retombe sur le courant.
- **Page réglages** : une page dédiée accessible depuis la barre latérale, avec
  une zone de danger. Le bouton affiche le libellé cible et un récapitulatif
  calculé sur l'**Exercice** courant : **Contenants** non distribués (Attribué et
  Empoté) et **Stock** restant. Confirmation simple, sans saisie. Après succès,
  bascule sur le nouvel **Exercice** et notification.
- **Isolation** : toutes les portées sont appliquées côté serveur, pas seulement
  dans l'interface, afin que les exports et les appels directs restent corrects.
- **Vocabulaire** : « Exercice » dans le domaine, l'interface et le glossaire ;
  `Exercise` comme nom de modèle, cohérent avec les autres modèles anglais du
  schéma.

## Testing Decisions

- **Couture unique** : les tests passent par les routes HTTP, comme tous les
  tests d'intégration existants. Aucun test ne descend dans les services ni dans
  les détails Prisma, sauf pour préparer les données. C'est la couture la plus
  haute disponible et elle couvre le contrat réellement consommé par
  l'interface.
- **Base réelle** : on garde la base Postgres de test dédiée, préparée par les
  migrations, avec remise à zéro avant chaque test. La remise à zéro doit
  inclure les **Exercices** et recréer l'**Exercice** 2026, sinon le courant
  serait absent.
- **Helpers** : les fabriques de **Donation**, **Demande** et **Contenant**
  prennent un **Exercice**, avec 2026 par défaut, pour que les tests existants
  restent lisibles. Un helper crée un **Exercice** arbitraire pour les scénarios
  multi-années.
- **Ce qui est testé** : la liste des **Exercices** et le courant ; le passage au
  suivant ; le refus d'un point de départ périmé, qui empêche de sauter une
  année ; le libellé courant plus un ; l'absence de suppression et de renommage ;
  le filtrage de chaque liste ; la portée du **Stock** et du **Stock empoté** ;
  le tag automatique à la création ; l'héritage des **Articles** et **Contenus** ;
  le refus de rattacher un **Contenant** à une **Demande** d'un autre
  **Exercice** ; la numérotation par **Exercice** ; le fait qu'un ancien
  **Exercice** reste modifiable ; la suppression d'une **Association** bloquée
  par une **Demande** d'une autre année ; le nom d'export contenant l'année.
- **Comportement externe uniquement** : on vérifie ce que l'API renvoie et
  accepte, pas la forme interne des requêtes. Un bon test raconte une histoire
  métier, par exemple « une donation de 2027 ne réduit pas le stock de 2026 ».
- **Antériorité** : s'inspirer des tests d'attribution de **Demande**, de
  **Stock**, de numérotation de **Contenant**, d'annulation et d'export déjà
  présents.
- **Interface** : pas de test de composant, faute d'outillage existant. Le
  sélecteur, la page réglages et le récapitulatif se vérifient à la main, comme
  le reste de l'interface.

## Out of Scope

- Le design visuel détaillé du sélecteur et de la page réglages.
- Le déplacement d'un objet d'un **Exercice** à un autre, y compris une reprise
  manuelle exceptionnelle de l'existant.
- Le report automatique du **Stock** ou des **Contenants** non distribués.
- Une vue globale ou comparative entre **Exercices**.
- La suppression, le renommage ou la réouverture d'un **Exercice**.
- Le gel ou l'archivage en lecture seule d'un **Exercice** passé.
- Des utilisateurs, rôles ou permissions par **Exercice**.
- Un journal d'audit des passages d'année.
- Un changement d'année automatique par date, tâche planifiée ou fuseau horaire.
- Le stockage des documents, qui reste attaché aux **Demandes** sans changement.
- Une modification du cycle de vie, de l'annulation ou du statut dérivé des
  **Contenants** et **Demandes**, qui restent inchangés à l'intérieur d'un
  **Exercice**.

## Further Notes

- Cette décision mérite un ADR : entité explicite plutôt qu'année déduite des
  dates, séparation stricte des **Stocks**, et reliquat laissé dans l'année
  précédente. Un futur lecteur se demandera pourquoi une **Donation** ne peut pas
  alimenter une **Demande** de l'année suivante.
- Le glossaire contient déjà **Exercice**, **Exercice courant** et **Passage à
  l'exercice suivant**.
- Les identifiants de **Contenant** existants peuvent porter un préfixe qui ne
  correspond pas à 2026. C'est accepté : après la migration, la clé étrangère
  fait foi et le préfixe n'est qu'un héritage lisible.
- Le test historique qui s'appuyait sur la date de création d'une **Demande**
  pour déduire l'année est remplacé par le rattachement explicite.
- Si le terrain réclame un jour une reprise de **Stock** entre deux **Exercices**,
  ce sera une action explicite et traçable, pas un report silencieux.
