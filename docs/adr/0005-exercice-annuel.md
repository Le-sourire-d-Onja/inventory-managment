# Exercice annuel : une entité explicite, des saisons étanches

Statut : accepté.

L'application introduit un **Exercice** explicite, identifié par un libellé de
quatre chiffres (`2026`, `2027`…), auquel sont rattachés les **Donations**, les
**Demandes** et les **Contenants**. L'**Exercice courant** est celui du libellé
le plus élevé ; il n'existe ni drapeau stocké, ni date de bascule. Un
**Exercice** antérieur reste consultable et modifiable, mais ne redevient jamais
courant. Un sélecteur d'année porte la sélection dans l'adresse et toutes les
lectures, écritures et exports sont filtrés côté serveur.

## Pourquoi une entité plutôt qu'une année déduite des dates

Les dates de création ne disent pas à quelle campagne appartient un objet. Les
**Contenants** saisis en décembre pour un envoi de janvier suivant doivent
appartenir à la campagne suivante, alors que leur date de saisie appartient à
l'année précédente. Déduire l'année de `created_at` reproduirait exactement le
bug historique des préfixes calculés sur l'année calendaire du serveur.

Une entité explicite rend le rattachement intentionnel, immuable après création,
adossé à une clé étrangère et contrôlé à l'écriture. Le libellé reste lisible,
unique et trié lexicalement : le courant est simplement le maximum, sans état à
maintenir.

## Pourquoi les stocks ne traversent pas les exercices

Le **Stock** est la somme des **Articles** des **Donations** de l'**Exercice**
moins les **Contenus** des **Contenants** attribués du même **Exercice**. Une
**Donation** de 2027 ne peut donc jamais alimenter une **Demande** de 2026, même
si les marchandises sont physiquement les mêmes. Ce cloisonnement est la raison
d'être de la décision : un stock partagé rendrait les chiffres des deux
campagnes faux et impossibles à clore.

Les **Associations** et les **Types d'article** restent globaux : ce sont des
référentiels, pas des objets de campagne. Leurs chiffres affichés suivent
néanmoins l'**Exercice** sélectionné.

## Pourquoi le reliquat reste dans l'année précédente

Le passage à l'exercice suivant crée l'année courante plus un et ne déplace
rien : **Contenants** non distribués et **Stock** restant demeurent dans
l'**Exercice** quitté. Un report automatique mélangerait deux inventaires et
masquerait une reprise physique qui doit rester explicite. Les marchandises
destinées à la nouvelle campagne sont ressaisies comme **Donation** du nouvel
**Exercice**.

Le récapitulatif de la zone de danger montre ce qui reste derrière avant la
confirmation : **Contenants** attribués et empotés non distribués, et **Stock**
restant. La confirmation est simple, sans saisie, le libellé cible étant toujours
courant plus un.

## Conséquences

- Toute route de lecture accepte un paramètre `exercise` ; absent, il vaut
  l'**Exercice courant**. Un libellé inconnu est refusé (`400`), l'interface
  retombant sur le courant.
- Les créations prennent l'**Exercice** de la sélection. Un **Contenant** ne peut
  être rattaché qu'à une **Demande** du même **Exercice**.
- Les numéros de **Contenant** utilisent les deux derniers chiffres du libellé et
  la séquence repart par **Exercice** ; les identifiants restent globalement
  uniques.
- Les exports sont filtrés par **Exercice** et leur nom de fichier contient le
  libellé.
- Supprimer une **Association** est refusé dès qu'une **Demande** existe, toutes
  années confondues : la cascade ne doit jamais traverser les **Exercices**.
- Aucun **Exercice** ne peut être supprimé, renommé ou rouvert.
- Une reprise de **Stock** entre deux **Exercices**, si elle est un jour
  demandée, sera une action explicite et traçable, jamais un report silencieux.
