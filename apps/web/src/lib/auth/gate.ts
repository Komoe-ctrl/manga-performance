/*
 * Porte d'entrée des espaces connectés, appliquée **côté serveur** avant tout rendu (voir `src/proxy.ts`) : sans session,
 * `/admin` et `/espace-client` renvoient directement vers leur page de connexion, au lieu d'une page blanche
 * « Chargement… » le temps que le navigateur découvre qu'il n'y a pas de session.
 *
 * Ce n'est qu'un aiguillage : il vérifie la *présence* d'une session. Les droits (rôle, 2FA, périmètre) sont revérifiés
 * par chaque Server Action et chaque route.
 */

/** Cookie de session de la démonstration (`DATA_SOURCE=mock`) : « consultant » ou « client ». */
export const DEMO_SESSION_COOKIE = "mp-demo-session";

/** Cookies de session de Better Auth (`__Secure-` en HTTPS). */
export const AUTH_SESSION_COOKIES = ["better-auth.session_token", "__Secure-better-auth.session_token"] as const;

const SPACES = [
  { prefix: "/admin", login: "/admin/connexion", demoRole: "consultant", open: ["/admin/connexion", "/admin/mot-de-passe-oublie"] },
  { prefix: "/espace-client", login: "/espace-client/connexion", demoRole: "client", open: ["/espace-client/connexion", "/espace-client/mot-de-passe-oublie"] },
] as const;

const isUnder = (pathname: string, prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);

/**
 * Où rediriger une requête sans session, ou `null` si elle passe. `cookies` : nom → valeur des cookies de la requête.
 * Mode `db` : la présence d'un cookie de session Better Auth suffit. Mode démo : le cookie de démonstration doit porter
 * le rôle de l'espace (un « client » n'entre pas dans `/admin`).
 */
export function gateRedirect(pathname: string, cookies: ReadonlyMap<string, string>, db: boolean): string | null {
  const space = SPACES.find((s) => isUnder(pathname, s.prefix));
  if (!space) return null;
  if (space.open.some((open) => isUnder(pathname, open))) return null;
  const signedIn = db ? AUTH_SESSION_COOKIES.some((name) => !!cookies.get(name)) : cookies.get(DEMO_SESSION_COOKIE) === space.demoRole;
  return signedIn ? null : space.login;
}
