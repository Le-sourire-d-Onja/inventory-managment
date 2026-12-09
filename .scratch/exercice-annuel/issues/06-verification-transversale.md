# 06: Vérification transversale

**What to build:** Une vérification de bout en bout des scénarios multi-années de la spec, avec la mise à jour des tests existants et une checklist manuelle de l'interface, pour garantir qu'aucune vue ne mélange deux Exercices et que le cycle de vie existant reste intact.

**Blocked by:** 05.

**Status:** ready-for-agent

- [ ] Le scénario complet passe : donation et demande 2026, passage à 2027, nouvelles données 2027, retour sur 2026, distribution et annulation d'un Contenant 2026, sans que 2027 bouge.
- [ ] Un Contenant 2026 non distribué reste visible et modifiable après le passage à 2027.
- [ ] Toutes les listes, le tableau de bord, les Stocks et les exports ne montrent qu'un Exercice à la fois.
- [ ] Le garde-fou inter-Exercices et le blocage de suppression d'Association sont vérifiés de bout en bout.
- [ ] Les tests existants sont adaptés au rattachement explicite et passent.
- [ ] La checklist manuelle couvre le sélecteur, l'adresse, la navigation, le défaut, le repli sur le courant, la page réglages, le récapitulatif et la bascule.
- [ ] Aucune régression sur l'annulation, les statuts dérivés, l'empotage et la distribution à l'intérieur d'un Exercice.
- [ ] Les critères d'acceptation de la spec sont revus un par un.
