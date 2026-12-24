"use client";

import { useState } from "react";
import Link from "next/link";
import { Copy, MessageCircle, Search, Share2 } from "lucide-react";
import { toast } from "sonner";
import { CATEGORY_LABELS } from "@/lib/constants";
import type { BlogPost } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { DateLabel, EmptyState } from "@/components/shared";

export type PublicPostSummary = Pick<BlogPost, "id" | "slug" | "title" | "excerpt" | "category" | "publishedAt">;

export function PostCard({ post, heading: Heading = "h3" }: { post: PublicPostSummary; heading?: "h2" | "h3" }) {
  return (
    <article className="card-lift flex flex-col rounded-xl border border-border bg-background p-4">
      <p className="text-xs font-medium text-warning">{CATEGORY_LABELS[post.category]}</p>
      <Heading className="mt-1 font-bold text-primary">
        <Link href={`/blog/${post.slug}`} className="hover:underline">
          {post.title}
        </Link>
      </Heading>
      <p className="mt-2 flex-1 text-sm text-muted-foreground">{post.excerpt}</p>
      {post.publishedAt && (
        <p className="mt-3 text-xs text-muted-foreground">
          <DateLabel value={post.publishedAt} />
        </p>
      )}
    </article>
  );
}

export function BlogList({ posts }: { posts: PublicPostSummary[] }) {
  const [category, setCategory] = useState<BlogPost["category"] | "all">("all");
  const [query, setQuery] = useState("");

  const shown = posts
    .filter((p) => category === "all" || p.category === category)
    .filter((p) => !query.trim() || (p.title + " " + p.excerpt).toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="space-y-4">
      <div className="relative max-w-sm">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" aria-hidden />
          <input
            type="search"
            aria-label="Rechercher un article"
            placeholder="Rechercher un article…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/25"
          />
        </div>
        <div role="group" aria-label="Filtrer par catégorie" className="flex flex-wrap gap-2">
          {(["all", ...Object.keys(CATEGORY_LABELS)] as const).map((c) => (
            <button
              key={c}
              aria-pressed={category === c}
              onClick={() => setCategory(c as typeof category)}
              className={cn(
                "rounded-full border px-3 py-1 text-sm",
                category === c ? "border-accent bg-accent text-accent-foreground" : "border-border hover:bg-muted",
              )}
            >
              {c === "all" ? "Tous" : CATEGORY_LABELS[c as BlogPost["category"]]}
            </button>
          ))}
        </div>
      {shown.length === 0 ? (
        <EmptyState message={query ? "Aucun article ne correspond à votre recherche." : "Aucun article dans cette catégorie."} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((p) => (
            <PostCard key={p.id} post={p} heading="h2" />
          ))}
        </div>
      )}
    </div>
  );
}

export function ShareButtons({ title, url }: { title: string; url: string }) {
  const share = (href: string) => window.open(href, "_blank", "noopener,noreferrer");
  return (
      <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-border pt-4">
        <span className="text-sm">Partager :</span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => share(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`)}
        >
          <Share2 className="h-4 w-4" aria-hidden /> LinkedIn
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => share(`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`)}
        >
          <MessageCircle className="h-4 w-4" aria-hidden /> WhatsApp
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            await navigator.clipboard.writeText(url);
            toast.success("Lien copié");
          }}
        >
          <Copy className="h-4 w-4" aria-hidden /> Copier le lien
        </Button>
      </div>
  );
}
