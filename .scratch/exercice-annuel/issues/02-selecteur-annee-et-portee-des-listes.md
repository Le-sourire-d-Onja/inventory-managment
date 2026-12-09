# 02: Sélecteur d'année et portée des listes

**What to build:** Un sélecteur d'année dans la barre latérale permet de choisir l'Exercice affiché. La sélection vit dans l'adresse de la page, survit au rafraîchissement, se propage à la navigation, et retombe sur le courant si elle est absente ou inconnue. Les listes de Donations, Demandes et Contenants, y compris les Contenants libres, ne montrent que l'Exercice sélectionné, et les créations y sont rattachées.

**Blocked by:** 01.

**Status:** resolved

- [x] Le sélecteur est en haut de la barre latérale, liste les Exercices du plus récent au plus ancien et signale le courant.
- [x] L'Exercice courant est sélectionné par défaut quand aucun choix n'est présent.
- [x] La sélection est portée par le paramètre d'adresse `exercise`.
- [x] La navigation entre les pages conserve la sélection.
- [x] Une valeur absente vaut le courant ; une valeur inconnue retombe sur le courant côté interface.
- [x] L'API refuse un libellé inconnu avec une erreur claire.
- [x] Les listes de Donations, Demandes et Contenants, en scope complet comme en scope libre, sont filtrées côté serveur par l'Exercice demandé.
- [x] Les créations de Donation, Demande et Contenant utilisent l'Exercice sélectionné, courant par défaut.
- [x] Un Exercice antérieur reste entièrement modifiable : on peut y créer, modifier, distribuer et annuler.
- [x] Aucune option « toutes les années » n'existe.
- [x] Les tests couvrent le défaut, la sélection explicite, l'erreur sur libellé inconnu, chaque liste, le tag des créations et la modification d'un Exercice antérieur.

## Comments

Résolu. `ExerciseProvider` porte la sélection dans `?exercise`, retombe sur le courant pour une valeur absente ou inconnue, et propage le paramètre à la navigation. Les listes Donations, Demandes, Contenants et Contenants libres sont filtrées côté serveur, et les écritures prennent l'exercice sélectionné. Commit : `0f4eec1`. Tests : `tests/exercise-scope.test.ts`, `tests/exercise-writes.test.ts`.
