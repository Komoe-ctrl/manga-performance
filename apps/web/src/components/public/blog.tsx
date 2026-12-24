import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getBlogPost } from "@/lib/services";
import { CATEGORY_LABELS } from "@/lib/constants";
import { articleJsonLd } from "@/lib/seo/json-ld";
import { absoluteUrl } from "@/lib/seo/site";
import type { BlogPost } from "@/lib/types";
import { DateLabel, EmptyState } from "@/components/shared";
import { BlogList, PostCard, ShareButtons, type PublicPostSummary } from "./blog-list";
import { readPublicProfile, readPublishedPosts } from "./from-profile";
import { Section } from "./section";
import { Breadcrumb, JsonLdScript } from "./structured-data";

/** Ce qu'une liste affiche : le contenu complet des articles n'est pas envoyé au navigateur. */
const summary = ({ id, slug, title, excerpt, category, publishedAt }: BlogPost): PublicPostSummary => ({ id, slug, title, excerpt, category, publishedAt });

async function Latest() {
  const posts = await readPublishedPosts();
  if (!posts?.length) return null;
  return (
    <Section title="Derniers articles" tone="muted">
      <div className="reveal grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {posts.slice(0, 3).map((p) => <PostCard key={p.id} post={summary(p)} />)}
      </div>
    </Section>
  );
}

/** Accueil : les derniers articles. Toute la section disparaît tant qu'aucun article n'est publié. */
export const LatestPosts = () => <Suspense fallback={null}><Latest /></Suspense>;

async function Index() {
  const posts = await readPublishedPosts();
  if (!posts) return <EmptyState message="Impossible de charger les articles pour le moment." />;
  if (posts.length === 0) {
    return (
      <div className="max-w-xl">
        <h2 className="text-xl font-bold text-primary">Articles à venir</h2>
        <p className="mt-2 text-muted-foreground">Les premiers articles seront publiés ici prochainement.</p>
      </div>
    );
  }
  return <BlogList posts={posts.map(summary)} />;
}

export const BlogIndex = () => <Suspense fallback={<div className="min-h-60" aria-busy="true" />}><Index /></Suspense>;

async function RelatedPosts({ current }: { current: BlogPost }) {
  const others = ((await readPublishedPosts()) ?? []).filter((p) => p.id !== current.id);
  const related = [...others.filter((p) => p.category === current.category), ...others.filter((p) => p.category !== current.category)].slice(0, 2);
  if (related.length === 0) return null;
  return (
    <section aria-labelledby="related-title" className="mt-12">
      <h2 id="related-title" className="mb-3 text-lg font-bold text-primary">À lire aussi</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {related.map((p) => <PostCard key={p.id} post={summary(p)} />)}
      </div>
    </section>
  );
}

async function Article({ slug }: { slug: string }) {
  // Lu en premier : il marque la page comme rendue à la demande (`connection`).
  const { identity } = await readPublicProfile();
  const p = await getBlogPost(slug).catch(() => undefined);
  if (p === undefined) return <EmptyState message="Impossible de charger l'article pour le moment." />;
  if (p === null) return <EmptyState message="Article introuvable." />;

  const words = p.content.replace(/<[^>]*>/g, " ").split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 200));
  return (
    <article>
      <Breadcrumb path={`/blog/${p.slug}`} leaf={p.title} />
      <JsonLdScript data={articleJsonLd(p, identity)} />
      <Link href="/blog" className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Tous les articles
      </Link>
      <p className="text-sm font-medium text-warning">{CATEGORY_LABELS[p.category]}</p>
      <h1 className="mt-1 text-3xl font-bold text-primary">{p.title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {p.publishedAt && (<>Publié le <DateLabel value={p.publishedAt} /> · </>)}
        {minutes} min de lecture
      </p>
      {p.coverImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={p.coverImage} alt="" className="mt-6 aspect-[1200/630] w-full rounded-xl object-cover" />
      )}
      {/* HTML généré et assaini par le serveur à l'enregistrement. */}
      <div className="rich-text mt-6" dangerouslySetInnerHTML={{ __html: p.content }} />
      <ShareButtons title={p.title} url={absoluteUrl(`/blog/${p.slug}`)} />
      <div className="mt-10 rounded-xl bg-primary p-6 text-primary-foreground">
        <p className="font-semibold">Un point à éclaircir sur votre propre situation ?</p>
        <p className="mt-1 text-sm text-slate-200">Échangeons 30 minutes, sans engagement.</p>
        <Link href="/contact#rendez-vous" data-analytics="appointment" className="mt-4 inline-flex h-10 items-center rounded-full bg-accent px-5 text-sm font-medium text-accent-foreground transition-all hover:-translate-y-0.5">
          Prendre rendez-vous
        </Link>
      </div>
      <RelatedPosts current={p} />
    </article>
  );
}

export const ArticleView = ({ slug }: { slug: string }) => (
  <Suspense fallback={<div className="min-h-96" aria-busy="true" />}>
    <Article slug={slug} />
  </Suspense>
);
