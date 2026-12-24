# S7 · Sauvegarde et restauration

| | |
| --- | --- |
| Résultat | Sauvegarde et restauration : **conformes**. Copie hors du serveur : **prête, pas encore en service** |
| Date | 24/12/2026 |
| Version du code | `20b834a` |
| Environnement | Poste de développement, données fictives, serveurs vierges |

## Ce qui est en place

- Chaque nuit à 02:30 (heure d'Abidjan) : copie de la base **et des fichiers des clients**, conservée 30 jours.
- Tout est chiffré avant de quitter la machine : le fournisseur de stockage ne peut rien lire.
- La copie peut partir chez un autre fournisseur que le serveur, par simple réglage.
- Chaque copie contient le nombre de lignes de chaque table : la restauration les compare toute seule.

## Restauration complète réellement exécutée

Commande : `bash infra/backup/drill.sh`. Elle utilise trois machines vides : un stockage séparé pour les sauvegardes, une
base vierge et un stockage de fichiers vierge.

| Étape | Résultat |
| --- | --- |
| Sauvegarde vers le stockage séparé | Base 153 216 octets, fichiers 53 792 octets (6 fichiers) |
| Suppression d'une copie vieille de 40 jours | Faite |
| Contenu vu par le fournisseur de stockage | Chiffré (les deux fichiers commencent par la marque `Salted__`) |
| Restauration avec une mauvaise phrase secrète | Refusée, rien n'est écrit |
| Restauration dans la base et le stockage vierges | **5 secondes** ; 43 tables, 132 lignes, 6 fichiers, tous identiques |
| Démarrage de l'application sur les données restaurées | Réussi |
| Connexion du consultant | Refusée avant le code, acceptée avec mot de passe et code à 6 chiffres |
| Connexion d'un client | Réussie |
| Téléchargement d'un livrable par ce client | Fichier identique à l'original (même empreinte SHA-256) |
| Durée totale de l'exercice | 1 minute 5 secondes |

La durée vaut pour ce petit volume. Elle augmentera avec les vraies données : refaire l'exercice tous les trois mois.

### Lignes par table

Les 24 autres tables étaient vides avant et après.

| Table | Attendues | Restaurées |
| --- | --- | --- |
| `Account` | 6 | 6 |
| `AuditLog` | 39 | 39 |
| `Client` | 4 | 4 |
| `Deliverable` | 1 | 1 |
| `DeliverableDownload` | 1 | 1 |
| `EmailSequence` | 3 | 3 |
| `FollowUp` | 12 | 12 |
| `NewsletterSubscriber` | 1 | 1 |
| `Notification` | 5 | 5 |
| `Prospect` | 6 | 6 |
| `Reference` | 1 | 1 |
| `SequenceStep` | 8 | 8 |
| `Session` | 5 | 5 |
| `Setting` | 1 | 1 |
| `Suppression` | 1 | 1 |
| `TwoFactor` | 1 | 1 |
| `User` | 6 | 6 |
| `_prisma_migrations` | 15 | 15 |
| `rate_limiter` | 16 | 16 |
| **Total** | **132** | **132** |

## En production

Le 24/12/2026, après la mise en ligne, une sauvegarde réelle complète a été restaurée dans une base vierge et séparée,
supprimée ensuite : **43 tables et 182 lignes identiques, en 4 secondes**. Le stockage ne contenait encore aucun fichier de
client : la restauration des fichiers est prouvée par l'exercice ci-dessus.

## Ce que ce lot a corrigé

Les sauvegardes ne contenaient que la base : les fichiers des clients n'étaient pas copiés.

## Ce qui reste à faire

1. **Ouvrir un espace de stockage chez un autre fournisseur**, au nom du cabinet, et le renseigner. D'ici là, les copies
   restent sur le même serveur que le site : sa perte emporterait les deux.
2. Garder hors du serveur la phrase secrète des sauvegardes et la clé de l'application. Sans la première, les copies sont
   illisibles ; sans la seconde, les codes de double authentification ne fonctionnent plus après une restauration.
