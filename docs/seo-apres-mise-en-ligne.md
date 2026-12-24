# Référencement : que faire après la mise en ligne

Guide pour le propriétaire du site. Les réglages techniques sont dans [`seo.md`](seo.md), les contenus à fournir dans
[`CONTENUS_A_FOURNIR.md`](../CONTENUS_A_FOURNIR.md).

## Calendrier

| Quand | Quoi |
| --- | --- |
| Tout de suite | Étapes 1 et 2 |
| Première semaine | Étape 3, puis premier contrôle (étape 4) |
| Un mois après | Deuxième contrôle (étape 4) |
| Dès que l'outil est choisi | Étape 5 |
| Chaque mois | Étape 7 |

## 1. Search Console

État au 24 décembre 2026 :

- [x] Propriété « Préfixe de l'URL » `https://mangaperformance.com` vérifiée, par la balise `GOOGLE_SITE_VERIFICATION`.
- [x] `sitemap.xml` envoyé. La Search Console affichait « Impossible de chercher », alors que le fichier est valide et
  répond correctement. À revoir au bout de quelques jours.
- [x] Accueil déjà présent dans Google.
- [ ] Indexation des autres pages à demander (étape 2).

Si « Impossible de chercher » persiste : ouvrir `https://mangaperformance.com/sitemap.xml` dans un navigateur, puis
renvoyer le sitemap depuis le menu **Sitemaps**.

**Facultatif : la propriété « Domaine ».** Elle couvre aussi `www` et les sous-domaines. Choisir **Ajouter une propriété →
Domaine**, saisir `mangaperformance.com`, puis ajouter dans le DNS, chez Hostinger, l'enregistrement TXT donné par
Google. Ne pas modifier les autres enregistrements TXT : ils servent aux emails.

Ne pas retirer `GOOGLE_SITE_VERIFICATION` du serveur : la propriété ne serait plus vérifiée.

## 2. Demander l'indexation

Dans la Search Console, coller l'adresse dans la barre du haut, attendre l'analyse, puis cliquer sur **Demander une
indexation**. Google limite le nombre de demandes par jour : continuer le lendemain si nécessaire.

- [x] `https://mangaperformance.com`
- [ ] `https://mangaperformance.com/a-propos`
- [ ] `https://mangaperformance.com/services/maitrise-des-couts`
- [ ] `https://mangaperformance.com/services/tableaux-de-bord-kpi`
- [ ] `https://mangaperformance.com/services/tresorerie`
- [ ] `https://mangaperformance.com/services/business-plan-bancable`
- [ ] `https://mangaperformance.com/contact`

Une demande n'est pas une garantie : l'indexation prend de quelques jours à plusieurs semaines. Refaire une demande pour
chaque nouvel article, ou quand une page change beaucoup.

## 3. Fiche Google Business Profile

À créer **par le client**, avec son propre compte Google, sur `https://business.google.com`. Google vérifie que
l'établissement existe, par téléphone, courrier ou vidéo.

- [ ] Nom : `MANGA PERFORMANCE`, sans mot-clé ajouté.
- [ ] Catégorie : « Consultant en gestion d'entreprise », ou la plus proche proposée.
- [ ] Adresse si vous recevez du public. Sinon, la masquer et indiquer la zone desservie.
- [ ] Téléphone, horaires et site : `https://mangaperformance.com`.
- [ ] Vraies photos : portrait, bureau, logo.

**Le nom, l'adresse et le téléphone doivent être strictement identiques à ceux du site.** En cas de changement, corriger
les deux le même jour. Demander ensuite un avis à de vrais clients. Ne jamais publier ni acheter de faux avis.

## 4. Contrôles à 7 et 30 jours

Ouvrir **Indexation → Pages** dans la Search Console, et noter :

| Contrôle | Pages indexées | Pages exclues | Raisons affichées |
| --- | --- | --- | --- |
| 7 jours | | | |
| 30 jours | | | |

Comment lire les raisons :

| Raison | Que faire |
| --- | --- |
| « Page avec redirection » | Rien, si c'est une adresse en `http://` ou `www` |
| « Exclue par la balise noindex » | Rien pour `/admin`, `/espace-client` ou `/blog` tant qu'il est vide. Pour toute autre page, prévenir le développeur |
| « Bloquée par le fichier robots.txt » | Rien pour `/admin`, `/espace-client` et `/api` |
| « Détectée » ou « Explorée, actuellement non indexée » | Attendre. Après 30 jours, enrichir la page : questions fréquentes, étude de cas |
| « Introuvable (404) », « Soft 404 » ou « Erreur de serveur » | Prévenir le développeur en donnant l'adresse |

## 5. Mesure d'audience

Aucun outil n'est actif. Choisir Plausible (payant, sans cookie ni bandeau) ou Google Analytics 4 (gratuit, avec un bandeau
d'accord), puis transmettre le nom du site ou l'identifiant `G-…` au développeur. L'activation demande de reconstruire le
site : voir [`seo.md`](seo.md). Mettre à jour la rubrique « Cookies » de la politique de confidentialité **avant**.

Vérifier ensuite chaque action, depuis un téléphone, en regardant le rapport en temps réel. Avec Google Analytics,
accepter d'abord le bandeau.

| Action à faire | Événement attendu | Vu |
| --- | --- | --- |
| Envoyer le formulaire de contact | `contact_form_sent` | |
| Toucher un bouton WhatsApp | `whatsapp_click` | |
| Toucher le numéro de téléphone | `phone_click` | |
| Toucher « Prendre rendez-vous » | `appointment_click` | |
| Toucher « Demander un diagnostic de gestion » | `diagnostic_click` | |
| S'inscrire à la newsletter | `newsletter_signup` | |

Déclarer ces événements comme objectifs dans Plausible, ou comme événements clés dans Google Analytics. Les demandes
envoyées par l'assistant du site ne déclenchent pas d'événement : les compter dans l'admin, écran Prospects.

## 6. Recherches à suivre

Dans la Search Console, **Performances → Résultats de recherche → Requêtes** :

- contrôle de gestion Abidjan
- consultant contrôle de gestion Abidjan
- cabinet d'audit et conseil en gestion Côte d'Ivoire
- tableau de bord financier PME
- diagnostic financier entreprise Abidjan
- maîtrise des coûts entreprise
- Manga Performance Abidjan

**À savoir sur la marque** : « Manga Performance » est en concurrence avec les sites de mangas. Le site se fera surtout
connaître par les recherches de métier et de lieu, et par « Manga Performance Abidjan ». Chaque article du blog devrait
donc répondre à une vraie question de dirigeant, et citer Abidjan ou la Côte d'Ivoire quand c'est naturel.

Une recherche faite sur votre propre téléphone est personnalisée. Se fier à la position moyenne de la Search Console.

## 7. Tableau de bord mensuel

À remplir le premier lundi du mois.

| Indicateur | Où le trouver | Mois 1 | Mois 2 | Mois 3 |
| --- | --- | --- | --- | --- |
| Pages indexées | Search Console, Pages | | | |
| Clics depuis Google | Search Console, Performances | | | |
| Affichages dans Google | Search Console, Performances | | | |
| Position moyenne sur les recherches suivies | Search Console, Requêtes | | | |
| Visiteurs | Outil de mesure | | | |
| Demandes par formulaire | Admin, Prospects | | | |
| Clics WhatsApp | Outil de mesure | | | |
| Clics sur le téléphone | Outil de mesure | | | |
| Taux de conversion | (formulaires + clics WhatsApp + clics téléphone) ÷ visiteurs | | | |
| Vitesse sur mobile | Search Console, Signaux Web essentiels | | | |

La Search Console n'affiche la vitesse qu'à partir d'un certain nombre de visites. En attendant, utiliser
`https://pagespeed.web.dev`. À la recette du 24 décembre 2026, sur un poste de test, l'accueil et une page service
obtenaient 99 sur 100 sur mobile.

Trois mois donnent une première tendance : ne pas tirer de conclusion d'une seule semaine.
