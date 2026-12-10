# 05: Exports et suppression d'Association

**What to build:** Tous les exports sont filtrés par l'Exercice sélectionné et leur nom de fichier contient l'année. Supprimer une Association qui porte des Demandes, même d'une autre année, est refusé avec un message clair.

**Blocked by:** 04.

**Status:** resolved

- [x] Les exports de Donations, Demandes, Contenants, Stocks, Associations et Types d'article ne contiennent que l'Exercice sélectionné.
- [x] L'export d'une Association ne contient que ses Demandes de l'Exercice sélectionné.
- [x] Le nom du fichier exporté contient l'année de l'Exercice.
- [x] Supprimer une Association sans aucune Demande fonctionne.
- [x] Supprimer une Association qui porte au moins une Demande, quelle que soit l'année, est refusé avec un conflit explicite.
- [x] La suppression d'une Association ne peut plus entraîner la suppression de Demandes d'un autre Exercice.
- [x] Les tests couvrent la portée des exports, le nom de fichier et le blocage de suppression.

## Comments

Résolu. Les sept exports sont filtrés par exercice et nommés avec son libellé (`donations-2026.xlsx`, `association-<nom>-2026.xlsx`, etc.). La suppression d'une Association porteuse de Demandes est refusée en 409 avec un message explicite, toutes années confondues, et l'interface affiche l'erreur sans retirer la ligne. Commit : `d598003`, helper de téléchargement partagé dans `lib/download.ts`. Tests : `tests/exports-filename.test.ts`, `tests/association-scope.test.ts`.
