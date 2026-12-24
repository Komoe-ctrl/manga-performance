# Lot 3 : crédibilité commerciale

Contrôles du 24 décembre 2026, sur une base de test. Les pages photographiées ne contiennent aucune donnée de client.

| Point | Ce qui est vérifié | Preuve |
| --- | --- | --- |
| 3.1 Service « Audit & Contrôle interne » | En brouillon : la page répond 404, et rien ne l'annonce sur l'accueil, la liste des services, le pied de page, le chatbot ni le plan du site. Une fois publiée depuis l'admin, elle apparaît partout, avec ses données structurées | `e2e/commercial.spec.ts`, `service-audit-controle-interne.png` (page publiée pour le test, puis dépubliée) |
| 3.1 Texte | Aucun chiffre, aucun résultat client ; les limites disent que ce n'est ni un audit légal des comptes ni une certification | `test/commercial-content.test.ts` |
| 3.2 Exemples de livrables | Un aperçu par service, avec « Exemple illustratif — données fictives » ; il ne répète pas la liste des livrables ; les totaux sont justes ; pas de débordement à 360 px | `apercu-*.png`, mêmes tests |
| 3.2 Image réelle | Refusée par le serveur sans « Données anonymisées et autorisées » ; contrôlée à l'envoi ; l'ancienne image est effacée | `test/commercial-content.test.ts` |
| 3.2 Accueil | `HeroVisual` : photo et courbe décorative, sans chiffre. Les chiffres clés viennent des Paramètres | Lecture du code |
| 3.3 Formules | Deux champs ajoutés : conditions d'intervention, responsabilités du client. Un champ vide est masqué ; sans prix, « Sur devis » | `test/commercial-content.test.ts` |
| 3.4 Études de cas | Publication refusée sans autorisation écrite, ou si un résultat n'a pas de source, par le serveur et par la base | `test/commercial-content.test.ts` |
| 3.4 Page Références | Sans référence publiée : « Nos secteurs d'intervention », `noindex`, absente du plan du site, menu « Secteurs » | `references-sans-reference.png`, `e2e/commercial.spec.ts` |
| 3.5 Blog | Quatre brouillons (titre, catégorie, plan, champs SEO). Un plan publié par erreur reste masqué | `test/commercial-content.test.ts` |

Rejouer : `pnpm --filter @manga/web test commercial-content` et `pnpm e2e commercial --project=chromium`.
