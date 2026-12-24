import { z } from "zod";

const email = z.email().max(254).transform((value) => value.trim().toLowerCase());
const password = z.string().min(1).max(256);
const token = z.string().min(20).max(200);

export const inviteClientSchema = z.object({
  clientId: z.string().min(1).max(64),
  email,
  name: z.string().trim().min(1).max(120),
  /** Rôle du compte client (avenant §3) ; la direction par défaut. */
  role: z.enum(["CLIENT_DIRECTION", "CLIENT_CONTRIBUTEUR", "CLIENT_ANALYSTE"]).default("CLIENT_DIRECTION"),
});

export const acceptInvitationSchema = z.object({ token, password });

export const requestPasswordResetSchema = z.object({ email });

export const resetPasswordSchema = z.object({ token, password });

export type InviteClientInput = z.infer<typeof inviteClientSchema>;
export type AcceptInvitationInput = z.infer<typeof acceptInvitationSchema>;
export type RequestPasswordResetInput = z.infer<typeof requestPasswordResetSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

// ---------------------------------------------------------------------------
// CRM. Values use the front's lowercase vocabulary; the server maps them to the
// database enums (see apps/web/src/server/crm/mappers.ts).
// ---------------------------------------------------------------------------

export const prospectStatuses = ["nouveau", "en_negociation", "client", "perdu"] as const;
export const prospectSources = [
  "site_formulaire",
  "chatbot",
  "scraper",
  "newsletter",
  "manuel",
  "recommandation",
] as const;
export const companySizes = ["tpe", "pme", "grande_entreprise"] as const;
export const needs = [
  "business_plan",
  "tableau_de_bord",
  "tresorerie",
  "maitrise_couts",
  "audit",
  "autre",
] as const;
export const interactionTypes = ["email", "appel", "reunion", "note"] as const;
export const followUpRules = ["J+7", "J+15", "J+30", "manuel"] as const;

const id = z.string().min(1).max(64);
const text = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) =>
  text(max)
    .optional()
    .transform((value) => (value ? value : undefined));

export const createProspectSchema = z.object({
  companyName: text(200).min(1),
  contactName: optionalText(120),
  email: z
    .string()
    .trim()
    .max(254)
    .optional()
    .transform((value) => (value ? value : undefined))
    .pipe(z.email().optional()),
  phone: optionalText(40),
  sector: text(80).min(1),
  city: optionalText(80),
  size: z.enum(companySizes).optional(),
  need: z.enum(needs).optional(),
  status: z.enum(prospectStatuses).optional(),
  source: z.enum(prospectSources).default("manuel"),
  estimatedValue: z.number().int().min(0).max(10_000_000_000).optional(),
  ownerNote: optionalText(5000),
});

export const updateProspectStatusSchema = z.object({
  id,
  status: z.enum(prospectStatuses),
  createAccess: z.boolean().optional(),
});

export const addInteractionSchema = z.object({
  prospectId: id,
  type: z.enum(interactionTypes),
  summary: text(5000).min(1),
  date: z.iso.datetime({ offset: true }),
});

export const addFollowUpSchema = z.object({
  prospectId: id,
  dueAt: z.iso.datetime({ offset: true }),
  rule: z.enum(followUpRules).default("manuel"),
});

const faqItemSchema = z.object({ question: text(200), answer: text(1000) });
/** Une liste s'écrit une ligne par élément. */
const servicePageSchema = z.object({
  /** Ne compte que pour un service créé en brouillon (`draft` dans le contenu du site). */
  published: z.boolean(),
  problem: text(2000),
  steps: text(2000),
  deliverables: text(2000),
  delay: text(300),
  clientInputs: text(2000),
  limits: text(2000),
  /** Affiché seulement avec l'accord écrit du client. */
  caseStudy: z.object({ client: text(120), summary: text(1000), authorized: z.boolean() }),
  /** Image d'un vrai livrable, qui remplace l'exemple fictif. Clé d'un fichier de `public/references/`. */
  preview: z.object({ imageKey: text(300), authorized: z.boolean() }),
  faq: z.array(faqItemSchema).max(6),
});

/** Contenu public édité dans l'admin : un champ vide = non fourni = non affiché sur le site. */
const formulaSchema = z.object({
  name: text(80),
  duration: text(60),
  summary: text(300),
  scope: text(1000),
  deliverables: text(2000),
  price: text(120),
  paymentTerms: text(500),
  deadlines: text(300),
  revisions: text(200),
  exclusions: text(1000),
  conditions: text(1000),
  clientDuties: text(1000),
});

const legalPagesSchema = z.object({
  legalName: text(200),
  legalForm: text(300),
  capital: text(100),
  legalAddress: text(300),
  rccm: text(100),
  taxAccount: text(100),
  publicationDirector: text(200),
  host: text(300),
  hostAddress: text(300),
  hostContact: text(300),
  intellectualProperty: text(5000),
});

const privacySchema = z.object({
  controller: text(3000),
  collected: text(3000),
  purposes: text(3000),
  legalBasis: text(3000),
  retention: text(3000),
  recipients: text(3000),
  security: text(3000),
  rights: text(3000),
  cookies: text(3000),
  newsletter: text(3000),
});

export const publicPagesSchema = legalPagesSchema.extend({
  privacyText: text(5000),
  privacy: privacySchema,
  privacyUpdatedAt: z.union([z.literal(""), z.iso.date()]),
  privacyValidated: z.boolean(),
  about: z.object({ outcomes: text(2000), method: text(3000), scopeStatement: text(3000), confidentiality: text(3000) }),
  formulas: z.record(z.string().max(60), formulaSchema).refine((value) => Object.keys(value).length <= 6, "Trop de formules."),
  services: z.record(z.string().max(60), servicePageSchema).refine((value) => Object.keys(value).length <= 12, "Trop de pages."),
});

const httpsUrlOrEmpty = z.union([z.literal(""), z.url({ protocol: /^https$/ }).max(300)]);

/** Personne et réseaux déclarés publiquement (données structurées, pied de page) : un champ vide n'est pas publié. */
export const publicIdentitySchema = z.object({
  ownerName: text(120),
  ownerTitle: text(160),
  facebook: httpsUrlOrEmpty,
  instagram: httpsUrlOrEmpty,
  linkedin: httpsUrlOrEmpty,
});

export const settingsSchema = z.object({
  cabinetName: text(120).min(1),
  address: text(300),
  phone: text(40),
  email: text(254),
  logoName: text(200),
  followUps: z.object({ j7: z.boolean(), j15: z.boolean(), j30: z.boolean() }),
  vatPercent: z.number().min(0).max(100),
  invoiceMentions: text(5000),
  bankDetails: text(2000),
  whatsappNumber: text(40),
  whatsappMessage: text(500),
  /** Chiffres clés de l'accueil (par ex. « 10+ ») : un champ vide masque le chiffre. */
  keyFigures: z.object({ experience: text(30), missions: text(30), sectors: text(30) }),
  publicPages: publicPagesSchema,
  publicIdentity: publicIdentitySchema,
  /** « je » : les textes d'origine ; « nous » : la version proposée (apps/web/src/lib/content/voice.ts). */
  editorialVoice: z.enum(["je", "nous"]),
  /** Months after which an untouched lost prospect is anonymized. `null`: never automatically. */
  lostProspectRetentionMonths: z.number().int().min(1).max(120).nullable(),
});

export type CreateProspectInput = z.input<typeof createProspectSchema>;
export type Settings = z.infer<typeof settingsSchema>;

// ---------------------------------------------------------------------------
// Public leads (POST /api/leads). Strict: unknown fields are rejected.
// ---------------------------------------------------------------------------

export const leadSources = ["site_formulaire", "chatbot", "demo"] as const;
export type LeadSource = (typeof leadSources)[number];

export const leadSchema = z
  .strictObject({
    source: z.enum(leadSources),
    name: text(120).min(2),
    email: z
      .string()
      .trim()
      .max(254)
      .optional()
      .transform((value) => (value ? value.toLowerCase() : undefined))
      .pipe(z.email().optional()),
    phone: optionalText(40),
    company: optionalText(200),
    sector: optionalText(80),
    need: z.enum(needs).optional(),
    message: optionalText(5000),
    /** Consent to the processing of personal data: required, and recorded with its source. */
    consent: z.literal(true),
    /** Cloudflare Turnstile response token, verified server-side. */
    turnstileToken: z.string().max(2048).optional(),
    /** Honeypot: real visitors never fill it. */
    website: z.string().max(200).optional(),
  })
  .superRefine((lead, ctx) => {
    // The chatbot only sends a lead with a way to reach the person (spec, 6.1).
    if (lead.source === "chatbot" && !lead.email && !lead.phone) {
      ctx.addIssue({ code: "custom", path: ["email"], message: "Email ou téléphone requis" });
    }
    if (lead.source !== "chatbot" && !lead.email) {
      ctx.addIssue({ code: "custom", path: ["email"], message: "Email requis" });
    }
  });

export type LeadInput = z.input<typeof leadSchema>;
export type LeadData = z.output<typeof leadSchema>;

// ---------------------------------------------------------------------------
// Billing. Same vocabulary as the front: client id = prospect id, VAT as a fraction,
// decimal quantities. The server converts to hundredths and basis points.
// ---------------------------------------------------------------------------

export const paymentMethods = ["VIREMENT", "CHEQUE", "ESPECES", "MOBILE_MONEY", "AUTRE"] as const;

const invoiceLineInput = z.object({
  label: text(300).min(1),
  quantity: z.number().positive().max(1_000_000),
  unitPrice: z.number().int().min(-2_000_000_000).max(2_000_000_000),
});

export const createInvoiceInputSchema = z.object({
  clientId: id,
  lines: z.array(invoiceLineInput).max(100),
  vatRate: z.number().min(0).max(1),
  dueAt: z.iso.datetime({ offset: true }).optional(),
  /** `emise` issues the invoice right away; `brouillon` only saves a draft. */
  status: z.enum(["brouillon", "emise"]),
  fneNumber: optionalText(60),
});

export const updateInvoicePatchSchema = z.object({
  fneNumber: z.string().trim().max(60).optional(),
  status: z.literal("payee").optional(),
});

export const recordPaymentSchema = z.object({
  id,
  amount: z.number().int().positive().max(2_000_000_000),
  method: z.enum(paymentMethods),
  paidAt: z.iso.datetime({ offset: true }),
  reference: optionalText(120),
});

export const cancelInvoiceSchema = z.object({ id, reason: text(500).min(1) });

export type CreateInvoiceInput = z.input<typeof createInvoiceInputSchema>;

// ---------------------------------------------------------------------------
// Client space: uploads, deliverables, messages, notifications.
// ---------------------------------------------------------------------------

export const uploadRequestSchema = z.object({
  filename: z.string().trim().min(1).max(255),
  mimeType: z.string().max(150),
  sizeBytes: z.number().int().positive().max(100 * 1024 * 1024),
});

/** `key` comes from a previous upload request; the server re-checks it belongs to the client. */
const attachmentSchema = z.object({ key: z.string().min(1).max(300), filename: z.string().trim().min(1).max(255) });

export const publishDeliverableSchema = z.object({
  clientId: id,
  title: z.string().trim().min(1).max(200),
  key: z.string().min(1).max(300),
});

export const sendMessageSchema = z.object({
  body: z.string().trim().min(1).max(5000),
  attachment: attachmentSchema.optional(),
});

export const sendAdminMessageSchema = sendMessageSchema.extend({ clientId: id });

export const notificationsQuerySchema = z.object({
  unreadOnly: z.boolean().optional(),
  cursor: z.string().min(1).max(64).optional(),
  limit: z.number().int().min(1).max(100).optional(),
});

// ---------------------------------------------------------------------------
// Marketing: blog, newsletter, sequences.
// ---------------------------------------------------------------------------

export const blogCategories = ["controle_de_gestion", "data", "audit"] as const;

export const blogPostInputSchema = z.object({
  title: text(200).min(1),
  excerpt: text(500),
  category: z.enum(blogCategories),
  /** TipTap JSON: the source of truth. The HTML is generated and sanitized by the server. */
  contentJson: z.record(z.string(), z.unknown()),
  status: z.enum(["brouillon", "publie"]),
  /** Key of a cover uploaded under `public/blog/`. Absent: unchanged. `null`: removed. */
  coverKey: z.string().max(300).nullish(),
  metaTitle: optionalText(120),
  metaDescription: optionalText(300),
});

export type BlogPostInput = z.input<typeof blogPostInputSchema>;

export const newsletterSubscribeSchema = z.strictObject({
  email: z.string().trim().max(254).pipe(z.email()).transform((value) => value.toLowerCase()),
  consent: z.literal(true),
  turnstileToken: z.string().max(2048).optional(),
  website: z.string().max(200).optional(),
});

export const sequenceTriggers = ["inscription_newsletter", "manuel"] as const;

export const sequenceStepSchema = z.object({
  order: z.number().int().min(1).max(50),
  delayDays: z.number().int().min(0).max(365),
  subject: text(200).min(1),
  body: z.string().max(20_000).min(1),
});

export const sequenceInputSchema = z.object({
  name: text(120).min(1),
  trigger: z.enum(sequenceTriggers),
  active: z.boolean(),
  steps: z.array(sequenceStepSchema).min(1).max(10),
});

export type SequenceInput = z.input<typeof sequenceInputSchema>;

export const marketingSettingsSchema = z.object({
  /** Emails per day, to warm the sending domain up (spec, 6.7: start at 50). */
  dailyCap: z.number().int().min(0).max(100_000),
});

// ---------------------------------------------------------------------------
// Scraper: admin requests and the internal API (spec, 6.10).
// ---------------------------------------------------------------------------

export const scrapeSources = ["annuaire", "appels_offres", "site_web"] as const;

export const createScrapeJobSchema = z.strictObject({
  source: z.enum(scrapeSources),
  filters: z.strictObject({
    sector: optionalText(80),
    city: optionalText(80),
    size: z.enum(companySizes).optional(),
  }),
});

const httpUrl = z
  .string()
  .max(2000)
  .pipe(z.url({ protocol: /^https?$/ }));

/** One company found by the scraper. Everything is untrusted and validated again here. */
export const scrapeResultItemSchema = z.object({
  companyName: text(200).min(1),
  sector: optionalText(80),
  city: optionalText(80),
  address: optionalText(300),
  phone: optionalText(40),
  email: optionalText(254),
  sourceUrl: httpUrl,
  collectedAt: z.iso.datetime({ offset: true }),
});

export const MAX_RESULTS_PER_BATCH = 100;
export const MAX_RESULTS_PER_JOB = 5000;

export const scrapeBatchSchema = z.strictObject({
  results: z.array(z.unknown()).min(1).max(MAX_RESULTS_PER_BATCH),
});

export const scrapeFinishSchema = z.strictObject({
  status: z.enum(["DONE", "FAILED"]),
  error: z.string().max(1000).optional(),
});

export type ScrapeResultItem = z.output<typeof scrapeResultItemSchema>;

// ---------------------------------------------------------------------------
// Références clients et témoignages (site public)
// ---------------------------------------------------------------------------

/** Only web addresses: never `javascript:` or `data:` in a link shown to the public. */
const isWebUrl = (value: string) => /^https?:\/\/[^\s/$.?#][^\s]*$/i.test(value);

export const referenceInputSchema = z.object({
  name: text(120).min(1),
  sector: text(80).min(1),
  description: text(500).min(1),
  /** Key of a logo uploaded under `public/references/`. */
  logoKey: z.string().max(300).nullish(),
  /** Optional: an empty field means no link. */
  url: z
    .string()
    .trim()
    .max(300)
    .nullish()
    .refine((value) => !value || isWebUrl(value), "Adresse web invalide (https://…).")
    .transform((value) => value || null),
  displayOrder: z.number().int().min(0).max(9999).default(0),
  published: z.boolean(),
  /** The client agrees to be named: required to publish. */
  clientAuthorization: z.boolean(),
});

export const testimonialInputSchema = z.object({
  quote: text(800).min(1),
  author: text(120).min(1),
  authorRole: text(120).min(1),
  referenceId: id,
  published: z.boolean(),
  /** The author's written permission: required to publish. */
  writtenAuthorization: z.boolean(),
});

/** Étude de cas. Un brouillon peut être incomplet ; ce qui bloque la publication est dit par `caseStudyIssue`. */
export const caseStudyInputSchema = z.object({
  sector: text(80).min(1),
  size: text(120),
  context: text(3000),
  problem: text(3000),
  method: text(3000),
  deliverable: text(2000),
  results: text(3000),
  /** D'où vient chaque résultat annoncé : jamais un chiffre sans justification. */
  resultsSource: text(1000),
  anonymized: z.boolean(),
  writtenAuthorization: z.boolean(),
  published: z.boolean(),
  displayOrder: z.number().int().min(0).max(9999).default(0),
});

const CASE_STUDY_REQUIRED = [["context", "contexte"], ["problem", "problème"], ["method", "méthode"], ["deliverable", "livrable"]] as const;

/** Ce qui empêche de publier cette étude, ou `null`. Mêmes règles dans le navigateur et sur le serveur. */
export function caseStudyIssue(value: CaseStudyInput): string | null {
  if (!value.published) return null;
  if (!value.writtenAuthorization) return "Une étude de cas ne peut être publiée qu'avec l'autorisation écrite du client : cochez-la d'abord.";
  const missing = CASE_STUDY_REQUIRED.filter(([key]) => !value[key].trim()).map(([, label]) => label);
  if (missing.length > 0) return `Pour publier, renseignez : ${missing.join(", ")}.`;
  if (value.results.trim() && !value.resultsSource.trim()) return "Pour publier des résultats, indiquez leur source ou leur justification.";
  if (Object.values(value).some((v) => typeof v === "string" && /\[[^\]]*(à fournir|à compléter)[^\]]*\]/i.test(v))) return "Un texte entre crochets reste à compléter : l'étude ne peut pas être publiée.";
  return null;
}

export type CaseStudyInput = z.input<typeof caseStudyInputSchema>;
export type ReferenceInput = z.input<typeof referenceInputSchema>;
export type TestimonialInput = z.input<typeof testimonialInputSchema>;
