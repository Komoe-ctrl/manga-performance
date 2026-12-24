# Lot 4 : comptes d'audit et recette finale

Contrôles du 24 décembre 2026, sur un poste de développement, avec des données fictives.

## Comptes d'audit

| Point | Ce qui est vérifié | Preuve |
| --- | --- | --- |
| Lecture seule | Les 14 écrans du back-office s'ouvrent. Modification, export et téléchargement sont refusés par le serveur | `admin-lecture-seule-*.png`, `modification-refusee.png`, `e2e/audit-access.spec.ts` |
| Refus par défaut | Le rôle n'ouvre que les actions de lecture, une par une. Une nouvelle action lui est fermée tant qu'on ne l'ouvre pas, et un contrôle automatique interdit d'y placer une modification ou un export | `test/guard-coverage.test.ts` |
| Double authentification | Obligatoire dès la première connexion, même si elle devenait facultative pour le consultant. L'auditeur ne peut ni la désactiver, ni changer son mot de passe | `test/audit-accounts.test.ts` |
| Durée | 7 jours au maximum. La base elle-même refuse un compte d'audit sans date de fin, ou plus long. Passé la date, les sessions ouvertes et les connexions sont refusées | `test/audit-accounts.test.ts` |
| Client fictif | Deux hôtels, un dépôt validé, un dépôt rejeté avec sa ligne en erreur, un livrable, deux messages. Aucune facture | `client-fictif-livrables.png`, `client-fictif-collecte.png` |
| Mots de passe | Tirés au hasard, affichés une seule fois. La commande refuse d'écrire dans un fichier. Seule leur empreinte est enregistrée ; ils sont absents du journal | `test/audit-accounts.test.ts`, essai dans un terminal |
| Jamais accessible par le site | Aucune page, action ou route n'utilise ce code | `test/audit-accounts.test.ts` |
| Fermeture | Les deux comptes et leurs sessions sont fermés aussitôt, et le client fictif disparaît des écrans. Les autres comptes ne sont pas touchés | `test/audit-accounts.test.ts`, `e2e/audit-access.spec.ts` |
| Journal | Chaque consultation et chaque refus sont inscrits, avec la page | `journal-audit.png` |

Essai des commandes dans un terminal : création, 2 comptes ouverts ; `audit:revoke`, 2 comptes fermés ; seconde fois,
« Aucun accès d'audit ouvert ». Sortie redirigée ou date à plus de 7 jours : refus, aucun compte créé.

Pas encore essayé en production. Mode d'emploi : [runbook, section 8](../../runbook.md).

## Affichage, liens et boutons

| Contrôle | Étendue | Preuve |
| --- | --- | --- |
| Affichage | 11 pages publiques, à 360, 390, 768, 1280 et 1536 px, dans Chromium, Firefox et WebKit (Safari) | `e2e/affichage.spec.ts`, [captures](../../recette/captures/) |
| Liens internes | Tout le site public, de lien en lien | `e2e/recette.spec.ts` |
| Boutons sans action, liens vides, ancres manquantes | 14 pages publiques | `e2e/recette.spec.ts` |

Rejouer : `pnpm --filter @manga/web test audit-accounts` et `pnpm e2e audit-access affichage recette`.
