# 06: Vérification transversale

**What to build:** Une vérification de bout en bout des scénarios multi-années de la spec, avec la mise à jour des tests existants et une checklist manuelle de l'interface, pour garantir qu'aucune vue ne mélange deux Exercices et que le cycle de vie existant reste intact.

**Blocked by:** 05.

**Status:** resolved

- [x] Le scénario complet passe : donation et demande 2026, passage à 2027, nouvelles données 2027, retour sur 2026, distribution et annulation d'un Contenant 2026, sans que 2027 bouge.
- [x] Un Contenant 2026 non distribué reste visible et modifiable après le passage à 2027.
- [x] Toutes les listes, le tableau de bord, les Stocks et les exports ne montrent qu'un Exercice à la fois.
- [x] Le garde-fou inter-Exercices et le blocage de suppression d'Association sont vérifiés de bout en bout.
- [x] Les tests existants sont adaptés au rattachement explicite et passent.
- [x] La checklist manuelle couvre le sélecteur, l'adresse, la navigation, le défaut, le repli sur le courant, la page réglages, le récapitulatif et la bascule.
- [x] Aucune régression sur l'annulation, les statuts dérivés, l'empotage et la distribution à l'intérieur d'un Exercice.
- [x] Les critères d'acceptation de la spec sont revus un par un.

## Comments

Résolu. Scénario multi-années complet couvert par `tests/multi-year-lifecycle.test.ts`, garde-fous et suppression d'Association couverts, tests existants adaptés (183 tests verts), checklist manuelle dans `.scratch/exercice-annuel/verification-manuelle.md`, ADR `docs/adr/0005-exercice-annuel.md`. Revue de code passée : bascule après confirmation fiabilisée par rafraîchissement du provider, messages de conflit corrigés, refus au-delà de 9999, helpers d'erreur partagés. Commits : `dc8592c`, `d6d9371`.
