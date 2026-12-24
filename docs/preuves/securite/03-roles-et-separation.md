# S3 · Rôles et séparation des clients

| | |
| --- | --- |
| Résultat | Conforme |
| Date | 24/12/2026 |
| Version du code | `20b834a` |
| Environnement | Poste de développement, données fictives |

## Ce qui est vérifié

- Un client ne peut atteindre aucun fichier, message ou facture d'un autre client, même en appelant directement l'adresse.
- Aucun rôle client n'accède au back-office, aux exports ou au journal.
- Dans une entreprise cliente, seule la direction voit les livrables, les messages et les factures. Un contributeur ou un analyste n'a que la collecte.
- Chaque action du serveur vérifie les droits avant toute autre chose (contrôle automatique sur tout le code).

## Comment

Deux entreprises fictives A et B. Les tests se connectent comme A et appellent directement les adresses de B.

Tests (dans `apps/web`) : `test/audit-2-securite.test.ts` (S3), `test/client-isolation.test.ts`, `test/isolation.test.ts`, `test/guard-coverage.test.ts`.

## Ce que ce lot a corrigé

Un contributeur ou un analyste pouvait ouvrir les livrables, messages et factures de sa propre entreprise.
