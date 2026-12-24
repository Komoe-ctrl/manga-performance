import type { PublicIdentity } from "@/lib/content/public-profile";

/** Téléphone et email publiés, en liens. Un champ vide dans l'admin n'affiche rien. */
export const PhoneLink = ({ identity, className }: { identity: PublicIdentity; className?: string }) =>
  identity.phone ? <a href={`tel:${identity.phone.replace(/\s/g, "")}`} className={className}>{identity.phone}</a> : null;

export const EmailLink = ({ identity, className }: { identity: PublicIdentity; className?: string }) =>
  identity.email ? <a href={`mailto:${identity.email}`} className={className}>{identity.email}</a> : null;
