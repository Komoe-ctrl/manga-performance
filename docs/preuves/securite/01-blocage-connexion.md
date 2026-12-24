# S1 · Tentatives de connexion répétées

| | |
| --- | --- |
| Résultat | Conforme |
| Date | 24/12/2026 |
| Version du code | `20b834a` |
| Environnement | Poste de développement, données fictives |

## Ce qui est vérifié

- Après 5 mots de passe faux, le compte est bloqué 15 minutes, même avec le bon mot de passe. Admin et espace client.
- La réponse est strictement la même pour une adresse inconnue, un compte bloqué ou un compte fermé : elle ne révèle pas qu'un compte existe.
- Insister pendant le blocage ne le prolonge pas et ne l'annule pas.
- Limites supplémentaires : 20 essais par adresse IP et 10 par email toutes les 15 minutes.

## Comment

Tests automatisés qui envoient de vraies demandes de connexion au serveur et comparent les réponses.

Tests (dans `apps/web`) : `test/audit-2-securite.test.ts` (S1), `test/login-security.test.ts`.

## Ce que ce lot a corrigé

Avant correction, un compte bloqué répondait par un message différent, ce qui révélait son existence.
