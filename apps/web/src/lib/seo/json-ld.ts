import type { FaqItem, PublicIdentity } from "@/lib/content/public-profile";
import { faqJsonLd } from "@/lib/content/public-profile";
import type { ServiceContent } from "@/lib/content/site";
import type { BlogPost } from "@/lib/types";
import { PAGE_SEO } from "./pages";
import { SITE_URL, absoluteUrl } from "./site";

/*
 * Données structurées (schema.org). Les coordonnées et les noms viennent des Paramètres de l'admin : un champ vide
 * n'est pas déclaré, et rien n'est inventé ici.
 */

export type JsonLd = Record<string, unknown>;

const CONTEXT = "https://schema.org";
const ORGANIZATION_ID = `${SITE_URL}/#cabinet`;
const PERSON_ID = `${SITE_URL}/#consultant`;
const COUNTRY = { "@type": "Country", name: "Côte d'Ivoire" };

/** L'adresse est un texte libre dans l'admin : ce qui n'est ni la ville ni le pays devient l'adresse postale. */
function postalAddress(address: string): JsonLd {
  const street = address
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part && !/^(abidjan|c[ôo]te d['’]ivoire)$/i.test(part))
    .join(", ");
  return { "@type": "PostalAddress", ...(street ? { streetAddress: street } : {}), addressLocality: "Abidjan", addressCountry: "CI" };
}

const person = (identity: PublicIdentity): JsonLd => ({
  "@type": "Person",
  "@id": PERSON_ID,
  name: identity.ownerName,
  ...(identity.ownerTitle ? { jobTitle: identity.ownerTitle } : {}),
  url: absoluteUrl("/a-propos"),
});

/** Accueil et contact. */
export const organizationJsonLd = (identity: PublicIdentity): JsonLd => ({
  "@context": CONTEXT,
  "@type": "ProfessionalService",
  "@id": ORGANIZATION_ID,
  name: identity.name,
  url: SITE_URL,
  logo: absoluteUrl("/images/logo.png"),
  image: absoluteUrl("/opengraph-image"),
  ...(identity.phone ? { telephone: identity.phone } : {}),
  ...(identity.email ? { email: identity.email } : {}),
  address: postalAddress(identity.address),
  areaServed: COUNTRY,
  ...(identity.ownerName ? { founder: person(identity) } : {}),
  ...(identity.socialLinks.length > 0 ? { sameAs: identity.socialLinks.map((l) => l.href) } : {}),
});

/** À propos : rien tant que le nom du consultant n'est pas renseigné. */
export const personJsonLd = (identity: PublicIdentity): JsonLd | null =>
  identity.ownerName
    ? { "@context": CONTEXT, ...person(identity), image: absoluteUrl("/images/consultant.jpg"), worksFor: { "@type": "ProfessionalService", "@id": ORGANIZATION_ID, name: identity.name, url: SITE_URL } }
    : null;

/** Page de service : `Service`, et `FAQPage` seulement si la FAQ est renseignée dans l'admin. */
export function serviceJsonLd(service: ServiceContent, identity: PublicIdentity, faq: FaqItem[]): JsonLd[] {
  const faqPage = faqJsonLd(faq);
  return [
    {
      "@context": CONTEXT,
      "@type": "Service",
      name: service.title,
      description: service.seoDescription,
      url: absoluteUrl(`/services/${service.slug}`),
      areaServed: COUNTRY,
      provider: { "@type": "ProfessionalService", "@id": ORGANIZATION_ID, name: identity.name, url: SITE_URL, address: postalAddress(identity.address) },
    },
    ...(faqPage ? [faqPage] : []),
  ];
}

/** Article publié : l'image de partage du site remplace une couverture absente. */
export function articleJsonLd(post: BlogPost, identity: PublicIdentity): JsonLd {
  const url = absoluteUrl(`/blog/${post.slug}`);
  const publisher = { "@type": "ProfessionalService", "@id": ORGANIZATION_ID, name: identity.name, url: SITE_URL, logo: { "@type": "ImageObject", url: absoluteUrl("/images/logo.png") } };
  return {
    "@context": CONTEXT,
    "@type": "Article",
    headline: post.title,
    description: post.seo.metaDescription ?? post.excerpt,
    image: post.coverImage ?? absoluteUrl("/opengraph-image"),
    url,
    mainEntityOfPage: url,
    inLanguage: "fr",
    ...(post.publishedAt ? { datePublished: post.publishedAt } : {}),
    ...(post.updatedAt ?? post.publishedAt ? { dateModified: post.updatedAt ?? post.publishedAt } : {}),
    author: identity.ownerName ? person(identity) : publisher,
    publisher,
  };
}

/** Fil d'Ariane déduit de l'adresse. `leaf` : titre d'une page absente de `PAGE_SEO` (un article). */
export function breadcrumbJsonLd(path: string, leaf?: string): JsonLd {
  const segments = path.split("/").filter(Boolean);
  const paths = ["/", ...segments.map((_, i) => `/${segments.slice(0, i + 1).join("/")}`)];
  return {
    "@context": CONTEXT,
    "@type": "BreadcrumbList",
    itemListElement: paths.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: PAGE_SEO[p]?.crumb ?? leaf ?? segments.at(-1), item: absoluteUrl(p) })),
  };
}
