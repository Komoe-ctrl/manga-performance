import type { Metadata } from "next";
import { PageIntro, Section } from "@/components/public/section";
import { FromProfile } from "@/components/public/from-profile";
import { PrivacyPolicy } from "@/components/public/legal-details";
import { Breadcrumb } from "@/components/public/structured-data";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/confidentialite");

export default function Page() {
  return (
    <>
      <Breadcrumb path="/confidentialite" />
      <PageIntro title="Politique de confidentialité" />
      <Section>
        <div className="max-w-2xl space-y-8 text-sm">
          <p>
            Les données collectées via le formulaire de contact, la newsletter et le chatbot servent uniquement à répondre
            à vos demandes et à vous informer, dans le respect de la loi ivoirienne n° 2013-450 sur la protection des
            données à caractère personnel.
          </p>
          <FromProfile>{(profile) => <PrivacyPolicy profile={profile} />}</FromProfile>
        </div>
      </Section>
    </>
  );
}
