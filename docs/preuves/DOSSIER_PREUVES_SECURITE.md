# Dossier de preuves de sécurité

**MANGA PERFORMANCE** · site, espace client et espace d'administration · contrôles du 24/12/2026

## En résumé

Dix contrôles ont été vérifiés. Neuf sont conformes dans la nouvelle version du site. Le dixième, la sauvegarde, est
conforme pour la copie et la restauration, mais les copies doivent encore être placées chez un autre fournisseur.

Cette version (`20b834a`) a été contrôlée sur un poste de développement, avec des données fictives. Au moment de la rédaction,
elle **n'est pas encore en ligne**. L'espace client restera fermé au public jusqu'à ce que les contrôles S1 à S9 soient
tous conformes en production.

| N° | Contrôle | Résultat | Reste à faire |
| --- | --- | --- | --- |
| S1 | [Tentatives de connexion répétées](securite/01-blocage-connexion.md) | Conforme | Rien |
| S2 | [Double authentification](securite/02-double-authentification.md) | Conforme dans le code | L'activer en production, puis enregistrer le téléphone du consultant |
| S3 | [Rôles et séparation des clients](securite/03-roles-et-separation.md) | Conforme | Rien |
| S4 | [Mot de passe oublié](securite/04-mot-de-passe-oublie.md) | Conforme | Rien |
| S5 | [Sessions](securite/05-sessions.md) | Conforme | Valider la durée de 7 jours pour les clients |
| S6 | [Journal d'activité](securite/06-journal-activite.md) | Conforme | Rien |
| S7 | [Sauvegarde et restauration](securite/07-sauvegarde-restauration.md) | **Partiel** | Ouvrir un stockage chez un autre fournisseur ; refaire l'essai avec la sauvegarde réelle |
| S8 | [Fichiers des clients](securite/08-fichiers-clients.md) | Conforme | Rien |
| S9 | [Exports et suppressions](securite/09-exports-et-suppressions.md) | Conforme | Rien |
| S10 | [Protections du navigateur et composants](securite/10-en-tetes-et-dependances.md) | Conforme | Rien |

## Détail

### S1 · Tentatives de connexion répétées

- **En place :** Un compte est bloqué 15 minutes après 5 mots de passe faux. La réponse ne révèle jamais si une adresse a un compte.
- **Vérification :** Tentatives réelles envoyées au serveur, réponses comparées.
- **Résultat :** Conforme, le 24/12/2026.
- **Reste à faire :** Rien.
- **Fiche détaillée :** [01-blocage-connexion.md](securite/01-blocage-connexion.md)

### S2 · Double authentification

- **En place :** Le consultant doit saisir, en plus du mot de passe, un code affiché sur son téléphone. Des codes de secours remplacent un téléphone perdu. Les clients peuvent l'activer s'ils le souhaitent.
- **Vérification :** Parcours complet dans un navigateur et tests automatisés.
- **Résultat :** Conforme dans le code, le 24/12/2026.
- **Reste à faire :** L'activer en production, puis enregistrer le téléphone du consultant.
- **Fiche détaillée :** [02-double-authentification.md](securite/02-double-authentification.md)

### S3 · Rôles et séparation des clients

- **En place :** Un client ne voit que les données de son entreprise. Seule la direction voit les livrables, messages et factures.
- **Vérification :** Deux entreprises fictives : l'une tente d'ouvrir les données de l'autre par appel direct.
- **Résultat :** Conforme, le 24/12/2026.
- **Reste à faire :** Rien.
- **Fiche détaillée :** [03-roles-et-separation.md](securite/03-roles-et-separation.md)

### S4 · Mot de passe oublié

- **En place :** Lien valable une heure et une seule fois. Le changement ferme toutes les sessions ouvertes.
- **Vérification :** Tests automatisés et essai dans un navigateur.
- **Résultat :** Conforme, le 24/12/2026.
- **Reste à faire :** Rien.
- **Fiche détaillée :** [04-mot-de-passe-oublie.md](securite/04-mot-de-passe-oublie.md)

### S5 · Sessions

- **En place :** Déconnexion obligatoire après 12 heures (consultant) ou 7 jours (clients). Un bouton ferme la session sur tous les appareils.
- **Vérification :** Sessions vieillies artificiellement, essai avec deux appareils.
- **Résultat :** Conforme, le 24/12/2026.
- **Reste à faire :** Valider la durée de 7 jours pour les clients.
- **Fiche détaillée :** [05-sessions.md](securite/05-sessions.md)

### S6 · Journal d'activité

- **En place :** Connexions, mots de passe, livrables, exports et suppressions sont enregistrés. Le consultant consulte ce journal ; personne ne peut le modifier depuis l'application.
- **Vérification :** Chaque événement est provoqué, puis le journal est comparé.
- **Résultat :** Conforme, le 24/12/2026.
- **Reste à faire :** Rien.
- **Fiche détaillée :** [06-journal-activite.md](securite/06-journal-activite.md)

### S7 · Sauvegarde et restauration

- **En place :** Copie chiffrée chaque nuit de la base et des fichiers, gardée 30 jours.
- **Vérification :** Restauration complète sur des machines vierges, connexion réussie ensuite.
- **Résultat :** **Partiel**, le 24/12/2026.
- **Reste à faire :** Ouvrir un stockage chez un autre fournisseur ; refaire l'essai avec la sauvegarde réelle.
- **Fiche détaillée :** [07-sauvegarde-restauration.md](securite/07-sauvegarde-restauration.md)

### S8 · Fichiers des clients

- **En place :** Stockage privé. Chaque téléchargement vérifie les droits et donne un lien valable 60 secondes. Taille et nature des fichiers contrôlées.
- **Vérification :** Lien expiré, lien donné à un autre compte, programme déguisé en PDF : tous refusés.
- **Résultat :** Conforme, le 24/12/2026.
- **Reste à faire :** Rien.
- **Fiche détaillée :** [08-fichiers-clients.md](securite/08-fichiers-clients.md)

### S9 · Exports et suppressions

- **En place :** Les exports vérifient les droits et sont enregistrés. Une suppression sensible demande une confirmation. Une facture émise ne peut pas être effacée.
- **Vérification :** Tests automatisés, dont des tentatives directes dans la base.
- **Résultat :** Conforme, le 24/12/2026.
- **Reste à faire :** Rien.
- **Fiche détaillée :** [09-exports-et-suppressions.md](securite/09-exports-et-suppressions.md)

### S10 · Protections du navigateur et composants

- **En place :** Connexion HTTPS imposée, protections contre le détournement de pages, composants sans vulnérabilité connue.
- **Vérification :** Contrôle de la configuration et de la liste publique des vulnérabilités.
- **Résultat :** Conforme, le 24/12/2026.
- **Reste à faire :** Rien.
- **Fiche détaillée :** [10-en-tetes-et-dependances.md](securite/10-en-tetes-et-dependances.md)

## Avant d'ouvrir l'espace client

1. Mettre cette version en ligne, avec l'espace client fermé et la double authentification obligatoire.
2. Enregistrer le téléphone du consultant et ranger les codes de secours en lieu sûr.
3. Ouvrir le stockage de sauvegarde chez un autre fournisseur.
4. Restaurer la sauvegarde réelle du site, base et fichiers, et noter le résultat dans la fiche S7.

## Autre point connu

L'accès technique au serveur accepte encore un mot de passe en plus de la clé. Il est recommandé de n'autoriser que la clé.

## Limites de ce dossier

Ces contrôles ont été faits par l'équipe de développement. Ils ne remplacent pas un test d'intrusion mené par un
spécialiste indépendant.
