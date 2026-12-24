import type { Metadata } from "next";
import { BlogList } from "@/components/public/blog";
import { PageIntro, Section } from "@/components/public/section";
import { Breadcrumb } from "@/components/public/structured-data";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/blog");

export default function Page() {
  return (
    <>
      <Breadcrumb path="/blog" />
      <PageIntro title="Blog" description="Contrôle de gestion, data et audit." />
      <Section>
        <BlogList filterable />
      </Section>
    </>
  );
}
