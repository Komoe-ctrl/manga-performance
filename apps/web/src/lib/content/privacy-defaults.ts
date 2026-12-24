/*
 * Politique de confidentialité : textes d'origine, modifiables dans l'admin. Ils ne décrivent que ce que le site fait
 * réellement (formulaires, tâches de purge, cookies, prestataires techniques). Les formulations juridiques restent un
 * texte provisoire entre crochets, donc masqué au public, jusqu'à ce que le cabinet ou son conseil les fournisse.
 */

const lines = (...items: string[]) => items.map((item) => `• ${item}`).join("\n");

/** Date de rédaction des textes d'origine ; ensuite, le serveur note le jour de chaque modification. */
export const PRIVACY_TEXTS_DATE = "2026-12-24";

const cookies = (analytics: string | undefined): string =>
  [
    "Aucun cookie publicitaire n'est utilisé. Un cookie strictement nécessaire garde votre session ouverte après une connexion à l'espace client. Le contrôle anti-robot des formulaires est assuré par Cloudflare Turnstile.",
    analytics === "ga4"
      ? "La fréquentation est mesurée avec Google Analytics, seulement si vous l'acceptez. Vous pouvez changer d'avis à tout moment avec le lien « Gérer les cookies »."
      : analytics === "plausible"
        ? "La fréquentation est mesurée avec Plausible, sans cookie."
        : "Aucun outil de mesure d'audience n'est utilisé.",
  ].join("\n");

export const privacyDefaults = (analytics = process.env.NEXT_PUBLIC_ANALYTICS_PROVIDER) => ({
  controller: "[À compléter par le cabinet ou son conseil : identité du responsable du traitement]",
  collected: lines(
    "Formulaire de contact : nom, email, téléphone (facultatif), secteur, besoin, message, date de votre accord.",
    "Newsletter : email, date d'inscription et de confirmation, adresse IP au moment de l'inscription. L'ouverture des emails d'information et les clics sur leurs liens sont mesurés.",
    "Assistant du site : vos questions restent dans votre navigateur. Si vous demandez à être recontacté : nom, email ou téléphone, besoin et question posée.",
    "Espace client : nom, email, mot de passe (conservé sous forme chiffrée non réversible), adresse IP et date des connexions, messages, documents et factures.",
    "Dépôts de fichiers : les fichiers envoyés, leur auteur et leur date.",
  ),
  purposes: lines(
    "Répondre à vos demandes et en assurer le suivi.",
    "Envoyer la newsletter aux personnes qui ont confirmé leur inscription.",
    "Fournir l'espace client : livrables, messages, factures et analyse des fichiers déposés.",
    "Protéger le site et les comptes contre les abus.",
  ),
  legalBasis: "[À compléter par le cabinet ou son conseil : base légale de chaque traitement]",
  retention: lines(
    "Inscription à la newsletter jamais confirmée : effacée après 7 jours.",
    "Copies de sauvegarde : 30 jours.",
    "Session de l'espace client : 7 jours au plus, puis nouvelle connexion.",
  ),
  recipients: lines(
    "Le cabinet, pour traiter vos demandes.",
    "Hostinger : hébergement du site et des données.",
    "Brevo : envoi des emails.",
    "Cloudflare : contrôle anti-robot des formulaires.",
  ),
  security: "Connexion sécurisée (HTTPS), mots de passe protégés, accès aux données limité par rôle, fichiers privés accessibles par des liens de courte durée, sauvegardes chiffrées et journal des accès.",
  cookies: cookies(analytics),
  newsletter: "Vous n'êtes inscrit qu'après avoir cliqué sur le lien reçu par email. Chaque envoi contient un lien de désinscription en un clic.",
  rights: "[À compléter par le cabinet ou son conseil : droits des personnes et loi ivoirienne n° 2013-450]",
});

/** Règle réellement appliquée aux demandes sans suite (tâche `prospects.purge-lost`), d'après la durée choisie dans les Paramètres. */
export const lostProspectRule = (months: number | null): string | undefined =>
  months ? `• Demandes restées sans suite : anonymisées après ${months} mois sans échange.` : undefined;
