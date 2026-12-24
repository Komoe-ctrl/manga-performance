import { Check, Quote } from "lucide-react";
import type { PublicService } from "@/lib/content/public-profile";
import { DeliverablePreviewSection } from "./deliverable-preview";

/*
 * Contenu d'une page de service, édité dans l'admin (Paramètres → Pages publiques). Un bloc sans contenu n'existe pas
 * pour le public : pas de titre vide, pas de texte provisoire.
 */

const Title = ({ children }: { children: React.ReactNode }) => <h2 className="text-xl font-bold text-primary">{children}</h2>;

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <Title>{title}</Title>
      <div className="mt-3 max-w-2xl">{children}</div>
    </section>
  );
}

const Bullets = ({ items }: { items: string[] }) => (
  <ul className="list-disc space-y-1.5 pl-5 marker:text-accent">
    {items.map((item) => <li key={item}>{item}</li>)}
  </ul>
);

export function ServiceBody({ slug, title, service: s, sectors }: { slug: string; title: string; service: PublicService; sectors: string[] }) {
  return (
    <div className="min-w-0 space-y-10">
      {s.problem && <Block title="Le problème traité"><p className="whitespace-pre-line">{s.problem}</p></Block>}

      {s.steps.length > 0 && (
        <Block title="Les travaux réalisés">
          <ol className="space-y-3">
            {s.steps.map((step, i) => (
              <li key={step} className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-foreground">{i + 1}</span>
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
        </Block>
      )}

      {s.deliverables.length > 0 && (
        <Block title="Les livrables remis">
          <ul className="space-y-2">
            {s.deliverables.map((d) => (
              <li key={d} className="flex items-start gap-2">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden />
                {d}
              </li>
            ))}
          </ul>
        </Block>
      )}

      <DeliverablePreviewSection slug={slug} title={title} image={s.previewImage} />

      {s.delay && <Block title="Délai indicatif"><p>{s.delay}</p></Block>}
      {s.clientInputs.length > 0 && <Block title="Les informations attendues de votre part"><Bullets items={s.clientInputs} /></Block>}
      {s.limits.length > 0 && <Block title="Ce qui n'est pas inclus"><Bullets items={s.limits} /></Block>}

      <section>
        <Title>Secteurs couverts</Title>
        <ul className="mt-3 flex flex-wrap gap-2">
          {sectors.map((sector) => <li key={sector} className="rounded-full border border-border bg-muted/40 px-3 py-1 text-sm">{sector}</li>)}
        </ul>
      </section>

      {s.caseStudy && (
        <section>
          <Title>Cas client</Title>
          <figure className="mt-3 rounded-xl border border-border bg-muted/40 p-5">
            <Quote className="mb-2 h-5 w-5 text-warning" aria-hidden />
            <p>{s.caseStudy.summary}</p>
            <figcaption className="mt-3 text-sm font-semibold text-primary">{s.caseStudy.client}</figcaption>
          </figure>
        </section>
      )}

      {/* Ses données structurées sont dans `structured-data.tsx`. */}
      {s.faq.length > 0 && (
        <section>
          <Title>Questions fréquentes</Title>
          <div className="mt-3 divide-y divide-border rounded-xl border border-border">
            {s.faq.map((item) => (
              <details key={item.question} className="group p-4">
                <summary className="cursor-pointer list-none font-semibold text-primary [&::-webkit-details-marker]:hidden">
                  <span aria-hidden className="mr-1 inline-block transition-transform group-open:rotate-90">›</span>
                  {item.question}
                </summary>
                <p className="mt-2 text-muted-foreground">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
