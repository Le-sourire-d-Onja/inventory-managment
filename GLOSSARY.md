# Le Sourire d'Onja — Gestion logistique

Contexte métier de la gestion des dons matériels : des Donations entrent, sont
réparties en Demandes faites par des Associations, puis conditionnées dans des
Contenants.

## Language

**Donation**:
Un ensemble de dons matériels reçus, décrits librement et composés de plusieurs
Articles.

**Type d'article** (ArticleType):
Une catégorie de matériel (nom, poids, volume et valeur unitaires) ; sert à
compter les Articles et les Contenus.
_Avoid_: Article, catégorie, matériel

**Valeur**:
La valeur monétaire unitaire d'un Type d'article, exprimée en euros (€). Elle est
indicative : elle sert à estimer un Stock ou un Contenant, pas à facturer.
_Avoid_: Prix, price, montant, coût, tarif

**Contenant** (Container):
Une unité physique qui regroupe des Contenus et porte un identifiant annuel
(ex. `250001`).
_Avoid_: Conteneur, colis, carton, boîte

**Conteneur** (hors application):
Le conteneur physique réel, livré, dans lequel les Contenants *Empotés* sont
physiquement déplacés. Non modélisé par l'application : à ne pas confondre avec
Contenant.

**Contenu** (Content):
Une quantité d'un Type d'article placée dans un Contenant.

**Empaquetage** (Packaging):
La façon dont un Contenant est emballé : Carton, Filmé, Ficelé ou Nu.

**Demande** (Demand):
Une requête formulée par une Association, qui porte un Statut de la demande et à
laquelle des Contenants peuvent être rattachés.

**Association**:
L'organisation ou la personne destinataire d'une Demande.

**Statut de la demande**:
L'avancement d'une Demande, **dérivé** de ses Contenants : En attente, Empotée
ou Distribuée. Une Demande est Empotée quand tous ses Contenants ont atteint
l'Empotage, Distribuée quand tous sont Distribués, sinon En attente ; une
Demande à 0 Contenant reste En attente. Distinct du Statut du contenant.
_Avoid_: confondre ce statut avec celui du Contenant ; « Validée ».

**Statut du contenant**:
L'état d'un Contenant envers les Demandes : En attente (libre), Attribué (rattaché
à une Demande), Empoté (contenus conditionnés) ou Distribué (remis à son
Association). Il est dérivé : on le lit à partir du rattachement et des dates
d'empotage et de distribution, sans statut stocké en double. Distinct du Statut de
la demande.
_Avoid_: en utilisant « En attente » sans préciser s'il s'agit du contenant ou de
la demande.

**Contenant libre**:
Un Contenant non rattaché à une Demande. C'est le statut « En attente » du
Contenant.

**Attribution**:
L'action de rattacher un Contenant à une Demande ; un Contenant attribué est au
statut Attribué.

**Empotage**:
L'action de conditionner les Contenus d'un Contenant attribué ; un Contenant
empoté est au statut Empoté. Réversible par **Annulation**.

**Distribution**:
L'action de remettre un Contenant empoté à son Association ; un Contenant
distribué est au statut Distribué. Réversible par **Annulation**.

**Annulation**:
L'action d'effacer la date d'un acte (Empotage ou Distribution) pour faire
reculer le Contenant d'un seul cran : l'annulation de la distribution le remet
Empoté, celle de l'empotage le remet Attribué. Elle ne modifie ni le rattachement,
ni les Contenus, ni le Stock. Distincte du détachement, qui défait l'Attribution.
_Avoid_: retour arrière, désempotage, suppression

**Stock**:
La quantité d'un Type d'article disponible, c'est-à-dire non encore rattachée à
un Contenant attribué. À distinguer du **Stock empoté** : la somme des Contenus
des Contenants au statut Empoté, qui ne fait donc plus partie du Stock au sens
ci-dessus.

**Exercice**:
Une période de gestion annuelle identifiée par une année (ex. `2027`), à laquelle
sont rattachés les **Donations**, **Demandes** et **Contenants**. Les
**Associations** et **Types d'article** sont communs à tous les Exercices.
_Avoid_: campagne, saison ; « année » seule, qui peut désigner l'année calendaire.

**Exercice courant**:
L'Exercice du libellé le plus élevé ; c'est celui affiché par défaut. Un Exercice
antérieur reste consultable et modifiable, mais ne redevient jamais courant.
_Avoid_: année en cours, année active.

**Passage à l'exercice suivant**:
L'action qui crée l'Exercice dont le libellé suit celui du courant et le rend
courant. Elle ne déplace aucune donnée : le reliquat reste dans l'Exercice
précédent.
_Avoid_: clôture, clôture annuelle, archivage.
