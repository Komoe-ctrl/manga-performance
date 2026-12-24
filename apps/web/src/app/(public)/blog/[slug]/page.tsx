import type { Metadata } from "next";
import { ArticleView } from "@/components/public/blog";
import { ArticleBreadcrumb } from "@/components/public/structured-data";
import { Section } from "@/components/public/section";
import { buildMetadata } from "@/lib/seo/pages";
import { USE_DB, getBlogPost, publishedPosts } from "@/lib/services";

/** With a real database, a build must not need it: articles are rendered on first visit instead. */
const skipDataAtBuild = () => USE_DB && process.env.NEXT_PHASE === "phase-production-build";

export async function generateStaticParams() {
  if (skipDataAtBuild()) return [{ slug: "article" }];
  try {
    const posts = await publishedPosts();
    if (posts.length > 0) return posts.map((b) => ({ slug: b.slug }));
  } catch {
    // A build must not depend on the database being reachable.
  }
  // Cache Components needs at least one param to validate the route. Real articles are rendered
  // on first visit, and refreshed by `revalidatePath` when they are published or edited.
  return [{ slug: "article" }];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (skipDataAtBuild()) return { robots: { index: false } };
  // A failed read says nothing about the article: only a real "not found" may be kept out of the index.
  const post = await getBlogPost(slug).catch(() => undefined);
  if (post === undefined) return {};
  if (post === null) return { title: "Article introuvable", robots: { index: false } };
  const title = post.seo.metaTitle ?? post.title;
  const description = post.seo.metaDescription ?? post.excerpt;
  return buildMetadata({ path: `/blog/${post.slug}`, title, description, type: "article", image: post.coverImage, publishedTime: post.publishedAt });
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <Section>
      <ArticleBreadcrumb slug={slug} />
      <div className="mx-auto max-w-3xl">
        <ArticleView slug={slug} />
      </div>
    </Section>
  );
}
