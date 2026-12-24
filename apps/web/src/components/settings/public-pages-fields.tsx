"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { ServiceBody } from "@/components/public/service-extras";
import { MissingBadge } from "@/components/shared/missing-badge";
import { useAsync } from "@/lib/hooks/use-async";
import { getPublicFilesUrl } from "@/lib/services";
import { formulas, sectors } from "@/lib/content/profile";
import { isProvided } from "@/lib/content/provided";
import { FAQ_SLOTS, PRIVACY_SECTIONS, defaultPublicPages, toPublicService, type FormulaContent, type PublicPages, type ServicePageContent } from "@/lib/content/public-profile";
import { TBD, services } from "@/lib/content/site";
import { ServicePreviewField } from "./service-preview-field";

const LIST = "une ligne par élément";

interface TextFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  max: number;
  /** Texte long ou liste : plusieurs lignes. */
  multiline?: boolean;
  placeholder?: string;
}

/** Un champ vide porte le badge « Contenu manquant » : il n'est pas affiché sur le site. */
function TextField({ id, label, value, onChange, max, multiline, placeholder = TBD }: TextFieldProps) {
  const props = { id, placeholder, value, maxLength: max, onChange: (e: { target: { value: string } }) => onChange(e.target.value) };
  return (
    <Field label={label} htmlFor={id}>
      {multiline ? <Textarea {...props} className="min-h-20" /> : <Input {...props} />}
      {!isProvided(value) && <MissingBadge className="mt-1" />}
    </Field>
  );
}

/** Bloc repliable : l'écran reste lisible malgré le nombre de champs. */
function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-lg border border-border">
      <summary className="cursor-pointer list-none p-3 text-sm font-semibold text-primary hover:bg-muted/50 [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="mr-2 inline-block transition-transform group-open:rotate-90">›</span>
        {title}
      </summary>
      <div className="space-y-3 border-t border-border p-3">{children}</div>
    </details>
  );
}

/** Le contenu de la page tel que le public le verrait, y compris ce qui n'est pas encore enregistré. */
function PagePreview({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-3 border-t border-border pt-3">
      <Button type="button" variant="outline" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Masquer l'aperçu" : "Voir l'aperçu de la page"}</Button>
      {open && <div className="rounded-lg border border-dashed border-border p-4">{children}</div>}
    </div>
  );
}

type FieldSpec<K extends string> = readonly [key: K, label: string, max: number, multiline?: boolean];

function Fields<K extends string>({ prefix, specs, values, onChange }: { prefix: string; specs: readonly FieldSpec<K>[]; values: Record<K, string>; onChange: (key: K, value: string) => void }) {
  return specs.map(([key, label, max, multiline]) => (
    <TextField key={key} id={`${prefix}-${key}`} label={label} value={values[key]} max={max} multiline={multiline} onChange={(value) => onChange(key, value)} />
  ));
}

const SERVICE_FIELDS = [
  ["problem", "Le problème traité (pour qui, dans quelle situation)", 2000, true],
  ["steps", `Les travaux réalisés (${LIST})`, 2000, true],
  ["deliverables", `Les livrables remis (${LIST})`, 2000, true],
  ["delay", "Délai indicatif", 300],
  ["clientInputs", `Informations attendues du client (${LIST})`, 2000, true],
  ["limits", `Ce qui n'est pas inclus (${LIST})`, 2000, true],
] as const;

const FORMULA_FIELDS = [
  ["name", "Nom de la formule", 80],
  ["duration", "Durée", 60],
  ["summary", "Résumé", 300],
  ["scope", "Périmètre", 1000, true],
  ["deliverables", `Livrables (${LIST})`, 2000, true],
  ["price", "Prix indicatif ou fourchette (vide : « Sur devis »)", 120],
  ["paymentTerms", "Modalités de paiement", 500, true],
  ["deadlines", "Délais de livraison", 300],
  ["conditions", "Conditions d'intervention", 1000, true],
  ["clientDuties", `Responsabilités du client (${LIST})`, 1000, true],
  ["revisions", "Nombre de révisions incluses", 200],
  ["exclusions", `Limites, ce qui n'est pas inclus (${LIST})`, 1000, true],
] as const;

const ABOUT_FIELDS = [
  ["outcomes", `Ce que vous obtenez (${LIST})`, 2000, true],
  ["method", "Méthode d'intervention (une étape par ligne : « Titre » ou « Titre : description »)", 3000, true],
  ["scopeStatement", "Statut et périmètre d'intervention (forme d'exercice, ce qui n'est pas proposé)", 3000, true],
  ["confidentiality", "Engagement de confidentialité sur les données confiées", 3000, true],
] as const;

const LEGAL_FIELDS = [
  ["legalName", "Dénomination (vide : le nom du cabinet)", 200],
  ["legalForm", "Forme juridique", 300],
  ["capital", "Capital (si société)", 100],
  ["legalAddress", "Adresse de l'éditeur (vide : l'adresse du cabinet)", 300],
  ["rccm", "Numéro RCCM", 100],
  ["taxAccount", "Compte contribuable (NCC)", 100],
  ["publicationDirector", "Directeur ou responsable de la publication", 200],
  ["host", "Hébergeur : nom", 300],
  ["hostAddress", "Hébergeur : adresse", 300],
  ["hostContact", "Hébergeur : contact", 300],
  ["intellectualProperty", "Propriété intellectuelle", 5000, true],
] as const;

const PRIVACY_FIELDS = PRIVACY_SECTIONS.map(([key, title]) => [key, title, 3000, true] as const);

export function PublicPagesFields({ value, onChange }: { value: PublicPages; onChange: (next: PublicPages) => void }) {
  const set = (patch: Partial<PublicPages>) => onChange({ ...value, ...patch });
  const blank = defaultPublicPages();
  const files = useAsync(getPublicFilesUrl);
  const filesUrl = files.status === "success" ? files.data : undefined;
  const setService = (slug: string, patch: Partial<ServicePageContent>) =>
    set({ services: { ...value.services, [slug]: { ...(value.services[slug] ?? blank.services[slug]!), ...patch } } });
  const setFormula = (id: string, patch: Partial<FormulaContent>) =>
    set({ formulas: { ...value.formulas, [id]: { ...(value.formulas[id] ?? blank.formulas[id]!), ...patch } } });

  return (
    <>
      {services.map(({ slug, title, draft }) => {
        const content = value.services[slug] ?? blank.services[slug]!;
        const faq = Array.from({ length: Math.max(FAQ_SLOTS, content.faq.length) }, (_, i) => content.faq[i] ?? { question: "", answer: "" });
        const setFaq = (index: number, patch: Partial<(typeof faq)[number]>) => setService(slug, { faq: faq.map((item, i) => (i === index ? { ...item, ...patch } : item)) });
        return (
          <Group key={slug} title={`Page « ${title} »${draft && !content.published ? " (brouillon)" : ""}`}>
            {draft && (
              <label className="flex items-start gap-2 rounded-lg border border-accent/40 bg-accent/10 p-3 text-sm">
                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#1A2B4A]" checked={content.published} onChange={(e) => setService(slug, { published: e.target.checked })} />
                <span>
                  <span className="font-medium">Texte validé : publier ce service sur le site</span>
                  <span className="block text-xs text-muted-foreground">Tant que la case n&apos;est pas cochée, la page n&apos;existe pas pour le public. Relisez le texte proposé, en particulier ce qui n&apos;est pas inclus.</span>
                </span>
              </label>
            )}
            <Fields prefix={slug} specs={SERVICE_FIELDS} values={content} onChange={(key, text) => setService(slug, { [key]: text })} />
            <p className="pt-1 text-sm font-medium">Cas client (affiché quand les deux champs sont remplis et la case cochée)</p>
            <TextField id={`case-client-${slug}`} label="Cas client : client" value={content.caseStudy.client} max={120} onChange={(client) => setService(slug, { caseStudy: { ...content.caseStudy, client } })} />
            <TextField id={`case-summary-${slug}`} label="Cas client : résumé" value={content.caseStudy.summary} max={1000} multiline onChange={(summary) => setService(slug, { caseStudy: { ...content.caseStudy, summary } })} />
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#1A2B4A]" checked={content.caseStudy.authorized} onChange={(e) => setService(slug, { caseStudy: { ...content.caseStudy, authorized: e.target.checked } })} />
              Autorisation écrite du client obtenue pour ce cas
            </label>
            <ServicePreviewField slug={slug} value={content.preview} imageUrl={filesUrl === undefined ? undefined : toPublicService(content, filesUrl).previewImage} onChange={(preview) => setService(slug, { preview })} />
            <p className="pt-1 text-sm font-medium">Questions fréquentes (3 à 4, reprises par les moteurs de recherche)</p>
            {faq.map((item, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-2">
                <TextField id={`faq-q-${slug}-${i}`} label={`Question ${i + 1}`} value={item.question} max={200} onChange={(question) => setFaq(i, { question })} />
                <TextField id={`faq-a-${slug}-${i}`} label={`Réponse ${i + 1}`} value={item.answer} max={1000} multiline onChange={(answer) => setFaq(i, { answer })} />
              </div>
            ))}
            <PagePreview>
              <ServiceBody slug={slug} title={title} service={toPublicService(content, filesUrl)} sectors={sectors} />
            </PagePreview>
          </Group>
        );
      })}

      {formulas.map(({ id, name }) => (
        <Group key={id} title={`Formule « ${value.formulas[id]?.name || name} »`}>
          <Fields prefix={id} specs={FORMULA_FIELDS} values={value.formulas[id] ?? blank.formulas[id]!} onChange={(key, text) => setFormula(id, { [key]: text })} />
          <p className="text-xs text-muted-foreground">Une formule sans nom n&apos;est pas affichée.</p>
        </Group>
      ))}

      <Group title="Page « À propos »">
        <Fields prefix="about" specs={ABOUT_FIELDS} values={value.about} onChange={(key, text) => set({ about: { ...value.about, [key]: text } })} />
      </Group>

      <Group title="Mentions légales">
        <p className="text-xs text-muted-foreground">Le téléphone et l&apos;email affichés sont ceux du profil du cabinet.</p>
        <Fields prefix="legal" specs={LEGAL_FIELDS} values={value} onChange={(key, text) => set({ [key]: text })} />
      </Group>

      <Group title="Politique de confidentialité">
        <p className="text-xs text-muted-foreground">Le texte juridique doit être fourni ou validé par le cabinet. Les rubriques vides, ou encore entre crochets, sont masquées. La durée de conservation des demandes sans suite est ajoutée d&apos;après « Données personnelles », plus bas.</p>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#1A2B4A]" checked={value.privacyValidated} onChange={(e) => set({ privacyValidated: e.target.checked })} />
          Politique validée par le cabinet ou son conseil
        </label>
        <Fields prefix="privacy" specs={PRIVACY_FIELDS} values={value.privacy} onChange={(key, text) => set({ privacy: { ...value.privacy, [key]: text } })} />
        <TextField id="st-privacy" label="Texte complémentaire" value={value.privacyText} max={5000} multiline onChange={(privacyText) => set({ privacyText })} />
      </Group>
    </>
  );
}
