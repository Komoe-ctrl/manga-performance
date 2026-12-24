import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { PAGE_SEO } from "@/lib/seo/pages";
import { BUILD_DATE, absoluteUrl } from "@/lib/seo/site";
import { listPublicReferences, listPublicTestimonials, publishedPosts } from "@/lib/services";

/** Pages publiques qui ont quelque chose à montrer : jamais de brouillon, de page vide ni d'espace privé. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Built on request, not at build time: it depends on what is published, which lives in the database.
  await connection();
  const [posts, references, testimonials] = await Promise.all([publishedPosts(), listPublicReferences(), listPublicTestimonials()]);
  const empty = new Set<string>();
  if (posts.length === 0) empty.add("/blog");
  if (references.length === 0 && testimonials.length === 0) empty.add("/references");

  const newestPost = posts.map((p) => p.updatedAt ?? p.publishedAt ?? "").sort().at(-1);
  return [
    ...Object.keys(PAGE_SEO)
      .filter((path) => !empty.has(path))
      .map((path) => ({ url: absoluteUrl(path), lastModified: (path === "/blog" && newestPost) || BUILD_DATE })),
    ...posts.map((p) => ({ url: absoluteUrl(`/blog/${p.slug}`), lastModified: p.updatedAt ?? p.publishedAt ?? BUILD_DATE })),
  ];
}
