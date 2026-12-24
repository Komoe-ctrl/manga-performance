import { consultant, formulas } from "@/lib/content/profile";
import { contactInfo, DEFAULT_WHATSAPP_MESSAGE, services, socialLinks, type ServiceContent } from "@/lib/content/site";
import { isProvided } from "@/lib/content/provided";
import { PRIVACY_TEXTS_DATE, lostProspectRule, privacyDefaults } from "@/lib/content/privacy-defaults";
import type { EditorialVoice } from "@/lib/content/voice";

/*
 * Ce que le cabinet publie sur son site et qu'il édite dans l'admin (Paramètres) : chiffres clés, coordonnées, pages de
 * service, page À propos, formules, mentions légales et confidentialité. Tout ce qui n'est pas fourni reste vide ici, et
 * n'est donc pas affiché publiquement (voir `provided.ts`). Une liste se saisit une ligne par élément.
 */

export interface KeyFigures {
  experience: string;
  missions: string;
  sectors: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface ServicePageContent {
  /** Publie un service créé en brouillon ; sans effet sur les autres. */
  published: boolean;
  problem: string;
  steps: string;
  deliverables: string;
  delay: string;
  clientInputs: string;
  limits: string;
  /** Affiché seulement avec l'accord écrit du client (`authorized`). */
  caseStudy: { client: string; summary: string; authorized: boolean };
  /** Image d'un vrai livrable anonymisé (clé de fichier) ; vide : l'exemple fictif est affiché. */
  preview: { imageKey: string; authorized: boolean };
  faq: FaqItem[];
}

export interface FormulaContent {
  name: string;
  duration: string;
  summary: string;
  scope: string;
  deliverables: string;
  /** Prix indicatif ou fourchette, saisi par le client ; vide = « Sur devis ». */
  price: string;
  paymentTerms: string;
  deadlines: string;
  revisions: string;
  /** Limites : ce qui n'est pas compris. */
  exclusions: string;
  conditions: string;
  clientDuties: string;
}

const LEGAL_KEYS = ["legalName", "legalForm", "capital", "legalAddress", "rccm", "taxAccount", "publicationDirector", "host", "hostAddress", "hostContact", "intellectualProperty"] as const;
export type LegalContent = Record<(typeof LEGAL_KEYS)[number], string>;

/** Rubriques de la politique de confidentialité, dans l'ordre d'affichage. Leur texte est fourni ou validé par le client. */
export const PRIVACY_SECTIONS = [
  ["controller", "Responsable du traitement"],
  ["collected", "Données collectées"],
  ["purposes", "Finalités"],
  ["legalBasis", "Base légale de chaque traitement"],
  ["retention", "Durées de conservation"],
  ["recipients", "Destinataires et prestataires"],
  ["security", "Sécurité des données"],
  ["cookies", "Cookies et mesure d'audience"],
  ["newsletter", "Newsletter"],
  ["rights", "Vos droits (loi ivoirienne n° 2013-450)"],
] as const;
export type PrivacyContent = Record<(typeof PRIVACY_SECTIONS)[number][0], string>;

export interface AboutContent {
  outcomes: string;
  /** Une étape par ligne : « Titre » ou « Titre : description ». */
  method: string;
  scopeStatement: string;
  confidentiality: string;
}

export interface PublicPages extends LegalContent {
  privacyText: string;
  privacy: PrivacyContent;
  /** Jour de la dernière modification de la politique (AAAA-MM-JJ), tenu par le serveur. */
  privacyUpdatedAt: string;
  /** Coché par le cabinet après relecture : retire l'alerte du tableau de bord. */
  privacyValidated: boolean;
  about: AboutContent;
  formulas: Record<string, FormulaContent>;
  services: Record<string, ServicePageContent>;
}

/** Personne et réseaux sociaux, édités dans l'admin (Paramètres → Profil du cabinet). */
export interface IdentitySettings {
  ownerName: string;
  ownerTitle: string;
  facebook: string;
  instagram: string;
  linkedin: string;
}

const defaultLink = (label: string): string => socialLinks.find((l) => l.label === label)?.href ?? "";

export const defaultIdentitySettings = (): IdentitySettings => ({
  ownerName: consultant.name,
  ownerTitle: consultant.role,
  facebook: defaultLink("Facebook"),
  instagram: defaultLink("Instagram"),
  linkedin: "",
});

/** Nombre d'emplacements de FAQ proposés par page de service (3 à 4 questions). */
export const FAQ_SLOTS = 4;

/** Seuls les « 10+ ans » viennent du cahier des charges. Les deux autres restent masqués tant que le client ne les a pas saisis. */
export const DEFAULT_KEY_FIGURES: KeyFigures = { experience: "10+", missions: "", sectors: "" };

const defaultServicePage = (s: ServiceContent): ServicePageContent => ({
  published: !s.draft,
  problem: s.problem,
  steps: s.approach.join("\n"),
  deliverables: s.deliverables.join("\n"),
  delay: s.page?.delay ?? "",
  clientInputs: s.page?.clientInputs.join("\n") ?? "",
  limits: s.page?.limits.join("\n") ?? "",
  caseStudy: { client: "", summary: "", authorized: false },
  preview: { imageKey: "", authorized: false },
  faq: Array.from({ length: FAQ_SLOTS }, (_, i) => s.page?.faq[i] ?? { question: "", answer: "" }),
});

const blank = <K extends string>(keys: readonly K[]) => Object.fromEntries(keys.map((k) => [k, ""])) as Record<K, string>;

export const defaultPublicPages = (): PublicPages => ({
  ...blank(LEGAL_KEYS),
  privacyText: "",
  privacy: privacyDefaults(),
  privacyUpdatedAt: PRIVACY_TEXTS_DATE,
  privacyValidated: false,
  about: {
    outcomes: ["Diagnostic", "Rapport d'analyse", "Tableau de bord", "Plan d'action", "Suivi des recommandations"].join("\n"),
    method: ["Cadrage", "Collecte et fiabilisation des données", "Analyse", "Restitution", "Accompagnement"].join("\n"),
    scopeStatement: "",
    confidentiality: "",
  },
  formulas: Object.fromEntries(
    formulas.map((f) => [f.id, { name: f.name, duration: f.duration, summary: f.detail, ...blank(["scope", "deliverables", "price", "paymentTerms", "deadlines", "revisions", "exclusions", "conditions", "clientDuties"]) }]),
  ),
  services: Object.fromEntries(services.map((s) => [s.slug, defaultServicePage(s)])),
});

/** Ce que le public peut lire : uniquement du contenu fourni. */
export interface PublicIdentity {
  name: string;
  address: string;
  phone?: string;
  email?: string;
  ownerName?: string;
  ownerTitle?: string;
  socialLinks: { label: string; href: string }[];
}

export interface PublicService {
  problem?: string;
  steps: string[];
  deliverables: string[];
  delay?: string;
  clientInputs: string[];
  limits: string[];
  caseStudy?: { client: string; summary: string };
  /** Adresse de l'image d'un vrai livrable anonymisé. */
  previewImage?: string;
  faq: FaqItem[];
}

export interface PublicFormula {
  id: string;
  name: string;
  featured: boolean;
  duration?: string;
  summary?: string;
  scope?: string;
  deliverables: string[];
  price?: string;
  paymentTerms?: string;
  deadlines?: string;
  revisions?: string;
  exclusions: string[];
  conditions?: string;
  clientDuties: string[];
}

export interface PublicProfile {
  identity: PublicIdentity;
  voice: EditorialVoice;
  whatsapp: { number?: string; message: string };
  keyFigures: Partial<KeyFigures>;
  legal: Partial<LegalContent>;
  privacy: { sections: { key: keyof PrivacyContent; title: string; text: string }[]; extra?: string; updatedAt?: string };
  about: { outcomes: string[]; method: { title: string; text?: string }[]; scopeStatement?: string; confidentiality?: string };
  formulas: PublicFormula[];
  /** Services publiés seulement : un brouillon n'y figure pas. */
  services: Record<string, PublicService>;
}

const only = <T extends string>(value: T): T | undefined => (isProvided(value) ? (value.trim() as T) : undefined);

/** Texte saisi une ligne par élément : lignes vides et textes provisoires écartés, puce éventuelle retirée. */
export const linesOf = (value: string): string[] =>
  value
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*[-•*]\s+/, "").trim())
    .filter(isProvided);

const stepOf = (line: string): { title: string; text?: string } => {
  const [, title, text] = /^(.+?)\s*:\s+(.+)$/.exec(line) ?? [];
  return title && text ? { title, text } : { title: line };
};

interface CabinetContact {
  cabinetName: string;
  address: string;
  phone: string;
  email: string;
  publicIdentity: IdentitySettings;
}

export function toPublicIdentity({ cabinetName, address, phone, email, publicIdentity: p }: CabinetContact): PublicIdentity {
  const links = [["Facebook", p.facebook], ["Instagram", p.instagram], ["LinkedIn", p.linkedin]] as const;
  return {
    name: cabinetName,
    address,
    phone: only(phone),
    email: only(email),
    ownerName: only(p.ownerName),
    ownerTitle: only(p.ownerTitle),
    socialLinks: links.filter(([, href]) => isProvided(href)).map(([label, href]) => ({ label, href })),
  };
}

/** Valeurs d'origine, quand les Paramètres ne peuvent pas être lus. */
export const defaultIdentity = (): PublicIdentity =>
  toPublicIdentity({ cabinetName: "MANGA PERFORMANCE", address: contactInfo.address, phone: contactInfo.phone, email: process.env.CONTACT_EMAIL ?? "", publicIdentity: defaultIdentitySettings() });

interface PublicSettings extends CabinetContact {
  keyFigures: KeyFigures;
  publicPages: PublicPages;
  whatsappNumber: string;
  whatsappMessage: string;
  editorialVoice: EditorialVoice;
  lostProspectRetentionMonths: number | null;
  /** Adresse publique des fichiers du site ; absente en démonstration, où la clé est déjà une adresse. */
  filesBaseUrl?: string;
}

const fileUrl = (key: string, base?: string) => (base ? `${base.replace(/\/$/, "")}/${key}` : key);

export const toPublicService = (page: ServicePageContent, filesBaseUrl?: string): PublicService => ({
  problem: only(page.problem),
  steps: linesOf(page.steps),
  deliverables: linesOf(page.deliverables),
  delay: only(page.delay),
  clientInputs: linesOf(page.clientInputs),
  limits: linesOf(page.limits),
  previewImage: page.preview.authorized && page.preview.imageKey ? fileUrl(page.preview.imageKey, filesBaseUrl) : undefined,
  caseStudy: page.caseStudy.authorized && isProvided(page.caseStudy.client) && isProvided(page.caseStudy.summary) ? { client: page.caseStudy.client.trim(), summary: page.caseStudy.summary.trim() } : undefined,
  faq: page.faq.filter((f) => isProvided(f.question) && isProvided(f.answer)).map((f) => ({ question: f.question.trim(), answer: f.answer.trim() })),
});

/** Une formule sans nom n'est pas publiée. */
const toPublicFormulas = (contents: Record<string, FormulaContent>): PublicFormula[] =>
  formulas.flatMap(({ id, featured }) => {
    const f = contents[id];
    const name = f && only(f.name);
    if (!name) return [];
    return [
      {
        id,
        name,
        featured: featured === true,
        duration: only(f.duration),
        summary: only(f.summary),
        scope: only(f.scope),
        deliverables: linesOf(f.deliverables),
        price: only(f.price),
        paymentTerms: only(f.paymentTerms),
        deadlines: only(f.deadlines),
        revisions: only(f.revisions),
        exclusions: linesOf(f.exclusions),
        conditions: only(f.conditions),
        clientDuties: linesOf(f.clientDuties),
      },
    ];
  });

export function toPublicProfile(input: PublicSettings): PublicProfile {
  const { keyFigures, publicPages } = input;
  return {
    identity: toPublicIdentity(input),
    voice: input.editorialVoice,
    whatsapp: { number: only(input.whatsappNumber), message: only(input.whatsappMessage) ?? DEFAULT_WHATSAPP_MESSAGE },
    keyFigures: { experience: only(keyFigures.experience), missions: only(keyFigures.missions), sectors: only(keyFigures.sectors) },
    legal: Object.fromEntries(LEGAL_KEYS.map((key) => [key, only(publicPages[key])])),
    privacy: {
      sections: PRIVACY_SECTIONS.flatMap(([key, title]) => {
        // The rule comes from the setting the purge job obeys, so the published period is always the real one.
        const text = [only(publicPages.privacy[key]), key === "retention" ? lostProspectRule(input.lostProspectRetentionMonths) : undefined].filter(Boolean).join("\n");
        return text ? [{ key, title, text }] : [];
      }),
      updatedAt: only(publicPages.privacyUpdatedAt),
      extra: only(publicPages.privacyText),
    },
    about: {
      outcomes: linesOf(publicPages.about.outcomes),
      method: linesOf(publicPages.about.method).map(stepOf),
      scopeStatement: only(publicPages.about.scopeStatement),
      confidentiality: only(publicPages.about.confidentiality),
    },
    formulas: toPublicFormulas(publicPages.formulas),
    services: Object.fromEntries(
      services.flatMap((s) => {
        const page = publicPages.services[s.slug];
        return page && (!s.draft || page.published) ? [[s.slug, toPublicService(page, input.filesBaseUrl)]] : [];
      }),
    ),
  };
}

/** Services visibles du public, dans l'ordre du site. */
export const publishedServices = (profile: Pick<PublicProfile, "services">): ServiceContent[] => services.filter((s) => s.slug in profile.services);
/** Avant la lecture des Paramètres : tout sauf les brouillons. */
export const defaultServices = services.filter((s) => !s.draft);

/** Quand les Paramètres ne peuvent pas être lus : les textes d'origine, sans aucun chiffre. */
export const fallbackProfile = (): PublicProfile =>
  toPublicProfile({
    cabinetName: "MANGA PERFORMANCE",
    address: contactInfo.address,
    phone: contactInfo.phone,
    email: process.env.CONTACT_EMAIL ?? "",
    whatsappNumber: contactInfo.whatsappNumber,
    whatsappMessage: DEFAULT_WHATSAPP_MESSAGE,
    keyFigures: { experience: "", missions: "", sectors: "" },
    publicPages: defaultPublicPages(),
    publicIdentity: defaultIdentitySettings(),
    editorialVoice: "je",
    lostProspectRetentionMonths: null,
  });

/**
 * Paramètres enregistrés avant l'ajout d'un champ : le champ absent prend sa valeur d'origine, tout ce qui est
 * enregistré est conservé (un texte vidé exprès reste vide).
 */
export function withDefaults<T>(defaults: T, stored: unknown): T {
  const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
  if (stored === undefined) return defaults;
  if (!isObject(defaults) || !isObject(stored)) return stored as T;
  const merged: Record<string, unknown> = { ...stored };
  for (const [key, value] of Object.entries(defaults)) merged[key] = withDefaults(value, stored[key]);
  return merged as T;
}

/** Données structurées Google d'une FAQ (JSON-LD `FAQPage`) ; `null` tant qu'aucune question n'est fournie. */
export function faqJsonLd(faq: FaqItem[]): Record<string, unknown> | null {
  const items = faq.filter((f) => isProvided(f.question) && isProvided(f.answer));
  if (items.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({ "@type": "Question", name: f.question.trim(), acceptedAnswer: { "@type": "Answer", text: f.answer.trim() } })),
  };
}
