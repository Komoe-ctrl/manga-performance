import { Suspense } from "react";
import { connection } from "next/server";
import { defaultIdentity, type PublicIdentity, type PublicProfile } from "@/lib/content/public-profile";
import { services } from "@/lib/content/site";
import { breadcrumbJsonLd, organizationJsonLd, personJsonLd, serviceJsonLd, type JsonLd } from "@/lib/seo/json-ld";
import { getBlogPost, getPublicProfile } from "@/lib/services";

/** `<` est échappé : aucun texte saisi dans l'admin ne peut fermer la balise. */
export function JsonLdScript({ data }: { data: JsonLd }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export const Breadcrumb = ({ path, leaf }: { path: string; leaf?: string }) => <JsonLdScript data={breadcrumbJsonLd(path, leaf)} />;

type Build = (identity: PublicIdentity, profile: PublicProfile | null) => (JsonLd | null)[];

/** Lu à chaque visite, dans le HTML envoyé par le serveur : le build, lui, n'a pas de base de données. */
async function FromProfile({ build }: { build: Build }) {
  await connection();
  const profile = await getPublicProfile().catch(() => null);
  return build(profile?.identity ?? defaultIdentity(), profile).map((data, i) => (data ? <JsonLdScript key={i} data={data} /> : null));
}

const Deferred = ({ build }: { build: Build }) => (
  <Suspense fallback={null}>
    <FromProfile build={build} />
  </Suspense>
);

export const OrganizationData = () => <Deferred build={(identity) => [organizationJsonLd(identity)]} />;
export const PersonData = () => <Deferred build={(identity) => [personJsonLd(identity)]} />;

/** Article : son titre est en base, lu avec la page. Rien pour un article introuvable. */
async function ArticleTrail({ slug }: { slug: string }) {
  await connection();
  const post = await getBlogPost(slug).catch(() => null);
  return post ? <Breadcrumb path={`/blog/${post.slug}`} leaf={post.title} /> : null;
}

export const ArticleBreadcrumb = ({ slug }: { slug: string }) => (
  <Suspense fallback={null}>
    <ArticleTrail slug={slug} />
  </Suspense>
);

export function ServiceData({ slug }: { slug: string }) {
  const service = services.find((s) => s.slug === slug);
  return service ? <Deferred build={(identity, profile) => serviceJsonLd(service, identity, profile?.services[slug]?.faq ?? [])} /> : null;
}
