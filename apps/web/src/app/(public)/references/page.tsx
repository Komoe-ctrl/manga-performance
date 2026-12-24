import type { Metadata } from "next";
import { PageIntro } from "@/components/public/section";
import { ReferencesGrid, TestimonialsSection } from "@/components/public/references";
import { Breadcrumb } from "@/components/public/structured-data";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/references");

export default function Page() {
  return (
    <>
      <Breadcrumb path="/references" />
      <PageIntro title="Références" description="Les entreprises qui nous font confiance." />
      <ReferencesGrid />
      <TestimonialsSection />
    </>
  );
}
