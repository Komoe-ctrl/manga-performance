# S5 · Sessions

| | |
| --- | --- |
| Résultat | Conforme |
| Date | 24/12/2026 |
| Version du code | `20b834a` |
| Environnement | Poste de développement, données fictives |

## Ce qui est vérifié

- Consultant : déconnexion obligatoire après 12 heures. Clients : après 7 jours (durée proposée, à valider).
- « Se déconnecter » détruit la session sur le serveur : l'ancien cookie ne vaut plus rien.
- « Se déconnecter de tous les appareils » ferme toutes les sessions du compte, et seulement celles-là.
- Changer son mot de passe ferme les autres sessions.
- Cookie de session : illisible par le code de la page (HttpOnly), HTTPS seulement (Secure), SameSite=Lax.

## Comment

Tests automatisés avec des sessions vieillies artificiellement, et parcours avec deux appareils dans un navigateur.

Tests (dans `apps/web`) : `test/audit-2-securite.test.ts` (S5), `test/guards.test.ts`, `e2e/securite.spec.ts`.

## Ce que ce lot a corrigé

Le bouton « Se déconnecter de tous les appareils » n'existait pas.
