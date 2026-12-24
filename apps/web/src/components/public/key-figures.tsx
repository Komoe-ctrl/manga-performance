import type { PublicProfile } from "@/lib/content/public-profile";
import { EXPERTISE_FIGURE, KEY_FIGURE_LABELS } from "@/lib/content/site";
import { Section } from "./section";
import { CountUp } from "./motion-client";

/**
 * Chiffres clés de l'accueil, édités dans l'admin (Paramètres → Profil du cabinet). Un chiffre laissé vide est masqué.
 */
export function KeyFigures({ figures: k }: { figures: PublicProfile["keyFigures"] }) {
  const figures = [
    k.experience ? { value: k.experience, label: KEY_FIGURE_LABELS.experience } : null,
    k.missions ? { value: k.missions, label: KEY_FIGURE_LABELS.missions } : null,
    k.sectors ? { value: k.sectors, label: KEY_FIGURE_LABELS.sectors } : null,
    EXPERTISE_FIGURE,
  ].filter((f): f is { value: string; label: string } => f !== null);

  return (
    <Section tone="muted">
      <dl className="reveal flex flex-wrap justify-center gap-x-16 gap-y-6 text-center">
        {figures.map((f) => (
          <div key={f.label}>
            <dd className="text-4xl font-extrabold text-primary md:text-5xl"><CountUp value={f.value} /></dd>
            <dt className="mt-1 text-sm text-muted-foreground">{f.label}</dt>
          </div>
        ))}
      </dl>
    </Section>
  );
}
