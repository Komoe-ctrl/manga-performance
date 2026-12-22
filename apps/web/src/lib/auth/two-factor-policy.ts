/**
 * Double authentification du consultant : obligatoire par défaut (spec, section 5).
 * `REQUIRE_ADMIN_2FA=false` au build la rend facultative : le consultant peut l'activer
 * depuis la page Sécurité, et elle est alors demandée à chaque connexion.
 * La valeur est inlinée au build (voir next.config.ts), donc lisible côté client et serveur.
 */
export const REQUIRE_ADMIN_TWO_FACTOR = process.env.NEXT_PUBLIC_REQUIRE_ADMIN_2FA !== "false";
