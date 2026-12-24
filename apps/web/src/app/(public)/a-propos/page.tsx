import type { Metadata } from "next";
import { Breadcrumb, PersonData } from "@/components/public/structured-data";
import { Section } from "@/components/public/section";
import { AboutDetails, ConsultantPhoto, Formulas, KeyMissions, ProblemChips, SectorChips } from "@/components/public/profile-sections";
import { DiagnosticCta } from "@/components/public/cta";
import { FromProfile } from "@/components/public/from-profile";
import { consultant, tagline } from "@/lib/content/profile";
import { voiceText } from "@/lib/content/voice";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/a-propos");

export default function Page() {
  return (
    <>
      <Breadcrumb path="/a-propos" />
      <PersonData />
      <div className="relative overflow-hidden bg-primary text-primary-foreground">
        <div className="hero-grid absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-[auto_1fr]">
          <div className="rise">
            <ConsultantPhoto className="mx-auto h-56 w-56 md:h-72 md:w-72" priority />
          </div>
          <div>
            <p className="rise text-sm font-semibold uppercase tracking-widest text-accent">Consultant</p>
            <h1 className="rise mt-2 text-4xl font-extrabold md:text-5xl" style={{ "--i": 1 } as React.CSSProperties}>{consultant.name}</h1>
            <p className="rise mt-2 text-slate-300" style={{ "--i": 2 } as React.CSSProperties}>Audit · Data Analytique · Contrôle de Gestion</p>
            <p className="rise mt-5 max-w-2xl text-lg text-slate-200" style={{ "--i": 3 } as React.CSSProperties}><FromProfile fallback={voiceText("bio", "je")}>{({ voice }) => voiceText("bio", voice)}</FromProfile></p>
            <blockquote className="rise mt-5 max-w-2xl border-l-4 border-accent pl-4 italic text-accent" style={{ "--i": 4 } as React.CSSProperties}>
              « {consultant.quote} »
            </blockquote>
          </div>
        </div>
      </div>

      <Section title="Parcours et diplômes">
        <ul className="reveal grid gap-4 sm:grid-cols-2">
          <li className="card-lift rounded-xl border border-border p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-warning">Diplôme</p>
            <p className="mt-1 font-bold text-primary">MBA Audit &amp; Contrôle de Gestion</p>
          </li>
          <li className="card-lift rounded-xl border border-border p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-warning">Expérience</p>
            <p className="mt-1 font-bold text-primary">Plus de 10 ans en audit, data et contrôle de gestion</p>
          </li>
        </ul>
      </Section>

      <FromProfile>
        {({ voice, formulas, about }) => (
          <>
            <ProblemChips voice={voice} />
            <Section title={voiceText("keyMissions", voice)} tone="muted">
              <div className="reveal"><KeyMissions /></div>
            </Section>
            <Section title="Secteurs d'intervention">
              <div className="reveal"><SectorChips /></div>
            </Section>
            <Formulas formulas={formulas} tone="muted" />
            <AboutDetails about={about} />
          </>
        )}
      </FromProfile>

      <Section>
        <div className="reveal rounded-2xl bg-primary p-8 text-center text-primary-foreground">
          <p className="font-heading text-2xl font-bold">{tagline}</p>
          <FromProfile fallback={<p className="mt-2">&nbsp;</p>}>
            {({ identity }) => <p className="mt-2 text-slate-300">{[identity.phone, identity.email].filter(Boolean).join(" · ")}</p>}
          </FromProfile>
          <DiagnosticCta secondary="outlineLight" className="mt-5 justify-center" primaryClassName="btn-shine" />
        </div>
      </Section>
    </>
  );
}
