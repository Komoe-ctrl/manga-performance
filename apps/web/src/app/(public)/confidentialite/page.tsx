import type { Metadata } from "next";
import { PageIntro, Section } from "@/components/public/section";
import { PrivacyFullText } from "@/components/public/legal-details";
import { contactInfo } from "@/lib/content/site";
import { Breadcrumb } from "@/components/public/structured-data";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/confidentialite");

export default function Page() {
  return (
    <>
      <Breadcrumb path="/confidentialite" />
      <PageIntro title="Politique de confidentialité" />
      <Section>
        <div className="max-w-2xl space-y-3 text-sm">
          <p>
            Les données collectées via le formulaire de contact, la newsletter et le chatbot servent uniquement à répondre
            à vos demandes et à vous informer, dans le respect de la loi ivoirienne n° 2013-450 sur la protection des
            données à caractère personnel.
          </p>
          <p>Vous pouvez demander l&apos;accès, la rectification ou la suppression de vos données à tout moment en écrivant à <a href={`mailto:${contactInfo.email}`} className="underline">{contactInfo.email}</a>.</p>
          <PrivacyFullText />
        </div>
      </Section>
    </>
  );
}
