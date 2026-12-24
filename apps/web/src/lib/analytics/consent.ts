/** Choix du visiteur pour les cookies de mesure (GA4 seulement ; Plausible n'en dépose aucun). */
export type Consent = "granted" | "denied";

export const CONSENT_KEY = "mp-analytics-consent";
/** Émis par le lien « Gérer les cookies » du pied de page. */
export const MANAGE_CONSENT = "mp:manage-consent";

type Store = Pick<Storage, "getItem" | "setItem">;

export function readConsent(store: Store): Consent | null {
  try {
    const value = store.getItem(CONSENT_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null; // stockage bloqué par le navigateur : aucun choix connu, donc rien n'est chargé
  }
}

export function saveConsent(store: Store, consent: Consent): void {
  try {
    store.setItem(CONSENT_KEY, consent);
  } catch {
    // Le choix vaut alors pour la page en cours seulement.
  }
}

/** Noms des cookies déposés par Google Analytics, à effacer quand le visiteur retire son accord. */
export const analyticsCookies = (cookie: string): string[] =>
  cookie
    .split(";")
    .map((c) => c.split("=")[0]!.trim())
    .filter((name) => name === "_ga" || name.startsWith("_ga_"));
