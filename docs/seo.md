# Référencement et mesure d'audience

À faire après la mise en ligne (Search Console, fiche Google, suivi mensuel) : [`seo-apres-mise-en-ligne.md`](seo-apres-mise-en-ligne.md).

## Une seule adresse : `SITE_URL`

L'adresse publique du site est **`https://mangaperformance.com`** : https, sans www, sans barre finale.
Elle vient d'une seule variable, `SITE_URL`, utilisée par les adresses canoniques, `sitemap.xml`, `robots.txt`,
l'Open Graph, les données structurées et les liens des emails.

- En production, `infra/docker-compose.yml` la construit à partir de `APP_DOMAIN` et la transmet **au build et au démarrage**.
- Les pages sont fabriquées au build : changer `SITE_URL` demande de **reconstruire l'image**, un redémarrage ne suffit pas.
- Le build de production s'arrête si elle manque, n'est pas en https, ou contient `.example`, `localhost`, `127.0.0.1`,
  `trycloudflare.com` ou `vercel.app` (règle : `packages/core/src/site-url.ts`). Le serveur refuse aussi de démarrer.
- Construire en local : `SITE_URL=https://mangaperformance.com pnpm build`.

## Redirections

Elles sont faites par **Caddy** (`infra/Caddyfile`), avant Next.js : `http://` et `www.` renvoient en **une seule 301** vers
`https://mangaperformance.com`, chemin et paramètres conservés. La barre finale (`/services/`) est retirée par Next.js (308).

```sh
curl -sI "http://www.mangaperformance.com/services?a=1" | grep -iE "^HTTP|^location"
```

## Ce que voient les moteurs de recherche

| Élément | Fichier |
|---|---|
| Titres et descriptions des pages | `apps/web/src/lib/seo/pages.ts`, et `site.ts` pour les services |
| Titres et descriptions des articles | Admin, Blog |
| Sitemap (sans `/blog` ni `/references` tant qu'ils sont vides) | `apps/web/src/app/sitemap.ts` |
| Données structurées | `apps/web/src/lib/seo/json-ld.ts` |
| Nom, adresse, téléphone, consultant, réseaux sociaux | Admin, Paramètres, Profil du cabinet |
| Image de partage | `apps/web/src/app/opengraph-image.tsx` |

`/admin`, `/espace-client` et `/api` répondent toujours avec `X-Robots-Tag: noindex, nofollow`.

## Réglages (lus au build)

| Variable | Rôle |
|---|---|
| `SITE_INDEXABLE` | `true` par défaut en production. `false` sur une recette : tout le site est en `noindex` et `robots.txt` interdit tout |
| `GOOGLE_SITE_VERIFICATION` | Code de la balise Search Console. Vide : rien n'est affiché |
| `ANALYTICS_PROVIDER` | Vide (aucune mesure), `plausible` (sans cookie ni bandeau) ou `ga4` (chargé après accord du visiteur) |
| `PLAUSIBLE_DOMAIN` | Nom du site déclaré dans Plausible. Vide : le domaine du site |
| `GA4_ID` | Identifiant `G-…`, obligatoire avec `ga4` |

Après une modification dans le fichier d'environnement du serveur :

```sh
docker compose -f infra/docker-compose.yml --env-file infra/.env.production up -d --build web worker
```

## Événements de conversion

Seul le nom de l'action est envoyé, jamais une donnée personnelle : `contact_form_sent`, `newsletter_signup`,
`whatsapp_click`, `phone_click`, `appointment_click`, `diagnostic_click`. Dans Plausible, les déclarer comme objectifs (« Custom event ») ;
dans GA4, les marquer comme événements clés.
