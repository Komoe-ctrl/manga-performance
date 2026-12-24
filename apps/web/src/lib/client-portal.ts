/**
 * Espace client ouvert au public. `CLIENT_PORTAL_ENABLED=false` au build le ferme : le bouton « Espace client »
 * disparaît du site, toutes ses pages affichent « Bientôt disponible » et le serveur refuse ses données
 * (voir `requireClient`). La valeur est inlinée au build (voir next.config.ts).
 */
export const CLIENT_PORTAL_ENABLED = process.env.NEXT_PUBLIC_CLIENT_PORTAL_ENABLED !== "false";
