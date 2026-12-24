# Sécurité et confidentialité : état au pré-lancement

Contrôles du lot C, faits le 24/12/2026 sur le code et sur le serveur de production (`https://mangaperformance.com`).
> Le second audit (24/12/2026) a renforcé plusieurs de ces points. État à jour, contrôle par contrôle :
> [`preuves/DOSSIER_PREUVES_SECURITE.md`](preuves/DOSSIER_PREUVES_SECURITE.md).

Le détail de l'architecture (autorisations, fichiers, exports, collecte) reste dans [`security-review.md`](security-review.md).

## Vue d'ensemble

| Contrôle | État | Preuve |
| --- | --- | --- |
| HTTPS et HSTS | Conforme | `http://`, `http://www` et `https://www` renvoient en **une** redirection 301 vers `https://mangaperformance.com`. HSTS d'un an, sous-domaines compris |
| En-têtes | Conforme | CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` constatés en production ; `test/security-headers.test.ts` |
| Mot de passe administrateur | Conforme | 10 caractères au minimum, haché en argon2id ; `test/login-security.test.ts` |
| Double authentification de l'admin | Obligatoire par défaut ; **encore facultative en production** | `REQUIRE_ADMIN_2FA=true` à remettre à la mise en ligne du lot 1. Menu « Sécurité du compte » |
| Tentatives de connexion | Conforme | Admin et espace client : compte bloqué 15 minutes après 5 échecs, limites par adresse IP et par email ; `test/login-security.test.ts` |
| Anti-spam des formulaires | Conforme | Turnstile vérifié par le serveur, champ piège, 5 envois par heure et par adresse IP ; `test/leads.test.ts`, `test/newsletter.test.ts` |
| Dépendances | Conforme | `pnpm audit` : 0 vulnérabilité (20 alertes avant correction : 2 critiques, 9 hautes, 9 modérées) |
| Isolation entre clients | Conforme | `test/client-isolation.test.ts`, `test/isolation.test.ts`, `e2e/recette.spec.ts` |
| Restauration d'une sauvegarde | Conforme | Voir ci-dessous |
| Purge des données expirées | Conforme | Voir ci-dessous |
| API interne | Conforme | `/api/internal/*` répond 404 depuis Internet |
| Ports ouverts | Conforme | 22, 80 et 443 seulement ; la base et le stockage ne sont pas exposés |
| Connexion SSH | **À durcir** | Le compte `root` accepte encore un mot de passe |

## Dépendances

Les versions corrigées des dépendances indirectes sont imposées dans `pnpm-workspace.yaml` (`overrides`). Chaque règle
est bornée à la version majeure suivante. Refaire `pnpm audit` à chaque mise à jour.

## Restauration testée

Le 24/12/2026, sur le serveur de production, la dernière sauvegarde chiffrée a été restaurée dans une base vierge et
séparée (`manga_restore`), supprimée ensuite. La base de production n'a pas été touchée.

| Mesure | Résultat |
| --- | --- |
| Sauvegarde | `backups/manga-20261224T023000Z.dump.enc` (nuit même, 02:30) |
| Durée totale (téléchargement, déchiffrement, restauration) | 2,9 secondes |
| Tables | 43 restaurées sur 43 |
| Lignes | 175 restaurées, 178 en production au moment du test |

Les écarts portent sur deux tables vivantes, modifiées depuis la sauvegarde : `Session` (2 contre 1) et `rate_limiter`
(143 contre 147). Toutes les autres tables ont le même nombre de lignes. La base est encore presque vide : refaire ce
test, et noter la durée, quand elle contiendra de vraies données. Procédure : `docs/runbook.md`, section 5.

**Limite** : les sauvegardes sont stockées sur le même serveur que la base. La perte du serveur emporterait les deux.
Renseigner les variables `BACKUP_S3_*` avec un stockage chez un autre fournisseur (`docs/runbook.md`, section 4).

## Conservation des données

| Donnée | Règle | Tâche |
| --- | --- | --- |
| Inscriptions à la newsletter jamais confirmées | Supprimées après 7 jours | `newsletter.purge-unconfirmed`, chaque nuit |
| Prospects perdus | Anonymisés après la durée choisie dans l'admin (Paramètres, « Données personnelles »), sans modification ni échange pendant cette durée. **Champ vide : aucun effacement** | `prospects.purge-lost`, chaque nuit |
| Clients et factures | Jamais effacés automatiquement | |

L'anonymisation est définitive et utilise la même fonction que la demande faite depuis la fiche d'un contact
(`packages/db/src/privacy.ts`). La durée est un choix juridique du cabinet : elle doit être la même que celle écrite
dans la politique de confidentialité.

## Fermer l'espace client

`CLIENT_PORTAL_ENABLED=false`, dans le fichier d'environnement du serveur, puis reconstruction de l'image :

- le bouton « Espace client » disparaît du menu, du pied de page et des réponses de l'assistant ;
- toutes les pages de l'espace client affichent « Bientôt disponible » ;
- le serveur refuse les données de l'espace client, même à une session déjà ouverte.

En production, l'espace client est fermé par défaut (`infra/docker-compose.yml`). Il ne s'ouvre, avec
`CLIENT_PORTAL_ENABLED=true`, qu'une fois les contrôles S1 à S9 conformes en production.

## À faire

1. Activer la double authentification du compte administrateur.
2. Interdire la connexion SSH par mot de passe (la connexion par clé fonctionne).
3. Copier les sauvegardes hors du serveur.
4. Déclarer le webhook Brevo (`docs/deliverability.md`) : sans lui, une adresse invalide ou une plainte signalée par Brevo
   n'est pas reportée dans la liste d'exclusion.
