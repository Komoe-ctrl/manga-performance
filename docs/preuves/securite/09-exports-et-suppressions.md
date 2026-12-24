# S9 · Exports et suppressions

| | |
| --- | --- |
| Résultat | Conforme |
| Date | 24/12/2026 |
| Version du code | `20b834a` |
| Environnement | Poste de développement, données fictives |

## Ce qui est vérifié

- Chaque export vérifie de nouveau les droits et s'inscrit dans le journal.
- Anonymiser un contact exige une confirmation à l'écran et une seconde vérification par le serveur ; l'action est enregistrée et les factures sont conservées.
- Fermer l'accès d'un client ou supprimer une référence demande une confirmation.
- Une facture émise ne peut pas être supprimée, même par une commande directe dans la base.

## Comment

Tests automatisés, dont des tentatives d'effacement directement dans la base.

Tests (dans `apps/web`) : `test/audit-2-securite.test.ts` (S9), `test/exports.test.ts`, `test/privacy.test.ts`, `test/billing.test.ts`.

## Ce que ce lot a corrigé

La fermeture d'un accès client se faisait sans confirmation.
