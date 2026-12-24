/*
 * Événements de conversion. Seul le nom de l'action est transmis : jamais un nom, un email ou le contenu d'un message.
 */
export type ConversionEvent = "contact_form_sent" | "whatsapp_click" | "phone_click" | "appointment_click" | "diagnostic_click" | "newsletter_signup";

type Plausible = ((event: string) => void) & { q?: unknown[] };
declare global {
  interface Window {
    plausible?: Plausible;
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

/** Sans outil de mesure (ou sans consentement pour GA4), rien n'est chargé et l'appel ne fait rien. */
export function trackEvent(event: ConversionEvent): void {
  if (typeof window === "undefined") return;
  window.plausible?.(event);
  window.gtag?.("event", event);
}

/** Conversion associée à un lien cliqué. `data-analytics="appointment"` marque les boutons de prise de rendez-vous, `diagnostic` les demandes de diagnostic. */
export function eventOfLink(link: { href: string; analytics?: string }): ConversionEvent | null {
  if (link.analytics === "appointment") return "appointment_click";
  if (link.analytics === "diagnostic") return "diagnostic_click";
  if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\/\d/.test(link.href)) return "whatsapp_click";
  return link.href.startsWith("tel:") ? "phone_click" : null;
}
