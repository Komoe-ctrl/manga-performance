# S4 · Mot de passe oublié

| | |
| --- | --- |
| Résultat | Conforme |
| Date | 24/12/2026 |
| Version du code | `20b834a` |
| Environnement | Poste de développement, données fictives |

## Ce qui est vérifié

- Lien valable 1 heure, utilisable une seule fois. Une nouvelle demande annule le lien précédent.
- Le lien n'est pas conservé en clair dans la base.
- Même réponse pour une adresse connue ou inconnue.
- Le nouveau mot de passe ferme toutes les sessions ouvertes.
- Disponible pour le consultant et pour les clients.

## Comment

Tests automatisés sur la base réelle de test, et parcours de la page dans un navigateur.

Tests (dans `apps/web`) : `test/audit-2-securite.test.ts` (S4), `test/account-flows.test.ts`, `e2e/securite.spec.ts`.

## Ce que ce lot a corrigé

Le consultant n'avait pas de page « Mot de passe oublié ».
