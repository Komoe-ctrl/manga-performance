import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { MoreLink } from "@/components/shared/more-link";
import { consultant, keyMissions, problems, sectors } from "@/lib/content/profile";
import type { PublicFormula, PublicProfile } from "@/lib/content/public-profile";
import { voiceText, type EditorialVoice } from "@/lib/content/voice";
import { cn } from "@/lib/utils/cn";
import { Section } from "./section";

/** Portrait rond cerclé d'or, comme sur la fiche de présentation. */
export function ConsultantPhoto({ className }: { className?: string }) {
  return (
    <div className={cn("relative aspect-square overflow-hidden rounded-full border-4 border-accent bg-white shadow-xl ring-8 ring-accent/20", className)}>
      <Image
        src={consultant.photo}
        alt={consultant.photoAlt}
        width={636}
        height={724}
        sizes="(min-width: 768px) 320px, 240px"
        className="h-full w-full object-cover object-top"
      />
    </div>
  );
}

export function ProblemChips({ voice }: { voice: EditorialVoice }) {
  return (
    <Section title="Vous vous reconnaissez ?" intro={voiceText("problemsIntro", voice)}>
      <ul className="reveal flex flex-wrap gap-3">
        {problems.map((p) => (
          <li key={p} className="card-lift rounded-full border border-border bg-muted px-5 py-2.5 text-sm font-medium text-primary">
            {p}
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function AboutTeaser({ voice }: { voice: EditorialVoice }) {
  return (
    <Section tone="muted">
      <div className="reveal grid items-center gap-10 md:grid-cols-[auto_1fr]">
        <ConsultantPhoto className="mx-auto h-56 w-56 md:h-64 md:w-64" />
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-warning">{voiceText("aboutTeaser", voice)}</p>
          <h2 className="mt-1 text-2xl font-bold text-primary md:text-3xl">{consultant.name}, {consultant.role.toLowerCase()}</h2>
          <p className="mt-3 max-w-2xl text-muted-foreground">{voiceText("bio", voice)}</p>
          <blockquote className="mt-4 border-l-4 border-accent pl-4 italic text-primary">« {consultant.quote} »</blockquote>
          <MoreLink href="/a-propos" className="mt-6">Faire connaissance</MoreLink>
        </div>
      </div>
    </Section>
  );
}

export function KeyMissions() {
  return (
    <ul className="space-y-3">
      {keyMissions.map((m) => (
        <li key={m.title} className="card-lift flex gap-4 rounded-xl border border-border bg-background p-4">
          <span className="w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
          <div className="grid gap-1 sm:grid-cols-[14rem_1fr] sm:gap-4">
            <h3 className="font-bold text-primary">{m.title}</h3>
            <p className="text-sm text-muted-foreground">{m.text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function SectorChips() {
  return (
    <ul className="flex flex-wrap gap-3">
      {sectors.map((s) => (
        <li key={s} className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground">{s}</li>
      ))}
    </ul>
  );
}

/** Étapes d'une mission, éditées dans l'admin. */
export function MethodSteps({ steps }: { steps: PublicProfile["about"]["method"] }) {
  return (
    <ol className="space-y-3">
      {steps.map((step, i) => (
        <li key={step.title} className="flex items-start gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-foreground">{i + 1}</span>
          <span className="pt-0.5">
            <strong className="text-primary">{step.title}</strong>
            {step.text && <span className="text-muted-foreground"> : {step.text}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** « Ce que vous obtenez », méthode, statut et confidentialité : édités dans l'admin, chaque bloc vide est masqué. */
export function AboutDetails({ about }: { about: PublicProfile["about"] }) {
  return (
    <>
      {about.outcomes.length > 0 && (
        <Section title="Ce que vous obtenez en travaillant avec MANGA PERFORMANCE">
          <ul className="reveal grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {about.outcomes.map((item) => (
              <li key={item} className="flex items-start gap-3 rounded-xl border border-border p-4 font-medium text-primary">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden /> {item}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Notre méthode d'intervention" tone="muted">
        <ol className="reveal grid gap-4 md:grid-cols-3">
          {[
            ["Comprendre", "Cadrer votre activité, vos chiffres et vos enjeux."],
            ["Mesurer", "Mettre en place des indicateurs fiables et utiles."],
            ["Piloter", "Transmettre les outils et accompagner leur usage."],
          ].map(([title, text]) => (
            <li key={title} className="card-lift rounded-xl border border-border bg-background p-5">
              <h3 className="font-bold text-primary">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
        {about.method.length > 0 && (
          <>
            <p className="mb-3 mt-8 font-semibold text-primary">Le déroulement d&apos;une mission, étape par étape :</p>
            <MethodSteps steps={about.method} />
          </>
        )}
      </Section>

      {about.scopeStatement && (
        <Section title="Statut et périmètre d'intervention">
          <p className="max-w-3xl whitespace-pre-line">{about.scopeStatement}</p>
        </Section>
      )}

      {about.confidentiality && (
        <Section title="Confidentialité">
          <p className="max-w-3xl whitespace-pre-line">{about.confidentiality}</p>
          <MoreLink href="/confidentialite" className="mt-4">Politique de confidentialité</MoreLink>
        </Section>
      )}
    </>
  );
}

function FormulaDetails({ formula: f }: { formula: PublicFormula }) {
  const rows = [
    ["Périmètre", f.scope],
    ["Livrables", f.deliverables],
    ["Conditions d'intervention", f.conditions],
    ["Ce que nous attendons de vous", f.clientDuties],
    ["Délais de livraison", f.deadlines],
    ["Modalités de paiement", f.paymentTerms],
    ["Révisions incluses", f.revisions],
    ["Limites", f.exclusions],
  ] as const;
  const filled = rows.filter(([, value]) => value && value.length > 0);
  if (filled.length === 0) return null;
  return (
    <details className="group mt-4 text-sm">
      <summary className="cursor-pointer list-none font-semibold text-primary [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="mr-1 inline-block transition-transform group-open:rotate-90">›</span>
        Voir le détail
      </summary>
      <dl className="mt-3 space-y-3">
        {filled.map(([label, value]) => (
          <div key={label}>
            <dt className="font-medium text-primary">{label}</dt>
            {(typeof value === "string" ? [value] : (value ?? [])).map((line) => <dd key={line} className="whitespace-pre-line text-muted-foreground">{line}</dd>)}
          </div>
        ))}
      </dl>
    </details>
  );
}

/** Formules d'accompagnement, éditées dans l'admin. Sans prix saisi par le client : « Sur devis ». */
export function Formulas({ formulas, tone = "plain" }: { formulas: PublicFormula[]; tone?: "plain" | "muted" }) {
  if (formulas.length === 0) return null;
  return (
    <Section title="Formules d'accompagnement" intro="Choisissez votre façon de travailler avec le cabinet, selon les besoins de votre entreprise." tone={tone}>
      <div className="reveal grid gap-4 md:grid-cols-3">
        {formulas.map((f) => (
          <article
            key={f.id}
            className={cn(
              "card-lift relative flex flex-col rounded-2xl border bg-background p-6",
              f.featured ? "border-accent shadow-lg shadow-accent/20" : "border-border",
            )}
          >
            {f.featured && (
              <span className="absolute -top-3 left-6 rounded-full bg-accent px-3 py-0.5 text-xs font-bold text-accent-foreground">Le plus complet</span>
            )}
            <h3 className="text-lg font-bold text-primary">{f.name}</h3>
            {f.duration && <p className="mt-1 text-3xl font-extrabold text-primary">{f.duration}</p>}
            <div className="flex-1">
              {f.summary && (
                <p className="mt-3 flex items-start gap-2 text-sm text-muted-foreground">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden /> {f.summary}
                </p>
              )}
              <FormulaDetails formula={f} />
            </div>
            <p className="mt-4 font-semibold text-primary">{f.price ?? "Sur devis"}</p>
            <Link href="/contact" className={buttonVariants({ variant: f.featured ? "accent" : "outline", className: "mt-4" })}>
              Demander un devis <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </article>
        ))}
      </div>
    </Section>
  );
}
