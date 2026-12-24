# S10 · Protections du navigateur et composants

| | |
| --- | --- |
| Résultat | Conforme |
| Date | 24/12/2026 |
| Version du code | `20b834a` |
| Environnement | Poste de développement, données fictives |

## Ce qui est vérifié

- HTTPS imposé pendant un an (HSTS), politique de contenu (CSP), affichage dans un cadre interdit, Referrer-Policy et Permissions-Policy.
- Le nom du logiciel utilisé n'est plus annoncé.
- Composants externes : aucune vulnérabilité connue au moment du contrôle. Une vulnérabilité haute ou critique bloque désormais toute mise à jour du code.

## Comment

Tests automatisés sur la configuration, commande `pnpm audit`, et contrôle automatique à chaque proposition de modification.

Tests (dans `apps/web`) : `test/security-headers.test.ts`, `.github/workflows/ci.yml`.

## Ce que ce lot a corrigé

Le contrôle des composants n'était pas automatique.
