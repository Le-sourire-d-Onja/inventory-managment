# Vérification manuelle — Exercice annuel

À faire sur l'application lancée, base de développement. Cocher chaque point ;
noter la date et la personne dans le ticket 06.

## Sélecteur d'année

- [ ] La barre latérale affiche un sélecteur d'année en haut.
- [ ] Il liste les exercices du plus récent au plus ancien.
- [ ] L'exercice courant (libellé le plus élevé) est signalé.
- [ ] Choisir 2026 met à jour toutes les vues sans rechargement complet.
- [ ] Revenir sur l'exercice courant remet les chiffres de la campagne en cours.

## Adresse et partage

- [ ] La sélection apparaît dans l'adresse (`?exercise=2026`).
- [ ] Rafraîchir la page conserve l'exercice sélectionné.
- [ ] Ouvrir le même lien dans un autre onglet affiche le même exercice.
- [ ] Sans paramètre, l'application ouvre l'exercice courant.
- [ ] Un libellé inconnu (`?exercise=1999`) retombe sur le courant au lieu de
      bloquer la page.

## Navigation

- [ ] Passer du tableau de bord aux donations, demandes, contenants,
      associations et types d'article conserve l'exercice choisi.
- [ ] Les liens QR d'une demande conservent l'exercice dans leur adresse.
- [ ] La page réglages est accessible depuis la barre latérale.

## Listes et vues

- [ ] Donations, demandes, contenants et contenants libres ne montrent que
      l'exercice sélectionné.
- [ ] Le tableau de bord (compteurs, totaux, donuts) ne montre que l'exercice
      sélectionné.
- [ ] Le stock et le stock empoté ne montrent que l'exercice sélectionné.
- [ ] Un type d'article sans donnée dans l'année affiche une quantité nulle.
- [ ] Le nombre de demandes d'une association suit l'exercice choisi.
- [ ] Les quantités et valeurs d'un type d'article suivent l'exercice choisi.
- [ ] Aucune vue ne propose « toutes les années ».

## Exports

- [ ] Chaque export ne contient que l'exercice sélectionné.
- [ ] Le nom du fichier téléchargé contient l'année (par exemple
      `demandes-2026.xlsx`).
- [ ] L'export d'une association ne contient que ses demandes de l'année.

## Page réglages et bascule

- [ ] La zone de danger affiche le libellé du prochain exercice.
- [ ] Elle affiche le nombre de contenants non distribués (attribués et empotés).
- [ ] Elle affiche le stock restant (quantité, poids, volume, valeur).
- [ ] Le récapitulatif est visible dans la confirmation.
- [ ] Confirmer crée l'exercice suivant, le rend courant et bascule dessus.
- [ ] Un second onglet périmé ne saute pas d'année (message de rechargement).
- [ ] Aucune donnée n'est déplacée : le reliquat reste dans l'année quittée.

## Cycle de vie inchangé

- [ ] Dans un même exercice, attribuer, empoter, distribuer puis annuler un
      contenant fonctionne comme avant.
- [ ] Les statuts dérivés de la demande suivent les contenants.
- [ ] Rattacher un contenant d'un autre exercice est refusé avec un message
      clair.
- [ ] Supprimer une association sans demande fonctionne.
- [ ] Supprimer une association qui porte une demande, même d'une autre année,
      est refusé avec un message clair.
- [ ] Supprimer un type d'article utilisé dans une donation ou un contenu est
      refusé.
