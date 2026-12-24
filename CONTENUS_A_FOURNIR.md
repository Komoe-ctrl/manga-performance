# Contenus à fournir pour le site

État au 24 décembre 2026. Ce document liste tout ce que le cabinet doit fournir ou confirmer pour
`https://mangaperformance.com`.

**Comment faire** : se connecter à l'admin, ouvrir l'écran indiqué, remplir le champ, enregistrer. Le site est à jour
aussitôt. Un champ vide n'apparaît jamais sur le site : il porte le badge « Contenu manquant », visible seulement dans
l'admin.

**Priorités**

- **1** : avant d'annoncer le site au public.
- **2** : dans le premier mois.
- **3** : quand c'est prêt.

## Les priorités 1 en un coup d'œil

- [ ] Informations des mentions légales
- [ ] Politique de confidentialité, relue par un conseil
- [ ] Textes « Statut et périmètre » et « Confidentialité » de la page À propos
- [ ] Adresse email professionnelle
- [ ] Relecture des textes des quatre pages services
- [ ] Validation du texte du nouveau service « Audit & Contrôle interne », en brouillon
- [ ] Confirmation des informations déjà affichées
- [ ] Un vrai message envoyé depuis le formulaire en ligne, et reçu
- [ ] Sauvegardes copiées chez un autre fournisseur que le serveur
- [ ] Téléphone du consultant enregistré pour la double authentification

## 1. Coordonnées et identité

Où : **Paramètres → Profil du cabinet**

| À fournir | Champ | Format | Priorité |
| --- | --- | --- | --- |
| Adresse email professionnelle. L'adresse actuelle est une adresse Hotmail. **La boîte doit exister et recevoir des messages avant d'être affichée** : voir `docs/email-domaine.md` | Email de contact | `contact@mangaperformance.com` | 1 |
| Adresse exacte. Le site affiche seulement « Abidjan, Côte d'Ivoire » | Adresse | Commune, quartier, repère ou boîte postale | 2 |
| Page LinkedIn | LinkedIn | Lien complet, qui commence par `https://` | 3 |
| Choix entre « je » et « nous ». Le site parle à la première personne du singulier | Voix du site | « je » ou « nous » | 2 |

### À confirmer : ce qui est déjà affiché

| Information | Valeur affichée | Où la corriger |
| --- | --- | --- |
| Téléphone | Celui du pied de page | Paramètres → Profil du cabinet |
| Numéro WhatsApp et message prérempli | Le même numéro | Paramètres → WhatsApp |
| Horaires | Lundi – samedi, 8 h – 18 h (dimanche fermé) | À signaler au développeur : pas encore modifiable dans l'admin |
| Diplôme | MBA Audit & Contrôle de Gestion | À signaler au développeur |
| Secteurs accompagnés | PME et startups, hôtels, restaurants et bars, cliniques et centres médicaux | À signaler au développeur |
| Délai de réponse promis | « sous 24 h ouvrées » | À signaler au développeur |
| Réponses de l'assistant du site | À relire en posant chaque question proposée | À signaler au développeur |

Priorité 1 : ces informations sont publiques et engagent le cabinet.

## 2. Accueil

Où : **Paramètres → Pages publiques → Chiffres clés de l'accueil**

| À fournir | Champ | Format | Priorité |
| --- | --- | --- | --- |
| Années d'expérience. « 10+ » est affiché, à confirmer | Années d'expérience | Un nombre et un signe : `10+` | 1 |
| Nombre de missions, si vous pouvez le justifier | Missions réalisées | `25+` | 2 |
| Nombre de secteurs, si vous pouvez le justifier | Secteurs accompagnés | `4` | 2 |

« 50+ missions » et « 7 secteurs » ont été retirés, faute de confirmation.

## 3. Pages services

Où : **Paramètres → Pages publiques → Page « … »**. Les cinq pages ont les mêmes champs. Le bouton « Voir l'aperçu de la
page » montre le résultat avant d'enregistrer.

- Business plan bancable
- Tableaux de bord KPI
- Pilotage de la trésorerie
- Maîtrise des coûts
- Audit & Contrôle interne : **en brouillon, invisible du public**. Tous ses textes sont une proposition générale. Relisez-les,
  surtout « Ce qui n'est pas inclus » (ni audit légal des comptes, ni certification), puis cochez « Texte validé : publier ce
  service sur le site ». Priorité 1.

| À fournir, pour chaque page | Champ | Format | Priorité |
| --- | --- | --- | --- |
| Relecture du texte déjà affiché | Le problème traité, Les travaux réalisés, Les livrables remis | Texte court, puis une ligne par élément | 1 |
| Délai habituel | Délai indicatif | Une phrase | 2 |
| Documents que le client doit préparer | Informations attendues du client | Une ligne par élément | 2 |
| Ce que la prestation ne couvre pas | Ce qui n'est pas inclus | Une ligne par élément | 2 |
| Questions fréquentes | Question et Réponse, 1 à 4 | 3 ou 4 questions, avec des réponses courtes | 2 |
| Image d'un vrai livrable, anonymisée. En attendant, la page montre un exemple signalé « Exemple illustratif — données fictives » | Exemple de livrable, « Données anonymisées et autorisées » | PNG ou JPG, sans nom, logo ni montant reconnaissable | 2 |
| Cas client résumé | Cas client : client, Cas client : résumé, « Autorisation écrite du client obtenue pour ce cas » | Voir ci-dessous | 2 |

### Études de cas : trois à fournir

Deux emplacements existent :

- **version complète** : **Marketing → Références → Études de cas**. Champs : secteur, taille, contexte, problème, méthode,
  livrable, résultats, source ou justification du résultat. Elle s'affiche sur la page Références ;
- **version courte** : sur la page du service concerné, quand ses deux champs sont remplis et l'autorisation cochée.

Dans les deux cas, le site refuse de publier sans l'autorisation écrite du client, et un résultat sans sa source.

- **Client** : une description sans nom, par exemple « Hôtel de taille moyenne, Abidjan ».
- **Résumé** : la situation de départ, le travail réalisé, le résultat constaté. 1 000 caractères au plus.
- Pas de nom, de montant ni de détail qui permette de reconnaître l'entreprise. Demandez son accord même si le texte est
  anonyme.
- Un chiffre de résultat ne se publie que s'il est réel et que vous pouvez le prouver.

## 4. Formules d'accompagnement

Où : **Paramètres → Pages publiques → Formule « … »**. Trois formules : Diagnostic Express, Pilotage Complet, Abonnement
Mensuel. Le nom, la durée et le résumé sont déjà affichés, à confirmer.

| À fournir, pour chaque formule | Champ | Format | Priorité |
| --- | --- | --- | --- |
| Prix ou fourchette | Prix indicatif ou fourchette | Montant en FCFA, en précisant hors taxes ou non. Vide : « Sur devis » | 2 |
| Ce que la formule couvre | Périmètre | Quelques phrases | 2 |
| Ce que le client reçoit | Livrables | Une ligne par élément | 2 |
| Conditions de paiement | Modalités de paiement | Acompte, solde, moyens acceptés | 2 |
| Délais | Délais de livraison | Une phrase | 2 |
| Ce qu'il faut pour commencer | Conditions d'intervention | Quelques phrases | 2 |
| Ce que le client doit faire ou fournir | Responsabilités du client | Une ligne par élément | 2 |
| Révisions | Nombre de révisions incluses | Un nombre | 3 |
| Ce qui n'est pas compris | Limites, ce qui n'est pas inclus | Une ligne par élément | 2 |

## 5. Page À propos

Où : **Paramètres → Pages publiques → Page « À propos »**

| À fournir | Champ | Format | Priorité |
| --- | --- | --- | --- |
| Forme d'exercice et ce que le cabinet ne propose pas, par exemple les activités réservées à une profession réglementée. À faire relire par un conseil | Statut et périmètre d'intervention | Un ou deux paragraphes | 1 |
| Engagement sur les données confiées par les clients | Engagement de confidentialité | Un paragraphe | 1 |
| Relecture | Ce que vous obtenez, Méthode d'intervention | Une ligne par élément | 2 |

## 6. Références et témoignages

Où : **Marketing → Références**

Tant qu'aucune référence autorisée n'est publiée, la page s'appelle « Nos secteurs d'intervention », le menu affiche
« Secteurs », et Google ne la propose pas.

| À fournir | Champ | Format | Priorité |
| --- | --- | --- | --- |
| FELKAT : logo et autorisation. La fiche existe, en brouillon et invisible du public | Logo, « Le client autorise la citation de son nom et de son logo », « Publiée sur le site » | Logo PNG ou JPG, **accord écrit** conservé par le cabinet | 2 |
| FELKAT : relecture de la description | Description courte | 500 caractères au plus | 2 |
| Trois témoignages réels | Citation, Auteur, Fonction, Entreprise | 800 caractères au plus, avec les mots du client | 2 |

Pour chaque témoignage, il faut **deux accords écrits** : celui de l'auteur, et celui de l'entreprise pour l'usage de son
nom. L'entreprise doit d'abord être créée comme référence. Le site refuse la publication sans ces accords.

## 7. Blog

Où : **Marketing → Blog**. La rubrique reste invisible tant qu'aucun article n'est publié.

| À fournir | Champ | Format | Priorité |
| --- | --- | --- | --- |
| Le texte des quatre articles créés en brouillon (tableau de bord de gestion, charges et marge, trésorerie sur 90 jours, contrôles internes). Le titre, le plan et les champs Google sont prêts, à relire | Contenu, Extrait | Remplacer chaque « [À compléter…] » : tant qu'il en reste un, l'article ne s'affiche pas | 2 |
| Image de couverture | Couverture | PNG ou JPG dont vous avez les droits | 3 |
| Titre et description pour Google des articles suivants | Meta title, Meta description | Environ 60 et 150 caractères | 2 |

## 8. Mentions légales

Où : **Paramètres → Pages publiques → Mentions légales**

| À fournir | Champ | Priorité |
| --- | --- | --- |
| Dénomination exacte, si elle diffère du nom du cabinet | Dénomination | 1 |
| Forme juridique | Forme juridique | 1 |
| Capital, si le cabinet est une société | Capital (si société) | 1 |
| Adresse de l'éditeur | Adresse de l'éditeur | 1 |
| Numéro RCCM ou équivalent | Numéro RCCM | 1 |
| Numéro de compte contribuable | Compte contribuable (NCC) | 1 |
| Personne responsable du contenu | Directeur ou responsable de la publication | 1 |
| Hébergeur : nom, adresse et contact, à recopier depuis les mentions légales de Hostinger, qui héberge le serveur | Hébergeur : nom, adresse, contact | 1 |
| Texte sur la propriété intellectuelle | Propriété intellectuelle | 2 |

Tant que la forme juridique, le RCCM ou le NCC manque, le tableau de bord affiche « Mentions légales incomplètes ».

## 9. Politique de confidentialité

Où : **Paramètres → Pages publiques → Politique de confidentialité**. Une rubrique vide n'est pas affichée.

Les rubriques qui décrivent des faits sont **déjà remplies et affichées**, d'après ce que le site fait réellement. Trois
rubriques juridiques restent à écrire par le cabinet ou son conseil, et sont masquées : **Responsable du traitement**,
**Base légale de chaque traitement**, **Vos droits**. Faites relire l'ensemble, puis cochez « Politique validée » : l'alerte
du tableau de bord disparaît. Priorité **1**.

| Rubrique | Ce que fait le site |
| --- | --- |
| Responsable du traitement | Le cabinet, à désigner précisément |
| Données collectées | Formulaire de contact : nom, email, téléphone, secteur, besoin, message. Assistant : nom, email ou téléphone, besoin, question posée. Newsletter : email. Espace client : nom, email, messages et fichiers échangés |
| Finalités | Répondre aux demandes, envoyer la newsletter, fournir l'espace client, protéger le site |
| Base légale | Le formulaire de contact demande un accord par une case à cocher. La newsletter demande une confirmation par email |
| Durées de conservation | Inscription à la newsletter non confirmée : supprimée après 7 jours. Prospects perdus : durée à choisir (voir ci-dessous). Sauvegardes chiffrées : 30 jours |
| Destinataires | Prestataires techniques : Hostinger (serveur), Brevo (envoi des emails), Cloudflare (protection contre les robots) |
| Sécurité | Connexion chiffrée, mots de passe protégés, sauvegardes chiffrées, espaces clients séparés |
| Vos droits (loi ivoirienne n° 2013-450) | L'admin permet d'exporter ou d'anonymiser les données d'un contact à sa demande |
| Cookies et mesure d'audience | Aucune mesure d'audience aujourd'hui. À mettre à jour si un outil est choisi |

À décider en même temps :

- [ ] **Durée de conservation des prospects perdus** : **Paramètres → Données personnelles**, un nombre de mois. Vide,
  rien n'est effacé. La durée choisie s'ajoute toute seule à la politique publiée. Priorité 1.
- [ ] **Durée de conservation du journal d'activité**, qui contient des adresses IP : aucune limite aujourd'hui. Priorité 1.
- [ ] **Formalités auprès de l'ARTCI** : à vérifier avec un conseil, pour le site, la newsletter et l'espace client. Priorité 1.

## 10. Facturation

Où : **Paramètres → Facturation**. À remplir avant d'émettre la première facture.

| À fournir | Champ | Priorité |
| --- | --- | --- |
| Assujettissement à la TVA et taux. 18 % est proposé par défaut | TVA par défaut (%) | 1 |
| Mentions obligatoires, à confirmer avec le comptable | Mentions sur les factures | 1 |
| Banque et numéro de compte | Coordonnées bancaires | 1 |

La facture normalisée électronique (FNE) n'est pas reliée au site : vérifier avec le comptable comment l'émettre.

## 11. Choix à faire

| Question | Aujourd'hui | Priorité |
| --- | --- | --- |
| Quel outil de mesure d'audience ? Plausible : payant, sans cookie ni bandeau. Google Analytics 4 : gratuit, avec un bandeau d'accord | Aucun : les visites ne sont pas comptées | 2 |
| Un agenda en ligne pour les rendez-vous, comme Calendly ? | Appel ou email | 3 |
| Les relances des prospects : un rappel pour vous, ou un email automatique au prospect ? | Un rappel pour vous | 3 |
| La newsletter : un envoi à chaque article, ou des envois manuels ? | À décider avant la première campagne | 3 |
| Une version anglaise du site ? | Français seulement | 3 |
| Quelles sources pour la recherche automatique de prospects ? À vérifier avec un conseil | Aucune source réelle branchée | 3 |

## 12. Accès et sécurité

- [ ] Envoyer un vrai message depuis la page Contact, puis vérifier l'admin et la boîte email. Priorité 1.
- [ ] Accès d'un auditeur, si un nouvel audit est prévu : donner son nom et la date de fin (7 jours au plus). Il verra les vraies données : lui faire signer un engagement de confidentialité avant. Priorité 2.
- [ ] Garder une copie de la clé d'accès au serveur (fichier `manga_vps`) dans un endroit sûr, hors de l'ordinateur : le mot de passe ne fonctionne plus. Priorité 1.
- [ ] Dire quand ouvrir l'espace client au public : il est fermé aujourd'hui. Priorité 2.
- [ ] Confirmer la durée d'une session client : 7 jours aujourd'hui, puis nouvelle connexion. Priorité 2.
- [ ] Installer une application d'authentification avant la prochaine connexion à l'admin : elle est désormais obligatoire. Garder les codes de secours en lieu sûr. Priorité 1.
- [ ] Ouvrir un stockage de sauvegarde chez un autre fournisseur. Priorité 1.
- [ ] Activer les sauvegardes automatiques du serveur dans Hostinger. Priorité 1.
- [ ] Conserver la phrase secrète des sauvegardes ailleurs que sur le serveur : sans elle, une sauvegarde est inutilisable. Priorité 1.
