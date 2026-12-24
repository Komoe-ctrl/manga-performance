import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro, Section } from "@/components/public/section";
import { FromProfile } from "@/components/public/from-profile";
import { MoreLabel } from "@/components/shared/more-link";
import { Formulas } from "@/components/public/profile-sections";
import { PublishedServices } from "@/components/public/service-cards";
import { Breadcrumb } from "@/components/public/structured-data";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/services");

export default function Page() {
  return (
    <>
      <Breadcrumb path="/services" />
      <PageIntro title="Nos services" description="Des missions pour reprendre la main sur vos chiffres." />
      <Section>
        <PublishedServices>
          {(services) => (
            <div className="grid gap-4 md:grid-cols-2">
              {services.map((s) => (
                <Link key={s.slug} href={`/services/${s.slug}`} className="card-lift group flex flex-col rounded-xl border border-border p-6">
                  <h2 className="text-xl font-bold text-primary">{s.title}</h2>
                  <p className="mt-2 text-muted-foreground">{s.short}</p>
                  <span className="mt-auto inline-block pt-4"><MoreLabel>Voir le détail</MoreLabel></span>
                </Link>
              ))}
            </div>
          )}
        </PublishedServices>
      </Section>
      <FromProfile>{(profile) => <Formulas formulas={profile.formulas} tone="muted" />}</FromProfile>
    </>
  );
}
