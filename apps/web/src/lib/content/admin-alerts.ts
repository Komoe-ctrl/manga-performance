import { isProvided } from "./provided";
import type { PublicPages } from "./public-profile";

export interface AdminAlert {
  id: "legal" | "privacy" | "contact-email" | "emails-failed";
  title: string;
  text: string;
  href: string;
}

const SETTINGS_PAGES = "/admin/parametres#pages";

/** Ce qui manque encore au cabinet pour être en règle ou joignable. */
export function contentAlerts({ email, publicPages: p }: { email: string; publicPages: Pick<PublicPages, "legalForm" | "rccm" | "taxAccount" | "privacyValidated"> }): AdminAlert[] {
  const missing = [
    !isProvided(p.legalForm) && "forme juridique",
    !isProvided(p.rccm) && "numéro RCCM",
    !isProvided(p.taxAccount) && "compte contribuable (NCC)",
  ].filter((label) => label !== false);
  const alerts: AdminAlert[] = [];
  if (!isProvided(email)) alerts.push({ id: "contact-email", title: "Email de contact absent", text: "Le site n'affiche aucune adresse email.", href: "/admin/parametres#profil" });
  if (missing.length > 0) alerts.push({ id: "legal", title: "Mentions légales incomplètes", text: `À renseigner : ${missing.join(", ")}.`, href: SETTINGS_PAGES });
  if (!p.privacyValidated) alerts.push({ id: "privacy", title: "Politique de confidentialité à valider", text: "Faites relire le texte par votre conseil, puis cochez « Politique validée ».", href: SETTINGS_PAGES });
  return alerts;
}

export const failedEmailsAlert = (count: number): AdminAlert[] =>
  count === 0 ? [] : [{ id: "emails-failed", title: count > 1 ? `${count} emails n'ont pas pu être envoyés` : "Un email n'a pas pu être envoyé", text: "Ces 7 derniers jours. Les demandes reçues sont bien enregistrées : voir le journal, rubrique « Emails ».", href: "/admin/journal" }];
