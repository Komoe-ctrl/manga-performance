# S6 · Journal d'activité

| | |
| --- | --- |
| Résultat | Conforme |
| Date | 24/12/2026 |
| Version du code | `20b834a` |
| Environnement | Poste de développement, données fictives |

## Ce qui est vérifié

- Enregistrés : connexions réussies, refusées et bloquées, déconnexions, double authentification, mots de passe, ouverture et fermeture d'accès, livrables publiés et téléchargés, exports, suppressions, anonymisations.
- Page « Journal d'activité » du back-office : lecture seule, filtres par rubrique, date et personne.
- Une entrée ne peut pas être modifiée. La base refuse aussi l'effacement, sauf celui des relances automatiques de collecte.
- Aucun mot de passe, code, lien ou adresse saisie par erreur n'y figure.

## Comment

Tests automatisés : chaque événement est provoqué, puis le contenu exact du journal est comparé.

Tests (dans `apps/web`) : `test/audit-2-securite.test.ts` (S6), `e2e/securite.spec.ts`.

## Ce que ce lot a corrigé

Les connexions et changements de mot de passe n'étaient pas enregistrés, et aucune page ne montrait le journal.

## À savoir

L'application ne permet pas de changer le rôle d'un compte ni de supprimer un compte (il est fermé) : ces deux événements n'existent donc pas.
