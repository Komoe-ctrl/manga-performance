import type { MetadataRoute } from "next";
import { SITE_INDEXABLE, absoluteUrl } from "@/lib/seo/site";

export default function robots(): MetadataRoute.Robots {
  // Recette : rien ne doit être exploré ni indexé (`SITE_INDEXABLE=false`).
  if (!SITE_INDEXABLE) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/espace-client", "/api"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
