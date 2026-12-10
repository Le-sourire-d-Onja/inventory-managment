# 03: Stocks, tableau de bord et récapitulatif

**What to build:** Le Stock, le Stock empoté et le tableau de bord sont calculés par Exercice. La zone de danger de la page réglages affiche, avant confirmation, les Contenants non distribués et le Stock restant de l'Exercice courant.

**Blocked by:** 02.

**Status:** resolved

- [x] Le Stock est calculé par Exercice : Articles des Donations de l'Exercice moins Contenus des Contenants attribués du même Exercice.
- [x] Le Stock empoté suit la même portée.
- [x] Un Type d'article sans donnée dans l'année affiche zéro.
- [x] Le tableau de bord ne montre que l'Exercice sélectionné.
- [x] Le récapitulatif de la zone de danger compte les Contenants non distribués, Attribué et Empoté, et le Stock restant de l'Exercice courant.
- [x] Le récapitulatif est visible avant la confirmation du passage à l'année suivante.
- [x] Un nouvel Exercice démarre avec un Stock à zéro.
- [x] Les tests montrent qu'une Donation 2027 ne réduit pas le Stock 2026, que le Stock empoté est cloisonné, et que le récapitulatif compte le reliquat.

## Comments

Résolu. Stock et Stock empoté cloisonnés par exercice, zéro pour un type sans donnée, tableau de bord filtré, route `/api/exercises/summary` et récapitulatif dans la zone de danger et dans la confirmation. Commit : `8706a83`. Tests : `tests/stocks.test.ts`, `tests/exercises.test.ts`.
