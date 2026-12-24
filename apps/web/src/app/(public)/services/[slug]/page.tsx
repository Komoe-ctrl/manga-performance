import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { DiagnosticCta } from "@/components/public/cta";
import { readPublicProfile } from "@/components/public/from-profile";
import { PageIntro, Section } from "@/components/public/section";
import { WhatsAppButton } from "@/components/public/whatsapp";
import { ServiceBody } from "@/components/public/service-extras";
import { Breadcrumb, ServiceData } from "@/components/public/structured-data";
import { publishedServices } from "@/lib/content/public-profile";
import { sectors } from "@/lib/content/profile";
import { services } from "@/lib/content/site";
import { pageMetadata } from "@/lib/seo/pages";

// The text of the service is the page itself: it is sent in one piece. Streamed after an empty shell, it was sometimes
// painted late and pushed the rest of the page down (Lighthouse: 4 s instead of 1 s, on some visits).
export const instant = false;

export function generateStaticParams() {
  return services.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = services.find((x) => x.slug === slug);
  // A draft has no page: nothing about it reaches the search engines.
  if (!s || !(s.slug in (await readPublicProfile()).services)) return { title: "Page introuvable", robots: { index: false } };
  // One title and one description per page (never the same text twice across the services).
  return pageMetadata(`/services/${s.slug}`);
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = services.find((x) => x.slug === slug);
  const profile = await readPublicProfile();
  const content = s && profile.services[s.slug];
  if (!content) notFound();
  const others = publishedServices(profile).filter((x) => x.slug !== s.slug);

  return (
    <>
      <Breadcrumb path={`/services/${s.slug}`} />
      <ServiceData slug={s.slug} />
      <PageIntro title={s.title} description={s.short} />
      <Section>
        <Link href="/services" className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Tous les services
        </Link>
        <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
          <ServiceBody slug={s.slug} title={s.title} service={content} sectors={sectors} />

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-xl border border-border bg-muted/40 p-6">
              <p className="font-bold text-primary">Parlons de votre besoin</p>
              <p className="mt-1 text-sm text-muted-foreground">Un échange de 30 minutes, sans engagement, pour cadrer la mission et son coût.</p>
              <DiagnosticCta secondary="outline" stacked className="mt-4" />
              <WhatsAppButton message={`Bonjour, je souhaite en savoir plus sur « ${s.title} ».`} className="mt-3 w-full" />
            </div>
            <div className="mt-6">
              <p className="mb-2 text-sm font-semibold text-primary">Autres services</p>
              <ul className="space-y-1.5">
                {others.map((o) => (
                  <li key={o.slug}>
                    <Link href={`/services/${o.slug}`} className="group flex items-center justify-between max-md:min-h-11 rounded-lg border border-border px-3 py-2 text-sm transition-colors hover:border-primary hover:bg-muted/50">
                      {o.title}
                      <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </Section>
    </>
  );
}
