# Formulaire de contact et newsletter

| | |
| --- | --- |
| Résultat | Tests automatisés : **conformes**. Essai réel en production : **à faire** |
| Date | 24/12/2026 |
| Version du code | `831da6f` |
| Environnement | Poste de développement, boîte de test locale, données fictives |

## Formulaire de contact

| Étape | Résultat constaté |
| --- | --- |
| Enregistrement | Le prospect apparaît dans l'admin, avec sa source et la date de son accord |
| Alerte au consultant | Email reçu dans la boîte de test |
| Accusé de réception au prospect | Email reçu : « Nous avons bien reçu votre demande », réponse sous 24 h ouvrées, date et sujet. Le message saisi n'est pas recopié |
| Réponse à cet email | Part vers l'adresse de contact du cabinet |
| Traçabilité | Les deux envois figurent dans le journal d'activité, rubrique « Emails » |
| Email impossible à envoyer | La demande reste enregistrée. Alerte sur le tableau de bord et dans les notifications |
| Base indisponible | Le visiteur voit une erreur, jamais « Votre message a été envoyé ». Son texte reste dans le formulaire |

« Envoyé » signifie que le service d'envoi a accepté l'email. Une adresse qui n'existe pas ne sera signalée qu'une fois le
retour d'information de Brevo activé (`docs/deliverability.md`).

Une même adresse reçoit au plus 3 accusés par jour, pour que le formulaire ne serve pas à inonder la boîte d'un tiers.

## Newsletter

Inscription, email de confirmation, inscription effective après le clic, puis désinscription en un clic : conforme.

## Tests

Dans `apps/web` : `e2e/recette.spec.ts`, `test/leads.test.ts`, `test/newsletter.test.ts`. Dans `apps/worker` :
`test/handlers.test.ts`.

## Essai réel en production

À remplir après la mise en ligne, avec une adresse de test.

| Contrôle | Résultat |
| --- | --- |
| Date et heure de l'envoi | |
| Prospect visible dans l'admin | |
| Alerte reçue par le consultant, hors des indésirables | |
| Accusé reçu par le prospect, hors des indésirables | |
| Deux lignes « Email envoyé » dans le journal | |
