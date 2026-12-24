import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { services } from "@/lib/content/site";
import { PAGE_SEO } from "@/lib/seo/pages";
import { BUILD_DATE, absoluteUrl } from "@/lib/seo/site";
import { getPublicProfile, listPublicReferences, publishedPosts } from "@/lib/services";

/** Pages publiques qui ont quelque chose à montrer : jamais de brouillon, de page vide ni d'espace privé. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Built on request, not at build time: it depends on what is published, which lives in the database.
  await connection();
  const [posts, references, profile] = await Promise.all([publishedPosts(), listPublicReferences(), getPublicProfile()]);
  const empty = new Set<string>();
  if (posts.length === 0) empty.add("/blog");
  if (references.length === 0) empty.add("/references");
  for (const { slug } of services) if (!(slug in profile.services)) empty.add(`/services/${slug}`);

  const newestPost = posts.map((p) => p.updatedAt ?? p.publishedAt ?? "").sort().at(-1);
  return [
    ...Object.keys(PAGE_SEO)
      .filter((path) => !empty.has(path))
      .map((path) => ({ url: absoluteUrl(path), lastModified: (path === "/blog" && newestPost) || BUILD_DATE })),
    ...posts.map((p) => ({ url: absoluteUrl(`/blog/${p.slug}`), lastModified: p.updatedAt ?? p.publishedAt ?? BUILD_DATE })),
  ];
}
