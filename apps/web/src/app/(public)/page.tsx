import type { Metadata } from "next";
import { DiagnosticCta } from "@/components/public/cta";
import { FromProfile } from "@/components/public/from-profile";
import { LatestPosts } from "@/components/public/blog";
import { NewsletterForm } from "@/components/public/newsletter-form";
import { Marquee, HeroVisual } from "@/components/public/motion";
import { Typewriter } from "@/components/public/motion-client";
import { KeyFigures } from "@/components/public/key-figures";
import { TrustedBySection } from "@/components/public/references";
import { Section } from "@/components/public/section";
import { HomeServiceCards } from "@/components/public/service-cards";
import { OrganizationData } from "@/components/public/structured-data";
import { AboutTeaser, Formulas, ProblemChips } from "@/components/public/profile-sections";
import { sectors } from "@/lib/content/profile";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/");

const HERO_WORDS = ["Audit", "Data Analytique", "Contrôle de gestion"];
const SECTOR_ITEMS = sectors;
const SKILL_ITEMS = ["Business plan bancable", "Tableaux de bord KPI", "Trésorerie", "Maîtrise des coûts", "Audit", "Data"];

export default function HomePage() {
  return (
    <>
      <OrganizationData />
      <div className="relative overflow-hidden bg-primary text-primary-foreground">
        <div className="hero-grid absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 md:grid-cols-[1.3fr_1fr]">
          <div>
            <p className="rise text-sm font-semibold uppercase tracking-widest text-accent">
              Cabinet de conseil · <Typewriter phrases={HERO_WORDS} />
            </p>
            <h1 className="rise mt-4 text-4xl font-extrabold leading-tight md:text-6xl" style={{ "--i": 1 } as React.CSSProperties}>
              Vos coûts vous échappent&nbsp;? <span className="bg-gradient-to-r from-accent to-amber-200 bg-clip-text text-transparent">Pilotez-les.</span>
            </h1>
            <p className="rise mt-5 max-w-xl text-lg text-slate-200" style={{ "--i": 2 } as React.CSSProperties}>
              Audit, data et contrôle de gestion pour les PME et entreprises d&apos;Abidjan et de Côte d&apos;Ivoire.
            </p>
            <div className="rise mt-8" style={{ "--i": 3 } as React.CSSProperties}>
              <DiagnosticCta secondary="outlineLight" primaryClassName="btn-shine pulse-ring" />
            </div>
          </div>
          <div className="rise" style={{ "--i": 2 } as React.CSSProperties}>
            <HeroVisual />
          </div>
        </div>
      </div>

      <div className="border-y border-white/10 bg-[#111d35] py-4 text-sm font-semibold uppercase tracking-wider text-white" aria-label="Secteurs accompagnés">
        <Marquee items={SECTOR_ITEMS} />
      </div>

      <FromProfile>{({ voice }) => <ProblemChips voice={voice} />}</FromProfile>

      <Section title="Nos services">
        <HomeServiceCards />
      </Section>

      <div className="bg-accent py-5 text-lg font-bold uppercase tracking-wide text-accent-foreground" aria-hidden="true">
        <Marquee items={SKILL_ITEMS} reverse />
      </div>

      <FromProfile>
        {({ voice, formulas, keyFigures }) => (
          <>
            <AboutTeaser voice={voice} />
            <Formulas formulas={formulas} />
            <KeyFigures figures={keyFigures} />
          </>
        )}
      </FromProfile>

      <TrustedBySection />

      <LatestPosts />

      <Section title="Restez informé" intro="Recevez nos conseils de pilotage et de gestion, sans spam.">
        <div className="reveal">
          <NewsletterForm />
        </div>
      </Section>
    </>
  );
}
