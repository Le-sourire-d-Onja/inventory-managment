# 04: Associations et Types d'article par Exercice

**What to build:** Les Associations et les Types d'article restent communs à tous les Exercices, mais leurs chiffres suivent l'Exercice sélectionné. Le nombre de Demandes d'une Association et les quantités et valeurs d'un Type d'article correspondent à l'année affichée.

**Blocked by:** 03.

**Status:** resolved

- [x] La liste des Associations reste globale, sans duplication par année.
- [x] Le nombre de Demandes affiché pour une Association est filtré par l'Exercice sélectionné.
- [x] Le détail d'une Association ne montre que les Demandes de l'Exercice sélectionné.
- [x] Le catalogue des Types d'article reste global.
- [x] Les quantités et valeurs affichées pour un Type d'article suivent l'Exercice sélectionné.
- [x] Modifier un Type d'article garde le comportement actuel de recalcul des agrégats, y compris sur les années passées.
- [x] Supprimer un Type d'article reste bloqué s'il est utilisé dans une Donation ou un Contenu, toutes années confondues.
- [x] Les tests couvrent le comptage des Demandes par année et les chiffres d'un Type d'article par année.

## Comments

Résolu. Catalogue global des Associations et Types d'article, nombre de Demandes filtré par exercice, chiffres de stock d'un Type d'article filtrés par exercice (quantité et valeur du stock affichées), recalcul des agrégats conservé sur les années passées, suppression bloquée toutes années confondues. Le détail exporté d'une Association est filtré par exercice. Commit : `d598003`. Tests : `tests/association-scope.test.ts`, `tests/article-types-scope.test.ts`, `tests/association-export.test.ts`.
