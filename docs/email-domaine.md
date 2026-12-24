# Adresse email professionnelle du domaine

État constaté dans le DNS public le 24 décembre 2026, et ce qu'il reste à faire. Pour la délivrabilité en général
(montée en charge, webhook, contenu), voir `docs/deliverability.md`.

## Une seule adresse de contact à changer

L'email affiché dans le pied de page, la page Contact, les mentions légales, la politique de confidentialité, le chatbot,
la fiche transmise à Google et le bas des emails envoyés vient d'un seul champ : **Admin → Paramètres → Profil du
cabinet → Email de contact**. Aucun déploiement n'est nécessaire pour le changer.

Cette adresse est aussi l'**adresse de réponse** de tous les emails envoyés. L'expéditeur, lui, reste une adresse du domaine
déclarée chez Brevo (`EMAIL_FROM_TRANSACTIONAL`), sinon les emails partiraient en indésirables.

Avant le premier enregistrement des Paramètres, le site utilise `CONTACT_EMAIL` (fichier d'environnement du serveur).
Aucune adresse n'est écrite dans le code : `apps/web/test/contact-address.test.ts` le vérifie.

Les alertes du formulaire de contact partent, elles, vers `ADMIN_NOTIFICATION_EMAIL` (fichier d'environnement du serveur).

## Action à faire : créer `contact@mangaperformance.com`

Le domaine n'a **aucun enregistrement MX** : il ne peut recevoir aucun message, donc cette adresse n'existe pas encore.
Ne pas l'afficher avant d'avoir suivi ces étapes.

1. Créer la boîte chez un fournisseur de messagerie (par exemple Hostinger, où se trouve le domaine).
2. Ajouter dans le DNS les enregistrements **MX** donnés par ce fournisseur.
3. Compléter le SPF (voir ci-dessous).
4. Envoyer un message à l'adresse depuis une autre boîte, puis y répondre.
5. Tester l'envoi du site vers cette boîte (un seul message, sans rien changer au site) :
   `docker compose ... exec worker pnpm --filter @manga/worker email:test contact@mangaperformance.com`.
   Le message doit arriver hors des indésirables, et « Répondre » doit proposer l'adresse de contact actuelle.
6. Seulement ensuite : changer « Email de contact » dans l'admin, puis `CONTACT_EMAIL` et, si voulu,
   `ADMIN_NOTIFICATION_EMAIL` dans le fichier d'environnement (`up -d` pour appliquer).
7. Envoyer une demande depuis la page Contact et vérifier l'alerte, l'accusé de réception et le journal (« Emails »).

## Enregistrements DNS

| Rôle | Nom | État | Valeur |
|---|---|---|---|
| Réception (MX) | `@` | **à créer** | donnée par le fournisseur de la boîte |
| SPF | `@` (TXT) | en place pour Brevo | `v=spf1 include:spf.brevo.com ~all` |
| DKIM | `brevo1._domainkey`, `brevo2._domainkey` (CNAME) | en place pour Brevo | donnée par Brevo |
| DKIM de la boîte | donné par le fournisseur | **à créer** | donnée par le fournisseur de la boîte |
| DMARC | `_dmarc` (TXT) | en place, sans rapport | `v=DMARC1; p=none; adkim=r; aspf=r` |

- **SPF** : un seul enregistrement par domaine. Ajouter l'`include` du fournisseur de la boîte dans la ligne existante,
  sans en créer une deuxième : `v=spf1 include:spf.brevo.com include:<fournisseur> ~all`.
- **DMARC, étape 1** : quand la boîte existe, ajouter les rapports : `v=DMARC1; p=none; rua=mailto:contact@mangaperformance.com; adkim=r; aspf=r`.
- **DMARC, étape 2** : après 2 à 4 semaines de rapports sans anomalie, `p=quarantine; pct=25`, puis `pct=100`.
- **DMARC, étape 3** : `p=reject`, quand tous les envois légitimes passent SPF ou DKIM.

Vérifier : `nslookup -type=MX mangaperformance.com 1.1.1.1` et `nslookup -type=TXT mangaperformance.com 1.1.1.1`.
