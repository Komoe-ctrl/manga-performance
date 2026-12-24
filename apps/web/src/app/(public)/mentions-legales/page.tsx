import type { Metadata } from "next";
import { PageIntro, Section } from "@/components/public/section";
import { FromProfile } from "@/components/public/from-profile";
import { LegalNotice } from "@/components/public/legal-details";
import { Breadcrumb } from "@/components/public/structured-data";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/mentions-legales");

export default function Page() {
  return (
    <>
      <Breadcrumb path="/mentions-legales" />
      <PageIntro title="Mentions légales" />
      <Section>
        <div className="max-w-2xl space-y-8 text-sm">
          <FromProfile>{(profile) => <LegalNotice profile={profile} />}</FromProfile>
        </div>
      </Section>
    </>
  );
}
