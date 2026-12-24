"use client";

import { useState } from "react";
import { toast } from "sonner";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { ACTIVITY_CATEGORIES, type ActivityCategory, type ActivityEntry, type ActivityFilters } from "@/lib/activity";
import { useAsync } from "@/lib/hooks/use-async";
import { listActivity } from "@/lib/services";

const when = new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "medium", timeZone: "Africa/Abidjan" });

export function ActivityLog() {
  const [draft, setDraft] = useState<ActivityFilters>({});
  const [filters, setFilters] = useState<ActivityFilters>({});
  const [more, setMore] = useState<{ items: ActivityEntry[]; nextCursor: string | null } | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const first = useAsync(() => listActivity(filters), [filters]);

  const items = first.status === "success" ? [...first.data.items, ...(more?.items ?? [])] : [];
  const nextCursor = more ? more.nextCursor : first.status === "success" ? first.data.nextCursor : null;
  const set = (patch: Partial<ActivityFilters>) => setDraft((d) => ({ ...d, ...patch }));

  return (
    <div className="space-y-4">
      <form
        className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.4fr_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          setMore(null);
          setFilters({ ...draft, actor: draft.actor?.trim() || undefined });
        }}
      >
        <Field label="Rubrique" htmlFor="log-category">
          <Select id="log-category" value={draft.category ?? ""} onChange={(e) => set({ category: (e.target.value || undefined) as ActivityCategory | undefined })}>
            <option value="">Toutes</option>
            {Object.entries(ACTIVITY_CATEGORIES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </Select>
        </Field>
        <Field label="Du" htmlFor="log-from">
          <Input id="log-from" type="date" value={draft.from ?? ""} onChange={(e) => set({ from: e.target.value || undefined })} />
        </Field>
        <Field label="Au" htmlFor="log-to">
          <Input id="log-to" type="date" value={draft.to ?? ""} onChange={(e) => set({ to: e.target.value || undefined })} />
        </Field>
        <Field label="Personne" htmlFor="log-actor">
          <Input id="log-actor" type="search" placeholder="Nom ou email" value={draft.actor ?? ""} onChange={(e) => set({ actor: e.target.value })} />
        </Field>
        <Button type="submit">Filtrer</Button>
      </form>

      {first.status === "loading" && <LoadingState />}
      {first.status === "error" && <ErrorState message="Journal indisponible." onRetry={first.reload} />}
      {first.status === "success" && items.length === 0 && <EmptyState message="Aucune action pour ces filtres." />}
      {items.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <caption className="sr-only">Journal d&apos;activité</caption>
            <thead className="bg-muted text-left">
              <tr>{["Date", "Action", "Personne", "Détail", "Adresse IP"].map((h) => <th key={h} scope="col" className="whitespace-nowrap px-3 py-2 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((entry) => (
                <tr key={entry.id}>
                  <td className="whitespace-nowrap px-3 py-2">{when.format(new Date(entry.at))}</td>
                  <td className="px-3 py-2 font-medium">{entry.label}</td>
                  <td className="px-3 py-2">{entry.actor}</td>
                  <td className="px-3 py-2 text-muted-foreground">{entry.details || "—"}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-muted-foreground">{entry.ip ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {nextCursor && (
        <Button
          variant="outline"
          loading={loadingMore}
          onClick={async () => {
            setLoadingMore(true);
            try {
              const page = await listActivity({ ...filters, cursor: nextCursor });
              setMore((m) => ({ items: [...(m?.items ?? []), ...page.items], nextCursor: page.nextCursor }));
            } catch {
              toast.error("Suite du journal indisponible, réessayez.");
            } finally {
              setLoadingMore(false);
            }
          }}
        >
          Afficher la suite
        </Button>
      )}
    </div>
  );
}
