import type { Metadata } from "next";
import { Breadcrumb, OrganizationData } from "@/components/public/structured-data";
import { EmailLink, PhoneLink } from "@/components/public/contact-links";
import { FromProfile } from "@/components/public/from-profile";
import { ContactForm } from "@/components/public/contact-form";
import { PageIntro, Section } from "@/components/public/section";
import { contactInfo } from "@/lib/content/site";
import { WhatsAppButton } from "@/components/public/whatsapp";
import { buttonVariants } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/contact");

export default function Page() {
  return (
    <>
      <Breadcrumb path="/contact" />
      <OrganizationData />
      <PageIntro title="Contact" description="Parlez-nous de votre besoin : réponse sous 24 h ouvrées." />
      <Section>
        <div className="grid gap-10 md:grid-cols-2">
          <ContactForm />
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-primary">Coordonnées</h2>
              <FromProfile fallback={<div className="min-h-24" aria-busy="true" />}>
                {({ identity }) => (
                  <ul className="mt-2 space-y-1 text-sm">
                    <li>{identity.address}</li>
                    {identity.phone && <li><PhoneLink identity={identity} className="underline" /></li>}
                    {identity.email && <li><EmailLink identity={identity} className="underline" /></li>}
                    <li>{contactInfo.hours}</li>
                  </ul>
                )}
              </FromProfile>
              <WhatsAppButton message="Bonjour, je souhaite prendre contact avec MANGA PERFORMANCE." className="mt-4" />
            </div>
            <div id="rendez-vous" className="scroll-mt-24">
              <h2 className="text-lg font-bold text-primary">Prendre rendez-vous</h2>
              {/* TODO: remplacer par le calendrier Calendly du client quand son lien sera fourni */}
              <div className="mt-2 space-y-3 rounded-xl border border-border bg-muted/40 p-5">
                <p className="text-sm text-muted-foreground">
                  Un échange de 30 minutes, sans engagement, pour faire le point sur votre situation. Choisissez ce qui vous convient :
                </p>
                <FromProfile>
                  {({ identity }) => (
                    <div className="flex flex-wrap gap-2">
                      {identity.phone && <a href={`tel:${identity.phone.replace(/\s/g, "")}`} className={buttonVariants({ variant: "primary", size: "sm" })}>Appeler maintenant</a>}
                      {identity.email && <a data-analytics="appointment" href={`mailto:${identity.email}?subject=Demande%20de%20rendez-vous`} className={buttonVariants({ variant: "outline", size: "sm" })}>Proposer un créneau par email</a>}
                    </div>
                  )}
                </FromProfile>
                <p className="text-xs text-muted-foreground">{contactInfo.hours}</p>
              </div>
            </div>
          </div>
        </div>
      </Section>
    </>
  );
}
