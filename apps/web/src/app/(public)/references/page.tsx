import type { Metadata } from "next";
import { DiagnosticCta } from "@/components/public/cta";
import { FromProfile, readPublicReferences } from "@/components/public/from-profile";
import { MethodSteps, SectorChips } from "@/components/public/profile-sections";
import { CaseStudiesSection, ReferencesGrid, TestimonialsSection } from "@/components/public/references";
import { PageIntro, Section } from "@/components/public/section";
import { Breadcrumb } from "@/components/public/structured-data";
import { SECTORS_SEO, buildMetadata, pageMetadata } from "@/lib/seo/pages";

// The title of the page depends on what is published: it is sent in one piece, like the service pages.
export const instant = false;

/** Sans référence publiée, la page présente les secteurs et la méthode, hors de l'index des moteurs de recherche. */
export async function generateMetadata(): Promise<Metadata> {
  const references = await readPublicReferences();
  if (references && references.length > 0) return pageMetadata("/references");
  // Une lecture en échec ne dit rien de ce qui est publié : elle ne sort pas la page de l'index.
  return { ...buildMetadata({ path: "/references", ...SECTORS_SEO }), ...(references ? { robots: { index: false, follow: true } } : {}) };
}

export default async function Page() {
  const references = (await readPublicReferences()) ?? [];
  if (references.length > 0) {
    return (
      <>
        <Breadcrumb path="/references" />
        <PageIntro title="Références" description="Les entreprises qui nous font confiance." />
        <ReferencesGrid references={references} />
        <CaseStudiesSection />
        <TestimonialsSection />
      </>
    );
  }
  return (
    <>
      <PageIntro title="Nos secteurs d'intervention" description="Les entreprises auxquelles le cabinet s'adresse, et le déroulement d'une mission." />
      <Section title="Secteurs">
        <SectorChips />
      </Section>
      <FromProfile>
        {({ about }) =>
          about.method.length > 0 && (
            <Section title="Notre méthode, étape par étape" tone="muted">
              <MethodSteps steps={about.method} />
            </Section>
          )
        }
      </FromProfile>
      <CaseStudiesSection />
      <Section title="Parlons de votre situation">
        <DiagnosticCta secondary="outline" />
      </Section>
    </>
  );
}
