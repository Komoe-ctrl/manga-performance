# Runbook d'exploitation

Public : la personne qui déploie et exploite le VPS. Tout ce qui suit a été exécuté au moins une fois en local
(sauf mention contraire) ; la recette sur le VPS est l'étape finale de validation.

## 1. Première installation

Prérequis sur le VPS : Docker et Docker Compose, un nom de domaine dont l'enregistrement DNS `A` pointe vers le
serveur, les ports 80 et 443 ouverts (aucun autre port n'est publié).

1. Récupérer le dépôt, puis `cp infra/.env.production.example infra/.env.production`.
2. Remplir **toutes** les valeurs. Générer chaque secret avec `openssl rand -base64 48`. L'application refuse de
   démarrer en production si une valeur contient encore `change-me`, ou si la clé Turnstile est une clé de test.
3. Créer le bucket S3 **privé** (OVH, Scaleway, R2…). Les préfixes `public/blog/` (couvertures) et `public/references/` (logos des références) sont les seuls à rendre publics en
   lecture (voir `pnpm storage:setup` pour la politique et le CORS).
4. Démarrer : `docker compose -f infra/docker-compose.yml --env-file infra/.env.production up -d --build`.
   Le conteneur `web` applique les migrations (`prisma migrate deploy`) avant de lancer le serveur ; Caddy obtient
   le certificat HTTPS tout seul au premier accès.
5. Créer l'administrateur initial (une seule fois, aucune donnée fictive) :
   `docker compose -f infra/docker-compose.yml --env-file infra/.env.production exec web pnpm db:seed`.
   Le lien d'invitation affiché est à usage unique (72 h) : il sert à choisir le mot de passe et à enrôler la 2FA.
6. Vérifier : `https://<domaine>/api/health` répond `{"status":"ok","database":"up","worker":"up"}`.

## 2. Supervision

- `GET /api/health` : 200 si la base répond **et** que le worker a battu moins de 2 minutes plus tôt (503 sinon).
  À brancher sur une sonde externe (UptimeRobot, Better Stack…).
- Logs JSON : `docker compose -f infra/docker-compose.yml logs -f web worker scraper`. Les mots de passe, jetons et
  contenus de messages n'y figurent jamais ; emails et téléphones sont masqués.
- Sentry est optionnel et désactivé par défaut.

## 3. Mise à jour

```bash
git pull
docker compose -f infra/docker-compose.yml --env-file infra/.env.production up -d --build
```

Les migrations sont appliquées au démarrage de `web`. Avant une mise à jour qui contient une migration, faire une
sauvegarde manuelle (section 4). Retour arrière : revenir au commit précédent et reconstruire ; une migration déjà
appliquée ne se défait pas, on restaure la sauvegarde (section 5).

## 4. Sauvegardes

- Le service `backup` s'exécute **chaque jour à 02:30 (Africa/Abidjan)** et dépose deux objets de même date :
  `backups/manga-<date>.dump.enc` (la base) et `backups/manga-<date>.files.enc` (les fichiers des clients, et le nombre
  de lignes de chaque table pour contrôler une restauration).
- Tout est chiffré (AES-256, clé dérivée de `BACKUP_PASSPHRASE`) **avant** l'envoi.
- Destination : les variables `BACKUP_S3_*`. Elles doivent désigner un bucket privé **chez un autre fournisseur que le
  serveur**. Vides, les copies restent avec les fichiers de l'application : le journal du service affiche alors
  `WARNING, no BACKUP_S3_ENDPOINT`, et la perte du serveur emporterait aussi les sauvegardes.
- Rétention : 30 jours (les sauvegardes plus anciennes sont supprimées à chaque exécution).
- Sauvegarde manuelle immédiate :
  `docker compose -f infra/docker-compose.yml --env-file infra/.env.production exec backup backup.sh`
- **Conserver hors du serveur**, dans un gestionnaire de mots de passe, une copie du fichier d'environnement. Deux
  valeurs sont indispensables : `BACKUP_PASSPHRASE` (sans elle, une sauvegarde est illisible) et `BETTER_AUTH_SECRET`
  (sans lui, les codes de double authentification enregistrés ne fonctionnent plus après une restauration).

## 5. Restauration

**Toujours vérifier d'abord dans une base temporaire** (aucun impact sur la production) :

```bash
docker compose -f infra/docker-compose.yml --env-file infra/.env.production exec backup restore.sh latest
# ou une sauvegarde précise : restore.sh backups/manga-20261107T023001Z.dump.enc
```

Le script restaure dans la base `manga_restore` (recréée à chaque fois), déchiffre les fichiers sans les remettre en
place, et compare le nombre de lignes de chaque table avec celui relevé au moment de la sauvegarde. Une mauvaise phrase
de passe fait échouer le déchiffrement avant toute écriture. Supprimer ensuite la base temporaire :
`docker compose ... exec postgres psql -U manga -d postgres -c 'DROP DATABASE manga_restore'`.

**Restauration réelle** (sinistre), sur le même serveur ou sur un serveur neuf installé comme en section 1 (sans l'étape
5) avec le fichier d'environnement conservé :

1. Arrêter ce qui écrit : `docker compose ... stop web worker scraper`.
2. `docker compose ... exec backup restore.sh latest --into-production`
   (écrase le contenu de la base `manga` et remet les fichiers dans le bucket).
3. Redémarrer : `docker compose ... up -d`, puis contrôler `/api/health` et se connecter au back-office.

**Exercice complet sur un poste de travail**, avec les données fictives laissées par `pnpm e2e` :
`bash infra/backup/drill.sh`. Il sauvegarde, restaure dans une base et un stockage vierges, démarre l'application dessus,
connecte le consultant et un client, et compare un livrable téléchargé à l'original. Le refaire tous les trois mois ;
résultats dans `docs/preuves/securite/07-sauvegarde-restauration.md`.

## 6. Incidents courants

| Symptôme | Cause probable | Action |
| --- | --- | --- |
| `/api/health` renvoie `worker: down` | Le worker est arrêté ou ne joint pas la base | `logs worker`, puis `restart worker` |
| Aucun email envoyé | Clé Brevo invalide, ou worker arrêté | `logs worker` ; vérifier `BREVO_API_KEY` ; les emails en échec sont rejoués par pg-boss |
| Le web ne démarre pas | Variable manquante ou valeur factice (message listant les **noms** concernés) | Corriger `infra/.env.production`, `up -d` |
| Certificat HTTPS non émis | DNS pas encore propagé, ports 80/443 fermés | Vérifier le DNS et le pare-feu, `logs caddy` |
| Collecte de données en échec | Site source qui bloque (403/429/CAPTCHA) : arrêt volontaire | Ne pas contourner ; voir le message d'erreur du job dans le back-office |
| Un client dit ne plus recevoir d'emails | Adresse dans la liste d'exclusion (désinscription, rebond) | Vérifier la table `Suppression` ; ne retirer qu'avec son accord |

## 7. Droits sur les données personnelles

Depuis la fiche prospect : **Exporter les données** (JSON complet) et **Anonymiser** (irréversible ; les factures sont
conservées). Voir le README, section « Exports et données personnelles ». Chaque action est inscrite dans le journal
d'audit. La déclaration auprès de l'ARTCI et les textes juridiques relèvent du client.

## 8. Accès temporaire pour un auditeur

Deux comptes à durée limitée, créés depuis le serveur uniquement (aucune page du site ne le permet) :

- **back-office en lecture seule** (`ADMIN_AUDIT`) : tout voir, ne rien modifier, exporter ni télécharger. Double
  authentification obligatoire à la première connexion. Chaque consultation et chaque refus sont inscrits au journal
  d'activité, rubrique « Audit externe » ;
- **client fictif** : deux hôtels fictifs, un dépôt validé et un rejeté, un livrable, deux messages.

```bash
docker compose <options habituelles> exec web pnpm audit:accounts 2026-12-31   # accès jusqu'à la fin de ce jour, 7 jours au plus
docker compose <options habituelles> exec web pnpm audit:revoke                # ferme tout, immédiatement
```

À savoir :

- L'auditeur **voit les vraies données** des prospects et des clients. N'ouvrir cet accès qu'à une personne tenue à la
  confidentialité, pour la durée strictement utile.
- Les mots de passe s'affichent **une seule fois**, dans le terminal ; la commande refuse une sortie redirigée. Les
  transmettre par un moyen privé, jamais dans le même message que l'adresse du site.
- Relancer `audit:accounts` ferme d'abord les comptes précédents.
- Passé la date, les deux comptes sont refusés sans aucune action. Lancer quand même `audit:revoke` à la fin de l'audit :
  il retire aussi le client fictif des écrans.
- Tant que `CLIENT_PORTAL_ENABLED=false`, le compte client ne peut pas se connecter.
- Le consultant reçoit un email de résultats à valider, au nom d'un « Hôtel fictif » : c'est normal.
- Aucun email ne part vers les adresses fictives (`@audit.invalid`), et aucune facture fictive n'est créée : la
  numérotation des factures reste sans trou.

## 9. Rotation des secrets

- `INTERNAL_API_TOKEN` / `INTERNAL_API_HMAC_SECRET` : changer dans `.env.production`, puis `up -d` (web et scraper
  doivent recevoir la même valeur).
- `BETTER_AUTH_SECRET` : déconnecte tout le monde (sessions invalidées) et rend inutilisables les doubles authentifications
  enregistrées, qu'il faut alors réinitialiser une par une. À ne changer qu'en cas de fuite.
- `TRACKING_HMAC_SECRET` : invalide les anciens liens de désinscription et de suivi des emails déjà envoyés.
- `BACKUP_PASSPHRASE` : les nouvelles sauvegardes utilisent la nouvelle ; **conserver l'ancienne** tant que des
  sauvegardes chiffrées avec elle existent (30 jours).
