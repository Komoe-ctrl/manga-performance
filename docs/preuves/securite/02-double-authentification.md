# S2 · Double authentification

| | |
| --- | --- |
| Résultat | Conforme dans le code, **à activer en production** |
| Date | 24/12/2026 |
| Version du code | `20b834a` |
| Environnement | Poste de développement, données fictives |

## Ce qui est vérifié

- Consultant : code à 6 chiffres obligatoire. Sans lui, seul l'écran d'enregistrement est accessible.
- Clients : facultative, proposée dans « Sécurité du compte », puis demandée à chaque connexion.
- 10 codes de secours, utilisables une seule fois chacun, renouvelables.
- Changer de téléphone ferme le back-office jusqu'à l'enregistrement du nouveau.
- Aucun appareil « de confiance » : le code est demandé à chaque connexion.

## Comment

Tests automatisés, et parcours réel dans un navigateur : enregistrement, connexion avec le code, connexion avec un code de secours.

Tests (dans `apps/web`) : `test/audit-2-securite.test.ts` (S2), `test/two-factor.test.ts`, `e2e/auth.setup.ts`, `e2e/securite.spec.ts`.

## Ce que ce lot a corrigé

Les codes de secours étaient remis au consultant, mais aucun écran ne permettait de les saisir.

## À savoir

En production, l'obligation avait été levée à la demande du propriétaire. Elle sera remise à la mise en ligne de ce lot : le consultant devra installer une application d'authentification à sa connexion suivante.
