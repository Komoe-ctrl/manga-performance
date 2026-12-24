import { consultant } from "@/lib/content/profile";
import { contactInfo, services, socialLinks } from "@/lib/content/site";
import { isProvided } from "@/lib/content/provided";

/*
 * Ce que le cabinet publie sur son site et qu'il édite dans l'admin (Paramètres) : chiffres clés, informations légales,
 * cas client et FAQ de chaque service. Tout ce qui n'est pas fourni reste vide ici, et n'est donc pas affiché
 * publiquement (voir `provided.ts`).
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
  caseStudy: { client: string; summary: string };
  faq: FaqItem[];
}

export interface PublicPages {
  legalForm: string;
  publicationDirector: string;
  host: string;
  privacyText: string;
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

/** TODO(client): valeurs par défaut. Le cahier des charges indiquait « 10+ ans » ; le reste est à confirmer. */
export const DEFAULT_KEY_FIGURES: KeyFigures = { experience: "10+", missions: "50+", sectors: "7" };

export const defaultPublicPages = (): PublicPages => ({
  legalForm: "",
  publicationDirector: "",
  host: "",
  privacyText: "",
  services: Object.fromEntries(
    services.map((s) => [s.slug, { caseStudy: { client: "", summary: "" }, faq: Array.from({ length: FAQ_SLOTS }, () => ({ question: "", answer: "" })) }]),
  ),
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

export interface PublicProfile {
  identity: PublicIdentity;
  keyFigures: Partial<KeyFigures>;
  legal: { legalForm?: string; publicationDirector?: string; host?: string; privacyText?: string };
  services: Record<string, { caseStudy?: { client: string; summary: string }; faq: FaqItem[] }>;
}

const only = <T extends string>(value: T): T | undefined => (isProvided(value) ? (value.trim() as T) : undefined);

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
  toPublicIdentity({ cabinetName: "MANGA PERFORMANCE", address: contactInfo.address, phone: contactInfo.phone, email: contactInfo.email, publicIdentity: defaultIdentitySettings() });

export function toPublicProfile(input: { keyFigures: KeyFigures; publicPages: PublicPages } & CabinetContact): PublicProfile {
  const { keyFigures, publicPages } = input;
  return {
    identity: toPublicIdentity(input),
    keyFigures: { experience: only(keyFigures.experience), missions: only(keyFigures.missions), sectors: only(keyFigures.sectors) },
    legal: { legalForm: only(publicPages.legalForm), publicationDirector: only(publicPages.publicationDirector), host: only(publicPages.host), privacyText: only(publicPages.privacyText) },
    services: Object.fromEntries(
      Object.entries(publicPages.services).map(([slug, page]) => [
        slug,
        {
          caseStudy: isProvided(page.caseStudy.client) && isProvided(page.caseStudy.summary) ? { client: page.caseStudy.client.trim(), summary: page.caseStudy.summary.trim() } : undefined,
          faq: page.faq.filter((f) => isProvided(f.question) && isProvided(f.answer)).map((f) => ({ question: f.question.trim(), answer: f.answer.trim() })),
        },
      ]),
    ),
  };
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
