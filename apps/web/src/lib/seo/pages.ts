import type { Metadata } from "next";
import { services } from "@/lib/content/site";
import { absoluteUrl } from "./site";

export const BRAND = "MANGA PERFORMANCE";
export const SHARE_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: "MANGA PERFORMANCE : audit, data et contrôle de gestion à Abidjan" };

export interface PageSeo {
  /** Sujet seul : « | MANGA PERFORMANCE » est ajouté par `pageMetadata`. */
  title: string;
  /** 140 à 160 caractères, différente sur chaque page. */
  description: string;
  /** Libellé dans le fil d'Ariane. */
  crumb: string;
}

/** Titre et description de chaque page publique dont l'adresse est fixe. Les articles ont les leurs dans l'admin. */
export const PAGE_SEO: Record<string, PageSeo> = {
  "/": {
    title: "Contrôle de gestion, audit et data à Abidjan",
    description: "Cabinet de conseil indépendant à Abidjan : business plan bancable, tableaux de bord KPI, trésorerie et maîtrise des coûts pour les PME de Côte d'Ivoire.",
    crumb: "Accueil",
  },
  "/a-propos": {
    title: "Diakité Manga, consultant en contrôle de gestion",
    description: "Diakité Manga, consultant indépendant en audit, data analytique et contrôle de gestion à Abidjan : son parcours, sa méthode et ses secteurs d'intervention.",
    crumb: "À propos",
  },
  "/services": {
    title: "Services de contrôle de gestion et d'audit",
    description: "Des missions pour reprendre la main sur vos chiffres : business plan bancable, tableaux de bord KPI, pilotage de la trésorerie et maîtrise des coûts.",
    crumb: "Services",
  },
  ...Object.fromEntries(
    services.map((s) => [`/services/${s.slug}`, { title: s.seoTitle, description: s.seoDescription, crumb: s.title }]),
  ),
  "/references": {
    title: "Références clients et témoignages",
    description: "Les entreprises accompagnées par MANGA PERFORMANCE en contrôle de gestion, audit et data, et ce que leurs dirigeants disent du travail mené avec le cabinet.",
    crumb: "Références",
  },
  "/blog": {
    title: "Blog de contrôle de gestion et d'audit",
    description: "Conseils pratiques de contrôle de gestion, de data et d'audit pour les dirigeants d'entreprises ivoiriennes : coûts, trésorerie, budget et tableaux de bord.",
    crumb: "Blog",
  },
  "/contact": {
    title: "Contact et rendez-vous à Abidjan",
    description: "Contactez le cabinet MANGA PERFORMANCE à Abidjan par formulaire, téléphone ou WhatsApp, et proposez un créneau pour un échange de 30 minutes sans engagement.",
    crumb: "Contact",
  },
  "/mentions-legales": {
    title: "Mentions légales du cabinet de conseil",
    description: "Mentions légales du site mangaperformance.com : éditeur du site, coordonnées du cabinet MANGA PERFORMANCE à Abidjan et informations sur la publication.",
    crumb: "Mentions légales",
  },
  "/confidentialite": {
    title: "Politique de confidentialité des données",
    description: "Comment MANGA PERFORMANCE utilise les données transmises par le formulaire de contact, la newsletter et le chatbot, et comment demander leur suppression.",
    crumb: "Politique de confidentialité",
  },
};

/** Page /references tant qu'aucune référence n'est publiée : elle n'en annonce pas. */
export const SECTORS_SEO: PageSeo = {
  title: "Secteurs d'intervention et méthode",
  description: "Les secteurs dans lesquels MANGA PERFORMANCE intervient en Côte d'Ivoire et le déroulement d'une mission, du cadrage à l'accompagnement de vos équipes.",
  crumb: "Secteurs d'intervention",
};

export const fullTitle = (title: string): string => `${title} | ${BRAND}`;

/** Métadonnées complètes d'une page : titre, description, adresse canonique, Open Graph et Twitter. */
export function buildMetadata(input: { path: string; title: string; description: string; type?: "website" | "article"; image?: string; publishedTime?: string }): Metadata {
  const title = fullTitle(input.title);
  const url = absoluteUrl(input.path);
  const images = input.image ? [{ url: input.image, alt: input.title }] : [SHARE_IMAGE];
  return {
    title: { absolute: title },
    description: input.description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description: input.description,
      url,
      siteName: BRAND,
      locale: "fr_FR",
      images,
      ...(input.type === "article" ? { type: "article" as const, publishedTime: input.publishedTime } : { type: "website" as const }),
    },
    twitter: { card: "summary_large_image", title, description: input.description, images },
  };
}

export function pageMetadata(path: string): Metadata {
  const seo = PAGE_SEO[path];
  if (!seo) throw new Error(`No SEO entry for ${path}`);
  return buildMetadata({ path, title: seo.title, description: seo.description });
}
