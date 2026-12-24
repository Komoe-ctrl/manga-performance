# S8 · Fichiers des clients

| | |
| --- | --- |
| Résultat | Conforme |
| Date | 24/12/2026 |
| Version du code | `20b834a` |
| Environnement | Poste de développement, données fictives |

## Ce qui est vérifié

- Stockage privé : l'adresse brute d'un fichier est refusée.
- Chaque téléchargement vérifie les droits, puis donne un lien valable 60 secondes (maximum demandé : 5 minutes).
- Un lien expiré est refusé. L'adresse donnée à un client est refusée à un autre compte et à un visiteur.
- Le serveur contrôle la taille (25 Mo au plus) et la nature réelle du fichier : un programme renommé en PDF est refusé et effacé.

## Comment

Tests automatisés avec un vrai serveur de stockage : attente de l'expiration d'un lien, puis nouvel essai.

Tests (dans `apps/web`) : `test/audit-2-securite.test.ts` (S8), `test/storage.minio.test.ts`, `test/client-space.test.ts`, `e2e/client-delivery.spec.ts`.

## Ce que ce lot a corrigé

La durée des liens est passée de 5 minutes à 60 secondes.

## À savoir

Pendant ces 60 secondes, le lien final du stockage fonctionne pour toute personne qui le détient : c'est le principe d'un lien signé, d'où sa durée très courte.
