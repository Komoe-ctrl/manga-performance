# Recette avant lancement

Recette du 24/12/2026, mise à jour le même jour après le second audit (lots 0 à 4).
Gravités : **Bloquante** (pas de lancement), **Majeure** (à corriger avant le lancement), **Moyenne** (correction
planifiée), **Mineure** (détail).

## Synthèse

- Aucune anomalie bloquante connue. Une vérification reste à faire à la main : l'envoi d'un vrai message depuis le
  formulaire en ligne (V1).
- Second audit : dix anomalies. Pour chacune, le travail de développement est terminé. **Trois sont closes, sept
  attendent le client** (tableau ci-dessous).
- Trois anomalies majeures restent ouvertes. Aucune ne se règle dans le code : mentions légales à fournir (n° 12),
  connexion au serveur par mot de passe (n° 13), sauvegardes sur le même serveur que la base (n° 14).

## Anomalies du second audit

| | Anomalie relevée | Statut | Ce qui a été fait | Ce qui reste, et qui | Preuve |
| --- | --- | --- | --- | --- | --- |
| A1 | Contradiction dans le texte de connexion à l'admin | **Corrigé, en ligne** | « Accès strictement réservé au consultant et aux administrateurs habilités. » | Rien | [Capture](captures/connexion-admin-1280.jpg) |
| A2 | Sécurité et séparation effective des accès | **Corrigé et démontré, en ligne** | Dix contrôles, dont neuf conformes. Double authentification obligatoire. Espace client fermé au public. Comptes d'audit temporaires | Client : sauvegardes chez un autre fournisseur, téléphone du consultant à enregistrer | [Dossier de preuves](../preuves/DOSSIER_PREUVES_SECURITE.md), [comptes d'audit](../preuves/lot4/README.md) |
| A3 | Adresse Hotmail toujours utilisée | **En attente du client** | L'adresse se change en un seul endroit, dans l'admin, pour tout le site et les emails | Client : créer la boîte `contact@mangaperformance.com` et confirmer qu'elle reçoit et envoie | [`../email-domaine.md`](../email-domaine.md), `test/contact-address.test.ts` |
| A4 | Références sans cas clients | **En attente du client** | Emplacement pour les études de cas, publication refusée sans autorisation écrite. Sans référence, la page s'appelle « Nos secteurs d'intervention » et reste hors de Google | Client : trois études de cas, autorisation de FELKAT | [Lot 3](../preuves/lot3/README.md), [capture](captures/references-1280.jpg) |
| A5 | Mentions légales incomplètes | **En attente du client** | Tous les champs existent ; un champ vide est masqué et signalé dans l'admin | Client : forme juridique, RCCM, NCC, adresse, hébergeur | [Capture](captures/mentions-legales-1280.jpg) |
| A6 | Politique de confidentialité trop succincte | **En attente du client** | Les rubriques de fait sont rédigées et en ligne | Client et son conseil : responsable du traitement, bases légales, droits, durées | [Capture](captures/confidentialite-1280.jpg) |
| A7 | Blog sans articles | **En attente du client** | Quatre articles préparés en brouillon (titre, plan, champs Google). Rubrique hors du menu tant qu'elle est vide | Client : écrire les textes | [Lot 3](../preuves/lot3/README.md) |
| A8 | Exemples de prestations redondants | **Corrigé, en ligne** | Un aperçu différent par service, signalé « Exemple illustratif — données fictives » | Rien d'obligatoire. De vrais livrables anonymisés peuvent les remplacer | [Lot 3](../preuves/lot3/README.md), [capture](captures/service-1280.jpg) |
| A9 | Pas d'offre autonome Audit & Contrôle interne | **Corrigé côté développement, en attente du client** | Service complet, en brouillon | Client : relire le texte, puis cocher « publier » | [Capture de la page](../preuves/lot3/service-audit-controle-interne.png) |
| A10 | Formulaire non testé en conditions réelles | **Corrigé côté développement, essai réel à faire** | Accusé de réception, suivi de chaque email, erreur affichée si la demande n'est pas enregistrée | Client : envoyer un vrai message (V1) | [Parcours testé](../preuves/contact/01-parcours-contact-newsletter.md) |

## Scénarios vérifiés

| Fonctionnalité | Résultat | Preuve |
| --- | --- | --- |
| Formulaire de contact : prospect en base et email au consultant | Réussi en local, bout en bout jusqu'au fournisseur d'emails | `e2e/recette.spec.ts` |
| Réception réelle des emails | Réussi pour les emails de test : remis à la boîte du consultant le 17/12/2026, l'un ouvert (journal Brevo). **Reste V1** | Journal Brevo |
| Formulaire incomplet : message sous chaque champ, focus sur la première erreur, rien n'est envoyé | Réussi | `e2e/recette.spec.ts` |
| WhatsApp : tous les boutons, bon numéro, message prérempli | Réussi, en local et en ligne | `e2e/recette.spec.ts`, crawl du site en ligne |
| Rendez-vous : appel, email avec objet, lien depuis l'accueil | Réussi | `e2e/recette.spec.ts` |
| Newsletter : inscription, email, double confirmation, désinscription | Réussi | `e2e/recette.spec.ts` |
| Démonstration | Sans objet : page retirée à la demande du propriétaire | |
| Espace client : pages protégées sans session, mauvais mot de passe, connexion, déconnexion | Réussi | `e2e/recette.spec.ts` |
| Aucune donnée d'un autre client | Réussi | `test/client-isolation.test.ts`, `test/isolation.test.ts` |
| Liens internes : aucun lien cassé, aucune redirection en chaîne | Réussi, en local et en ligne | `e2e/recette.spec.ts` |
| Boutons et liens des 14 pages publiques : aucun sans action | Réussi | `e2e/recette.spec.ts` |
| Comptes d'audit : création, lecture seule, expiration, fermeture | Réussi en local | [`../preuves/lot4/`](../preuves/lot4/README.md) |
| Affichage à 360, 390, 768, 1280 et 1536 px, 11 pages, Chromium, Firefox et WebKit (Safari) | Réussi | `e2e/affichage.spec.ts`, [`captures/`](captures/) |
| Menu mobile, assistant, formulaire au clavier, boutons d'au moins 44 px | Réussi | `e2e/affichage.spec.ts` |
| Restauration d'une sauvegarde sur une base vierge | Réussi : 2,9 s, 43 tables sur 43 | [`../securite.md`](../securite.md) |

### Vérification à faire à la main

**V1. Message réel depuis le formulaire en ligne.** L'anti-spam empêche un robot de le faire, et c'est son rôle.
Remplir le formulaire de `https://mangaperformance.com/contact`, puis vérifier que le prospect apparaît dans l'admin et
que l'email arrive dans la boîte du consultant (regarder aussi les indésirables). Sans réception, l'anomalie serait
**bloquante**.

## Anomalies

| N° | Page ou fonctionnalité | Description | Gravité | Responsable | Statut | Preuve |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Formulaires publics | Un visiteur rapide était refusé (« Vérification anti-spam échouée ») : le formulaire n'attendait pas la réponse de l'anti-spam | Majeure | Développeur | Corrigé | `e2e/recette.spec.ts`, anti-spam ralenti exprès |
| 2 | Dépendances | 20 vulnérabilités connues : 2 critiques, 9 hautes, 9 modérées | Majeure | Développeur | Corrigé | `pnpm audit` : 0 |
| 3 | Site public, téléphone | Boutons et champs trop petits pour le doigt (24 à 40 px) : menu, champs, réseaux sociaux, « Retour en haut », afficher le mot de passe | Moyenne | Développeur | Corrigé | `e2e/affichage.spec.ts` |
| 4 | Pied de page | « Retour en haut » caché sous les boutons flottants à 390 et 768 px | Moyenne | Développeur | Corrigé | `e2e/affichage.spec.ts` |
| 5 | Toutes les pages publiques | L'anti-spam (plus de 800 Ko) se chargeait à l'ouverture de la page, même sans formulaire à l'écran | Moyenne | Développeur | Corrigé | `e2e/recette.spec.ts`, mesures ci-dessous |
| 6 | Pages services | Le texte arrivait après le squelette de la page, qui se décalait par moments (2 mesures sur 3 pendant la recette) | Moyenne | Développeur | Corrigé | Mesures ci-dessous |
| 7 | Toutes les pages publiques | Module de connexion et vérification de session chargés pour rien ; icône d'onglet de 160 Ko | Mineure | Développeur | Corrigé | Mesures ci-dessous |
| 8 | Formulaires, iPhone | Texte des champs sous 16 px : Safari zoomait à chaque saisie | Moyenne | Développeur | Corrigé | `components/ui/field.tsx` |
| 9 | Formulaires | Champs en erreur non signalés aux lecteurs d'écran | Mineure | Développeur | Corrigé | `e2e/recette.spec.ts` |
| 10 | Données personnelles | Aucune purge des prospects perdus. La durée se choisit dans l'admin ; vide, rien n'est effacé | Moyenne | Développeur, puis Client pour la durée | Corrigé, durée à choisir | `worker/test/retention.test.ts` |
| 11 | Espace client | Aucun moyen de le fermer au public | Moyenne | Développeur | Corrigé (`CLIENT_PORTAL_ENABLED`) | `test/two-factor-policy.test.ts` |
| 12 | Mentions légales, confidentialité | Informations de l'entreprise et texte juridique non fournis : les champs vides sont masqués | Majeure | Client | Ouvert | Admin, badge « Contenu manquant » |
| 13 | Serveur | Le compte `root` accepte une connexion par mot de passe depuis Internet | Majeure | Développeur, avec l'accord du Client | Ouvert | Configuration SSH du serveur |
| 14 | Sauvegardes | Stockées sur le même serveur que la base | Majeure | Client (option de l'hébergeur) | Ouvert | [`../securite.md`](../securite.md) |
| 15 | Administration | Double authentification facultative, choix du propriétaire | Moyenne | Développeur | Corrigé, en ligne | `docs/preuves/securite/02-double-authentification.md` |
| 16 | Emails | Webhook Brevo non déclaré : les rebonds et les plaintes ne reviennent pas dans l'application | Moyenne | Développeur, avec l'accord du Client | Ouvert | [`../deliverability.md`](../deliverability.md) |
| 17 | Contact | Adresse publique `hotmail.com` : le domaine n'a pas encore de boîte de réception | Moyenne | Client | Ouvert | [`../email-domaine.md`](../email-domaine.md) |
| 18 | Mesure d'audience | Aucun outil choisi, donc aucune mesure | Moyenne | Client | Ouvert | [`../seo.md`](../seo.md) |
| 19 | Fichiers en production | Le dépôt d'un vrai fichier (couverture, livrable) n'a pas encore été essayé en ligne | Moyenne | Client | À vérifier | Réussi en local, `e2e/client-delivery.spec.ts` |
| 20 | Admin, Paramètres | Le choix d'un logo n'enregistre que le nom du fichier | Moyenne | Développeur | Ouvert, planifié | `components/settings/settings-form.tsx` |
| 21 | Rendez-vous | Appel ou email seulement, pas d'agenda en ligne | Mineure | Client | Ouvert | Page Contact |
| 22 | Pied de page, Contact | Horaires non modifiables dans l'admin | Mineure | Développeur | Ouvert | `lib/content/site.ts` |
| 23 | Logo | Le mot « Performance », en or sur blanc, est peu contrasté. Charte du client, exception admise pour un logo | Mineure | Client | Accepté | Lighthouse |
| 24 | Titres Google | Cinq titres imposés font de 61 à 68 caractères et peuvent être coupés | Mineure | Client | Accepté | [`../seo.md`](../seo.md) |
| 25 | Adresses inexistantes sous `/services/` et `/blog/` | La page « introuvable » s'affiche, mais avec le code 200 au lieu de 404. Comportement documenté de Next.js ; `noindex` la tient hors de Google | Mineure | Développeur | Accepté | Vérifié en ligne |
| 26 | Admin | Aucun menu ne mène à la page qui active la double authentification : il faut saisir `/admin/securite` | Mineure | Développeur | Corrigé (menu « Sécurité du compte ») | `src/lib/nav.ts` |

## Performance

Lighthouse, profil mobile, médiane de cinq mesures par page. Les deux versions ont été compilées pour la production et
mesurées sur le même poste, l'une après l'autre.

| Page | Version | Performance | Accessibilité | Bonnes pratiques | SEO | Affichage du contenu principal | Poids |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Accueil | Avant | 85 | 97 | 96 | 100 | 3,1 s | 1 461 Ko |
| Accueil | **Après** | **99** | 97 | 96 | 100 | 1,1 s | 459 Ko |
| Page service | Avant | 100 | 96 | 96 | 100 | 0,9 s | 611 Ko |
| Page service | **Après** | **99** | 96 | 96 | 100 | 0,8 s | 458 Ko |

Objectifs atteints (85, 95, 95 et 100). Points restants : contraste du logo (n° 23) et un avertissement du navigateur sur
la politique de sécurité (CSP). La démonstration est retirée, donc non mesurée.

Une mesure depuis un poste protégé par l'antivirus RAV sous-estime le site en ligne : il intercepte le HTTPS et retire
la compression. Le serveur compresse bien (158 Ko deviennent 26 Ko).

## Grille de validation avant lancement

- [ ] 1. Toutes les pages principales sont finalisées et cohérentes. *Il manque les mentions légales (n° 12).*
- [x] 2. Aucun lien important ne mène à une erreur.
- [ ] 3. Le formulaire de contact est testé avec réception réelle des messages. *Reste la vérification V1.*
- [x] 4. Les liens WhatsApp et de rendez-vous fonctionnent.
- [x] 5. L'affichage est correct sur ordinateur et téléphone.
- [x] 6. Les données fictives sont clairement identifiées. *Seuls restent les exemples de livrables, signalés « données fictives ».*
- [ ] 7. Les mentions légales et la politique de confidentialité sont vérifiées. *n° 12.*
- [x] 8. Les sauvegardes et la restauration sont testées.
- [ ] 9. Les accès à l'admin et à l'espace client sont sécurisés. *Admin et espace client : oui. Reste l'accès technique au serveur (n° 13).*
- [ ] 10. Les anomalies bloquantes et majeures sont corrigées. *Restent les n° 12, 13 et 14.*
- [ ] 11. Le référencement de base et la mesure d'audience sont opérationnels. *Référencement fait, mesure d'audience à choisir (n° 18).*
- [ ] 12. Le propriétaire du site a validé la recette par écrit.
