import type { Metadata } from "next";
import { BlogIndex } from "@/components/public/blog";
import { readPublishedPosts } from "@/components/public/from-profile";
import { PageIntro, Section } from "@/components/public/section";
import { Breadcrumb } from "@/components/public/structured-data";
import { pageMetadata } from "@/lib/seo/pages";

/** Hors de l'index tant qu'aucun article n'est publié. Une lecture en échec ne dit rien : la page reste indexable. */
export async function generateMetadata(): Promise<Metadata> {
  const posts = await readPublishedPosts();
  return { ...pageMetadata("/blog"), ...(posts?.length === 0 ? { robots: { index: false, follow: true } } : {}) };
}

export default function Page() {
  return (
    <>
      <Breadcrumb path="/blog" />
      <PageIntro title="Blog" description="Contrôle de gestion, data et audit." />
      <Section>
        <BlogIndex />
      </Section>
    </>
  );
}
