"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ServicePageContent } from "@/lib/content/public-profile";
import { FICTITIOUS_LABEL } from "@/lib/content/deliverable-previews";
import { uploadReferenceLogo } from "@/lib/services";

/** Image d'un vrai livrable. Rien ne peut être envoyé avant d'avoir confirmé que les données sont anonymisées et autorisées. */
export function ServicePreviewField({ slug, value, imageUrl, onChange }: { slug: string; value: ServicePageContent["preview"]; imageUrl?: string; onChange: (next: ServicePageContent["preview"]) => void }) {
  const [busy, setBusy] = useState(false);
  const id = `preview-${slug}`;

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const { key } = await uploadReferenceLogo(file);
      onChange({ imageKey: key, authorized: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Envoi impossible.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <fieldset className="space-y-3 rounded-lg border border-border p-3">
      <legend className="px-1 text-sm font-medium">Exemple de livrable</legend>
      <p className="text-xs text-muted-foreground">Sans image, la page montre un exemple fictif avec la mention « {FICTITIOUS_LABEL} ».</p>
      <label htmlFor={`${id}-ok`} className="flex items-start gap-2 text-sm font-medium">
        <input id={`${id}-ok`} type="checkbox" className="mt-0.5 h-4 w-4 accent-[#1A2B4A]" checked={value.authorized} onChange={(e) => onChange(e.target.checked ? { ...value, authorized: true } : { imageKey: "", authorized: false })} />
        Données anonymisées et autorisées
      </label>
      {value.imageKey ? (
        <div className="space-y-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {imageUrl && <img src={imageUrl} alt="Aperçu du livrable" className="max-h-64 w-auto rounded-md border border-border" />}
          <Button type="button" variant="ghost" onClick={() => onChange({ ...value, imageKey: "" })}>Retirer l&apos;image</Button>
        </div>
      ) : (
        <div>
          <label htmlFor={`${id}-file`} className="text-sm">Image du livrable (PNG ou JPG)</label>
          <input id={`${id}-file`} type="file" accept="image/png,image/jpeg" disabled={!value.authorized || busy} className="mt-1 block w-full text-sm disabled:opacity-60" onChange={(e) => upload(e.target.files?.[0])} />
          {!value.authorized && <p className="mt-1 text-xs text-muted-foreground">Cochez d&apos;abord la case ci-dessus : l&apos;image est lisible par tous dès son envoi.</p>}
        </div>
      )}
    </fieldset>
  );
}
