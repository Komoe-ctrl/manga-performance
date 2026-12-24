import { FICTITIOUS_LABEL, deliverablePreview, type DeliverablePreview, type PreviewTable } from "@/lib/content/deliverable-previews";
import { cn } from "@/lib/utils/cn";

const Caption = ({ children }: { children: React.ReactNode }) => <p className="text-sm font-medium text-muted-foreground">{children}</p>;

function Table({ table: t }: { table: PreviewTable }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-background" tabIndex={0} role="region" aria-label={t.caption}>
      <table className="w-full text-sm">
        <caption className="px-3 py-2 text-left text-sm font-medium text-muted-foreground">{t.caption}</caption>
        <thead>
          <tr className="border-y border-border bg-muted/60 text-primary">
            {t.head.map((cell, i) => <th key={cell} scope="col" className={cn("whitespace-nowrap px-3 py-2 font-semibold", i < t.textColumns ? "text-left" : "text-right")}>{cell}</th>)}
          </tr>
        </thead>
        <tbody>
          {t.rows.map((row, r) => (
            <tr key={row[0]} className={cn("border-b border-border last:border-0", t.highlight?.includes(r) && "bg-orange-50")}>
              {row.map((cell, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className="px-3 py-2 text-left align-top font-medium text-primary">{cell}</th>
                ) : (
                  <td key={i} className={cn("px-3 py-2 align-top", i < t.textColumns ? "min-w-28 text-left" : "whitespace-nowrap text-right tabular-nums", i === 1 && t.highlight?.includes(r) && "font-semibold text-orange-800")}>{cell}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Bars({ bars }: { bars: NonNullable<DeliverablePreview["bars"]> }) {
  const max = Math.max(...bars.items.map((item) => item.value));
  return (
    <figure className="rounded-lg border border-border bg-background p-4">
      <figcaption><Caption>{bars.caption}</Caption></figcaption>
      <ul className="mt-3 flex items-end gap-2 border-b border-border sm:gap-4">
        {bars.items.map((item) => (
          <li key={item.label} title={`${item.label} : ${item.text} FCFA`} className="flex flex-1 flex-col items-center gap-1 text-xs">
            <span className="tabular-nums text-foreground">{item.text}</span>
            <span aria-hidden className="w-full max-w-10 rounded-t bg-primary" style={{ height: `${Math.round((item.value / max) * 96)}px` }} />
            <span className="sr-only">{item.label}</span>
          </li>
        ))}
      </ul>
      <div aria-hidden className="mt-1 flex gap-2 text-xs text-muted-foreground sm:gap-4">
        {bars.items.map((item) => <span key={item.label} className="flex-1 text-center">{item.label}</span>)}
      </div>
    </figure>
  );
}

/**
 * Aperçu visuel du livrable : l'image d'un vrai livrable anonymisé quand le cabinet en a fourni une, sinon un exemple
 * construit sur des données fictives, toujours signalé comme tel.
 */
export function DeliverablePreviewSection({ slug, title, image }: { slug: string; title: string; image?: string }) {
  const preview = image ? null : deliverablePreview(slug);
  if (!image && !preview) return null;
  return (
    <section aria-label={`Exemple de livrable : ${title}`} className="min-w-0 rounded-xl border border-border bg-muted/40 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold text-primary">Exemple de livrable</h2>
        <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">{image ? "Livrable réel — données anonymisées" : FICTITIOUS_LABEL}</span>
      </div>
      {image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt={`Aperçu d'un livrable anonymisé : ${title}`} loading="lazy" className="mt-4 h-auto w-full rounded-lg border border-border bg-background" />
      )}
      {preview && (
        <div className="mt-3 space-y-4">
          <p className="font-medium text-primary">{preview.title}</p>
          {preview.tiles && (
            <dl className="grid gap-3 sm:grid-cols-2">
              {preview.tiles.map((tile) => (
                <div key={tile.label} className="rounded-lg border border-border bg-background p-3">
                  <dt className="text-sm text-muted-foreground">{tile.label}</dt>
                  <dd className="mt-1 text-xl font-bold text-primary">{tile.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {preview.bars && <Bars bars={preview.bars} />}
          {preview.outline && (
            <div className="rounded-lg border border-border bg-background p-4">
              <Caption>{preview.outline.caption}</Caption>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm marker:font-semibold marker:text-primary">
                {preview.outline.items.map((item) => <li key={item}>{item}</li>)}
              </ol>
            </div>
          )}
          {preview.table && <Table table={preview.table} />}
        </div>
      )}
    </section>
  );
}
