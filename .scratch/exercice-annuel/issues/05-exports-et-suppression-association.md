# 05: Exports et suppression d'Association

**What to build:** Tous les exports sont filtrés par l'Exercice sélectionné et leur nom de fichier contient l'année. Supprimer une Association qui porte des Demandes, même d'une autre année, est refusé avec un message clair.

**Blocked by:** 04.

**Status:** ready-for-agent

- [ ] Les exports de Donations, Demandes, Contenants, Stocks, Associations et Types d'article ne contiennent que l'Exercice sélectionné.
- [ ] L'export d'une Association ne contient que ses Demandes de l'Exercice sélectionné.
- [ ] Le nom du fichier exporté contient l'année de l'Exercice.
- [ ] Supprimer une Association sans aucune Demande fonctionne.
- [ ] Supprimer une Association qui porte au moins une Demande, quelle que soit l'année, est refusé avec un conflit explicite.
- [ ] La suppression d'une Association ne peut plus entraîner la suppression de Demandes d'un autre Exercice.
- [ ] Les tests couvrent la portée des exports, le nom de fichier et le blocage de suppression.
