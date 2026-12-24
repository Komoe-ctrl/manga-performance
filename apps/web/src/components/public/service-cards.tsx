import Link from "next/link";
import { MoreLabel } from "@/components/shared/more-link";
import { defaultServices, publishedServices } from "@/lib/content/public-profile";
import type { ServiceContent } from "@/lib/content/site";
import { cn } from "@/lib/utils/cn";
import { FromProfile } from "./from-profile";

type Render = (services: ServiceContent[]) => React.ReactNode;

/** Services publiés. Avant la lecture des Paramètres : ceux du site, sans les brouillons. */
export const PublishedServices = ({ children }: { children: Render }) => (
  <FromProfile fallback={children(defaultServices)}>{(profile) => children(publishedServices(profile))}</FromProfile>
);

export const HomeServiceCards = () => (
  <PublishedServices>
    {(services) => (
      <div className={cn("reveal grid gap-4 sm:grid-cols-2", services.length > 4 ? "lg:grid-cols-3 xl:grid-cols-5" : "lg:grid-cols-4")}>
        {services.map((s, i) => (
          <Link key={s.slug} href={`/services/${s.slug}`} className="card-lift group flex flex-col rounded-xl border border-border bg-background p-5">
            <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-foreground">{i + 1}</span>
            <h3 className="font-bold text-primary">{s.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{s.short}</p>
            <span className="mt-auto inline-block pt-4"><MoreLabel>En savoir plus</MoreLabel></span>
          </Link>
        ))}
      </div>
    )}
  </PublishedServices>
);
