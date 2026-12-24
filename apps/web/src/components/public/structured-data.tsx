import type { PublicIdentity, PublicProfile } from "@/lib/content/public-profile";
import { services } from "@/lib/content/site";
import { breadcrumbJsonLd, organizationJsonLd, personJsonLd, serviceJsonLd, type JsonLd } from "@/lib/seo/json-ld";
import { FromProfile } from "./from-profile";

/** `<` est échappé : aucun texte saisi dans l'admin ne peut fermer la balise. */
export function JsonLdScript({ data }: { data: JsonLd }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export const Breadcrumb = ({ path, leaf }: { path: string; leaf?: string }) => <JsonLdScript data={breadcrumbJsonLd(path, leaf)} />;

type Build = (identity: PublicIdentity, profile: PublicProfile) => (JsonLd | null)[];

const Deferred = ({ build }: { build: Build }) => (
  <FromProfile>{(profile) => build(profile.identity, profile).map((data, i) => (data ? <JsonLdScript key={i} data={data} /> : null))}</FromProfile>
);

export const OrganizationData = () => <Deferred build={(identity) => [organizationJsonLd(identity)]} />;
export const PersonData = () => <Deferred build={(identity) => [personJsonLd(identity)]} />;

export function ServiceData({ slug }: { slug: string }) {
  const service = services.find((s) => s.slug === slug);
  return service ? <Deferred build={(identity, profile) => serviceJsonLd(service, identity, profile.services[slug]?.faq ?? [])} /> : null;
}
