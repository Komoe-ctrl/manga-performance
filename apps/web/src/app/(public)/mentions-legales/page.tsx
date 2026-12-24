import type { Metadata } from "next";
import { PageIntro, Section } from "@/components/public/section";
import { LegalInfo } from "@/components/public/legal-details";
import { contactInfo } from "@/lib/content/site";
import { Breadcrumb } from "@/components/public/structured-data";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/mentions-legales");

export default function Page() {
  return (
    <>
      <Breadcrumb path="/mentions-legales" />
      <PageIntro title="Mentions légales" />
      <Section>
        <div className="max-w-2xl space-y-3 text-sm">
          <p><strong>Éditeur :</strong> MANGA PERFORMANCE, Abidjan, Côte d&apos;Ivoire.</p>
          <p><strong>Contact :</strong> <a href={`mailto:${contactInfo.email}`} className="underline">{contactInfo.email}</a> · {contactInfo.phone}</p>
          <LegalInfo />
        </div>
      </Section>
    </>
  );
}
