/** Vocabulaire du journal d'activité, partagé par le serveur et l'écran d'administration. */
export const ACTIVITY_CATEGORIES = {
  acces: "Connexions et accès",
  audit: "Audit externe",
  comptes: "Comptes",
  livrables: "Livrables et fichiers",
  exports: "Exports",
  suppressions: "Suppressions et anonymisations",
  factures: "Factures",
  emails: "Emails",
  autres: "Autres actions",
} as const;
export type ActivityCategory = keyof typeof ACTIVITY_CATEGORIES;
export const isActivityCategory = (value: string): value is ActivityCategory => Object.hasOwn(ACTIVITY_CATEGORIES, value);

/** Action enregistrée → libellé et rubrique. Une action absente d'ici reste visible, sous « Autres actions ». */
export const ACTIVITY_ACTIONS: Record<string, { label: string; category: ActivityCategory }> = {
  "auth.login.succeeded": { label: "Connexion réussie", category: "acces" },
  "auth.login.failed": { label: "Connexion refusée", category: "acces" },
  "auth.login.locked": { label: "Compte bloqué 15 minutes", category: "acces" },
  "auth.logout": { label: "Déconnexion", category: "acces" },
  "auth.sessions.revoked": { label: "Déconnexion de tous les appareils", category: "acces" },
  "auth.2fa.enabled": { label: "Double authentification activée", category: "acces" },
  "auth.2fa.disabled": { label: "Double authentification désactivée", category: "acces" },
  "auth.2fa.codes_renewed": { label: "Codes de secours renouvelés", category: "acces" },
  "auth.password.changed": { label: "Mot de passe modifié", category: "acces" },
  "auth.password.reset_requested": { label: "Lien de réinitialisation envoyé", category: "acces" },
  "auth.password.reset": { label: "Mot de passe réinitialisé", category: "acces" },
  "auth.password.created": { label: "Compte activé (mot de passe choisi)", category: "comptes" },
  "audit.accounts.created": { label: "Comptes d'audit créés", category: "audit" },
  "audit.accounts.revoked": { label: "Comptes d'audit fermés", category: "audit" },
  "audit.read": { label: "Consultation par l'auditeur", category: "audit" },
  "audit.refused": { label: "Action refusée à l'auditeur", category: "audit" },
  "client.access.invited": { label: "Compte créé et invité", category: "comptes" },
  "client.access.granted": { label: "Accès client ouvert", category: "comptes" },
  "client.access.revoked": { label: "Accès client fermé", category: "comptes" },
  "entity.assign": { label: "Entité affectée à un contributeur", category: "comptes" },
  "entity.unassign": { label: "Entité retirée à un contributeur", category: "comptes" },
  "deliverable.published": { label: "Livrable publié", category: "livrables" },
  "deliverable.downloaded": { label: "Livrable téléchargé", category: "livrables" },
  "message.attachment.downloaded": { label: "Pièce jointe téléchargée", category: "livrables" },
  "submission.upload": { label: "Fichier déposé", category: "livrables" },
  "submission.downloaded": { label: "Dépôt téléchargé", category: "livrables" },
  "export.generated": { label: "Export téléchargé", category: "exports" },
  "collection.export": { label: "Export de la collecte téléchargé", category: "exports" },
  "privacy.exported": { label: "Données d'un contact exportées", category: "exports" },
  "privacy.anonymized": { label: "Contact anonymisé", category: "suppressions" },
  "privacy.retention-expired": { label: "Contact anonymisé (durée dépassée)", category: "suppressions" },
  "invoice.draft_deleted": { label: "Brouillon de facture supprimé", category: "suppressions" },
  "blog.deleted": { label: "Article supprimé", category: "suppressions" },
  "reference.deleted": { label: "Référence supprimée", category: "suppressions" },
  "testimonial.deleted": { label: "Témoignage supprimé", category: "suppressions" },
  "case_study.deleted": { label: "Étude de cas supprimée", category: "suppressions" },
  "invoice.draft_created": { label: "Brouillon de facture créé", category: "factures" },
  "invoice.draft_updated": { label: "Brouillon de facture modifié", category: "factures" },
  "invoice.issued": { label: "Facture émise", category: "factures" },
  "invoice.payment_recorded": { label: "Paiement enregistré", category: "factures" },
  "invoice.cancelled": { label: "Facture annulée par un avoir", category: "factures" },
  "invoice.overdue": { label: "Facture passée en retard", category: "factures" },
  "invoice.reminder_sent": { label: "Relance de facture envoyée", category: "factures" },
  "email.sent": { label: "Email envoyé", category: "emails" },
  "email.failed": { label: "Échec d'envoi d'un email", category: "emails" },
  "prospect.created": { label: "Prospect créé", category: "autres" },
  "prospect.converted": { label: "Prospect devenu client", category: "autres" },
  "prospect.status_changed": { label: "Statut d'un prospect modifié", category: "autres" },
  "settings.updated": { label: "Paramètres modifiés", category: "autres" },
  "settings.marketing_updated": { label: "Paramètres marketing modifiés", category: "autres" },
};

export interface ActivityEntry {
  id: string;
  at: string;
  action: string;
  label: string;
  category: ActivityCategory;
  /** Personne qui a agi ; « Système » pour une tâche automatique. */
  actor: string;
  details: string;
  ip: string | null;
}
export interface ActivityFilters {
  category?: ActivityCategory;
  /** Jours inclus, au format AAAA-MM-JJ. */
  from?: string;
  to?: string;
  actor?: string;
  cursor?: string;
}
