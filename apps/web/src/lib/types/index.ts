export type ProspectStatus = "nouveau" | "en_negociation" | "client" | "perdu";
export type ProspectSource =
  | "site_formulaire"
  | "chatbot"
  | "scraper"
  | "newsletter"
  | "manuel"
  | "recommandation";
export type CompanySize = "tpe" | "pme" | "grande_entreprise";
export type Need =
  | "business_plan"
  | "tableau_de_bord"
  | "tresorerie"
  | "maitrise_couts"
  | "audit"
  | "autre";

export interface Prospect {
  id: string;
  companyName: string;
  contactName: string;
  email?: string;
  phone?: string;
  sector: string;
  city: string;
  size: CompanySize;
  need: Need;
  status: ProspectStatus;
  source: ProspectSource;
  estimatedValue?: number; // FCFA, pour le CA prévisionnel
  ownerNote?: string;
  createdAt: string;
  nextFollowUpAt?: string; // prochaine relance
}

export type InteractionType = "email" | "appel" | "reunion" | "note";
export interface Interaction {
  id: string;
  prospectId: string;
  type: InteractionType;
  summary: string;
  date: string;
}

export interface FollowUp {
  id: string;
  prospectId: string;
  dueAt: string;
  rule: "J+7" | "J+15" | "J+30" | "manuel";
  done: boolean;
}

export type InvoiceStatus =
  | "brouillon"
  | "emise"
  | "payee"
  | "en_attente"
  | "en_retard"
  | "annulee";
export interface InvoiceLine {
  label: string;
  quantity: number;
  unitPrice: number;
}
export interface Invoice {
  id: string;
  /** Format 2026-001, attribué à l'émission : un brouillon n'a pas de numéro (spec backend §6.4). */
  number?: string;
  fneNumber?: string; // numéro de Facture Normalisée Électronique (DGI)
  clientId: string;
  lines: InvoiceLine[];
  vatRate: number; // 0.18 par défaut
  issuedAt: string;
  dueAt: string;
  status: InvoiceStatus;
  remindersSent: number;
}

export interface EmailSequence {
  id: string;
  name: string;
  trigger: "inscription_newsletter" | "manuel";
  steps: { order: number; delayDays: number; subject: string; body: string }[];
  active: boolean;
  stats: {
    enrolled: number;
    sent: number;
    opened: number;
    clicked: number;
    unsubscribed: number;
  };
}

export interface ScrapeJob {
  id: string;
  source: "annuaire" | "appels_offres" | "site_web";
  filters: { sector?: string; city?: string; size?: CompanySize };
  status: "en_cours" | "termine" | "echec";
  startedAt: string;
  resultsCount: number;
}
export interface ScrapeResult {
  id: string;
  jobId: string;
  companyName: string;
  sector: string;
  address?: string;
  phone?: string;
  email?: string;
  importedToCrm: boolean;
  duplicateOf?: string;
}

export interface Deliverable {
  id: string;
  clientId: string;
  title: string;
  fileType: "pdf" | "xlsx" | "docx" | "png" | "jpg";
  sizeKb: number;
  publishedAt: string;
  isNew: boolean;
}
export interface Message {
  id: string;
  clientId: string;
  from: "consultant" | "client";
  body: string;
  sentAt: string;
  read: boolean;
  attachment?: string; // nom du fichier joint (simulé)
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: "controle_de_gestion" | "data" | "audit";
  content: string;
  /** TipTap document (source of truth, set when the article comes from the database). */
  contentJson?: unknown;
  coverImage?: string;
  /** Édition seulement : clé d'une couverture qui vient d'être téléversée ; `null` = couverture retirée ; absente = inchangée. */
  coverKey?: string | null;
  status: "brouillon" | "publie";
  publishedAt?: string;
  /** Dernière modification (`db` seulement) : date annoncée aux moteurs de recherche. */
  updatedAt?: string;
  seo: { metaTitle?: string; metaDescription?: string };
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  confirmed: boolean; // double opt-in
  subscribedAt: string;
  unsubscribedAt?: string;
}

/** Client = prospect au statut « client » + accès à l'espace client. */
export interface ClientAccess {
  clientId: string; // = Prospect.id
  active: boolean;
}

export type Session =
  /** `readOnly` : compte temporaire d'un auditeur externe. L'écran le signale ; c'est le serveur qui refuse. */
  | { role: "consultant"; readOnly?: boolean }
  /** `viewerRole` : rôle de démonstration (direction, contributeur, analyste) ; absent = direction. Le client, lui, ne change jamais. */
  | { role: "client"; clientId: string; viewerRole?: "CLIENT_DIRECTION" | "CLIENT_CONTRIBUTEUR" | "CLIENT_ANALYSTE" }
  | null;
