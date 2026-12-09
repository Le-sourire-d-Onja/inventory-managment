# 01: Socle Exercice et page réglages

**What to build:** L'application dispose d'un Exercice explicite. Au déploiement, un premier Exercice 2026 est créé et tout l'existant lui est rattaché. Toute nouvelle Donation, Demande ou Contenant est rattachée à l'Exercice courant. La page réglages permet de passer à l'Exercice suivant, dont le libellé vaut le courant plus un, avec une zone de danger et une confirmation simple. Les numéros de Contenant suivent le code de l'Exercice, et aucun Contenant ne peut être rattaché à une Demande d'un autre Exercice.

**Blocked by:** None (can start immediately).

**Status:** resolved

- [x] Le modèle Exercice existe avec un libellé de quatre chiffres unique et une date de création ; le premier libellé est 2026.
- [x] La migration crée 2026, ajoute le rattachement non nul aux Donations, Demandes et Contenants, rattache tout l'existant à 2026, et conserve les identifiants de Contenant existants.
- [x] Les Articles d'une Donation et les Contenus d'un Contenant héritent de l'Exercice de leur parent, sans colonne dédiée.
- [x] Les Associations et les Types d'article restent globaux.
- [x] Toute création de Donation, Demande ou Contenant est rattachée à l'Exercice courant quand aucune année n'est précisée ; les Contenants créés avec une Demande prennent son Exercice.
- [x] L'API renvoie la liste des Exercices et l'Exercice courant, triée du plus récent au plus ancien.
- [x] L'API crée l'Exercice suivant, de libellé courant plus un, et refuse la demande si le point de départ fourni n'est plus le courant, afin qu'un double clic ou un onglet périmé ne saute pas une année.
- [x] Aucune route ne supprime, ne renomme ou ne rend courant un Exercice existant.
- [x] Le numéro d'un nouveau Contenant utilise les deux derniers chiffres du libellé de son Exercice, et la séquence repart par Exercice ; les identifiants restent globalement uniques.
- [x] Un Contenant ne peut pas être rattaché à une Demande d'un autre Exercice ; les Contenants libres fournis à une Demande doivent être du même Exercice.
- [x] La page réglages est accessible depuis la barre latérale et contient une zone de danger avec le libellé cible et une confirmation sans saisie.
- [x] Après confirmation, l'application bascule sur le nouvel Exercice et affiche une notification.
- [x] Le récapitulatif détaillé de ce qui reste n'est pas encore affiché ; il arrive avec la tranche 03.
- [x] Les tests HTTP couvrent la liste, le courant, l'avancement, le refus d'un point de départ périmé, le rattachement de l'existant, le tag des écritures, la numérotation et le garde-fou inter-Exercices.
- [x] La remise à zéro de la base de test recrée l'Exercice 2026 pour que le courant existe toujours.

## Comments

Résolu. Modèle `Exercise`, migration de reprise avec 2026 fixe, rattachement non nul des Donations, Demandes et Contenants, API de liste et de passage à l'exercice suivant, numérotation par code d'exercice, garde-fous inter-exercices et page réglages. Le refus d'un point de départ périmé est couvert, y compris le cas d'une création concurrente. Commit : `2cb63af`, fusion `8b5a88a`. Tests : `tests/exercises.test.ts`, `tests/exercise-writes.test.ts`, `tests/container-numbering.test.ts`, `tests/containers.test.ts`.
