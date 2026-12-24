import type { PublicProfile } from "./public-profile";

/** Lien wa.me construit depuis les Paramètres ; `undefined` tant qu'aucun numéro n'est renseigné. */
export const whatsAppUrl = ({ number, message }: PublicProfile["whatsapp"], text = message): string | undefined =>
  number ? `https://wa.me/${number}?text=${encodeURIComponent(text)}` : undefined;
