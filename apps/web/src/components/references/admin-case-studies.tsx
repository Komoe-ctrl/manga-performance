"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ErrorState, LoadingState, StatusBadge } from "@/components/shared";
import { DataTable, type Column } from "@/components/shared/data-table";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { useAsync } from "@/lib/hooks/use-async";
import { deleteCaseStudy, listCaseStudies, saveCaseStudy, type CaseStudyDraft } from "@/lib/services";
import type { CaseStudyView } from "@/lib/types/references";
import { Authorization, Check, message } from "./admin-references";

const empty: CaseStudyDraft = { sector: "", size: "", context: "", problem: "", method: "", deliverable: "", results: "", resultsSource: "", anonymized: false, writtenAuthorization: false, published: false, displayOrder: 0 };

const TEXTS = [
  ["context", "Contexte", 3000],
  ["problem", "Problème", 3000],
  ["method", "Méthode", 3000],
  ["deliverable", "Livrable", 2000],
  ["results", "Résultats (facultatif)", 3000],
  ["resultsSource", "Source ou justification du résultat (obligatoire si un résultat est indiqué)", 1000],
] as const;

function CaseStudyForm({ initial, onDone }: { initial: CaseStudyView | null; onDone: (changed: boolean) => void }) {
  const [draft, setDraft] = useState<CaseStudyDraft>(() => {
    if (!initial) return empty;
    const { id: _id, ...rest } = initial;
    return rest;
  });
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<CaseStudyDraft>) => setDraft((d) => ({ ...d, ...patch }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveCaseStudy(initial?.id ?? null, draft);
      toast.success(initial ? "Étude de cas enregistrée." : "Étude de cas créée.");
      onDone(true);
    } catch (error) {
      toast.error(message(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border border-border bg-background p-4" aria-label={initial ? "Modifier l'étude de cas" : "Nouvelle étude de cas"}>
      <h3 className="font-semibold text-primary">{initial ? "Modifier l'étude de cas" : "Nouvelle étude de cas"}</h3>
      <div className="grid gap-3 md:grid-cols-3">
        <Field label="Secteur" htmlFor="cs-sector"><Input id="cs-sector" required maxLength={80} value={draft.sector} onChange={(e) => set({ sector: e.target.value })} /></Field>
        <Field label="Taille de l'entreprise" htmlFor="cs-size"><Input id="cs-size" maxLength={120} value={draft.size} onChange={(e) => set({ size: e.target.value })} /></Field>
        <Field label="Ordre d'affichage" htmlFor="cs-order"><Input id="cs-order" type="number" min={0} max={9999} value={draft.displayOrder} onChange={(e) => set({ displayOrder: Number(e.target.value) })} /></Field>
      </div>
      {TEXTS.map(([key, label, max]) => (
        <Field key={key} label={label} htmlFor={`cs-${key}`}><Textarea id={`cs-${key}`} rows={3} maxLength={max} value={draft[key]} onChange={(e) => set({ [key]: e.target.value })} /></Field>
      ))}
      <fieldset className="space-y-3 rounded-lg border border-border p-3">
        <legend className="px-1 text-sm font-semibold text-primary">Publication</legend>
        <Check id="cs-anonymized" checked={draft.anonymized} onChange={(anonymized) => set({ anonymized })} label="Anonymisé" hint="Aucun nom, lieu ou montant ne permet de reconnaître le client. La mention « Client anonymisé » s'affiche." />
        <Check
          id="cs-authorization"
          checked={draft.writtenAuthorization}
          onChange={(writtenAuthorization) => set({ writtenAuthorization, ...(writtenAuthorization ? {} : { published: false }) })}
          label="Autorisation écrite obtenue"
          hint="Obligatoire pour publier, même anonymisé. Retirer l'autorisation dépublie l'étude."
        />
        <Check id="cs-published" checked={draft.published} disabled={!draft.writtenAuthorization} onChange={(published) => set({ published })} label="Publiée sur le site" hint={draft.writtenAuthorization ? undefined : "Cochez d'abord l'autorisation écrite."} />
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="accent" loading={busy}>Enregistrer</Button>
        <Button type="button" variant="ghost" onClick={() => onDone(false)}>Annuler</Button>
      </div>
    </form>
  );
}

export function CaseStudiesAdmin() {
  const [version, setVersion] = useState(0);
  const [editing, setEditing] = useState<{ item: CaseStudyView | null } | null>(null);
  const studies = useAsync(listCaseStudies, [version]);
  if (studies.status === "loading") return <LoadingState />;
  if (studies.status === "error") return <ErrorState message="Études de cas indisponibles." onRetry={() => setVersion((v) => v + 1)} />;

  const remove = async (study: CaseStudyView) => {
    if (!window.confirm(`Supprimer l'étude de cas « ${study.sector} » ? Elle disparaît aussi du site.`)) return;
    try {
      await deleteCaseStudy(study.id);
      toast.success("Supprimée.");
      setVersion((v) => v + 1);
    } catch (error) {
      toast.error(message(error));
    }
  };
  const columns: Column<CaseStudyView>[] = [
    { id: "sector", header: "Secteur", sortValue: (c) => c.sector, cell: (c) => <button type="button" className="text-left font-medium hover:underline" onClick={() => setEditing({ item: c })}>{c.sector}</button> },
    { id: "size", header: "Taille", sortValue: (c) => c.size, cell: (c) => c.size || "—" },
    { id: "anonymized", header: "Anonymisé", sortValue: (c) => String(c.anonymized), cell: (c) => (c.anonymized ? "Oui" : "Non") },
    { id: "auth", header: "Autorisation écrite", sortValue: (c) => String(c.writtenAuthorization), cell: (c) => <Authorization ok={c.writtenAuthorization} /> },
    { id: "status", header: "Statut", sortValue: (c) => String(c.published), cell: (c) => <StatusBadge status={c.published ? "publie" : "brouillon"} /> },
    { id: "actions", header: "", sortValue: () => "", cell: (c) => <Button type="button" variant="ghost" size="icon" aria-label={`Supprimer l'étude de cas ${c.sector}`} onClick={() => remove(c)}><Trash2 className="h-4 w-4" aria-hidden /></Button> },
  ];

  return (
    <section aria-label="Études de cas" className="mt-10 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-primary">Études de cas ({studies.data.length})</h2>
        <Button type="button" variant="accent" onClick={() => setEditing({ item: null })}>Nouvelle étude de cas</Button>
      </div>
      {editing && (
        <CaseStudyForm
          key={editing.item?.id ?? "new"}
          initial={editing.item}
          onDone={(changed) => {
            setEditing(null);
            if (changed) setVersion((v) => v + 1);
          }}
        />
      )}
      <DataTable data={studies.data} columns={columns} getRowId={(c) => c.id} caption="Études de cas" emptyMessage="Aucune étude de cas." />
    </section>
  );
}
