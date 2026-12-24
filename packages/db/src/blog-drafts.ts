import type { PrismaClient } from "./generated/client";

interface Outline {
  slug: string;
  title: string;
  category: "controle_de_gestion" | "data" | "audit";
  metaTitle: string;
  metaDescription: string;
  sections: string[];
}

/** First four articles asked for by the client: title, category, outline and SEO fields. The text is written by the consultant. */
export const BLOG_DRAFTS: Outline[] = [
  {
    slug: "tableau-de-bord-de-gestion-pme",
    title: "Comment construire un tableau de bord de gestion pour une PME ?",
    category: "controle_de_gestion",
    metaTitle: "Construire un tableau de bord de gestion de PME",
    metaDescription: "Les étapes pour construire un tableau de bord de gestion utile dans une PME : objectifs, choix des indicateurs, sources de données, mise en forme et suivi.",
    sections: ["À quoi sert un tableau de bord de gestion ?", "Partir des décisions à prendre", "Choisir un petit nombre d'indicateurs", "Rassembler et fiabiliser les données", "Mettre en forme et lire le tableau", "Faire vivre le tableau de bord chaque mois"],
  },
  {
    slug: "identifier-charges-qui-reduisent-la-marge",
    title: "Comment identifier les charges qui réduisent la marge ?",
    category: "controle_de_gestion",
    metaTitle: "Identifier les charges qui réduisent la marge",
    metaDescription: "Une méthode pour repérer les charges qui réduisent la marge d'une entreprise : classer les coûts, suivre les écarts avec le budget et choisir les priorités.",
    sections: ["Marge : de quoi parle-t-on ?", "Classer les charges : fixes, variables, directes, indirectes", "Comparer le budget et le réalisé", "Repérer les postes qui dérivent", "Distinguer un écart de prix d'un écart de volume", "Décider des actions prioritaires"],
  },
  {
    slug: "anticiper-tensions-de-tresorerie-90-jours",
    title: "Comment anticiper les tensions de trésorerie sur 90 jours ?",
    category: "controle_de_gestion",
    metaTitle: "Anticiper les tensions de trésorerie sur 90 jours",
    metaDescription: "Comment prévoir sa trésorerie sur 90 jours : recenser les encaissements et les décaissements, bâtir un plan par semaine, tester des scénarios et réagir tôt.",
    sections: ["Pourquoi une entreprise rentable peut manquer de trésorerie", "Recenser les encaissements attendus", "Recenser les décaissements certains et probables", "Construire un plan semaine par semaine", "Tester un scénario défavorable", "Les leviers à activer avant la tension"],
  },
  {
    slug: "controles-internes-pme",
    title: "Quels contrôles internes mettre en place dans une PME ?",
    category: "audit",
    metaTitle: "Quels contrôles internes mettre en place en PME",
    metaDescription: "Les contrôles internes à mettre en place en priorité dans une PME : séparation des tâches, achats, caisse, stocks et paie, avec des moyens proportionnés.",
    sections: ["Ce qu'est, et ce que n'est pas, le contrôle interne", "Commencer par les processus les plus exposés", "Séparer les tâches quand l'équipe est réduite", "Contrôler les achats et les paiements", "Contrôler la caisse et les stocks", "Vérifier que les contrôles sont réellement appliqués"],
  },
];

const TO_WRITE = "[À compléter : texte à rédiger par le consultant]";

/** One H2 per section, each followed by a bracketed reminder: the public site never shows an article that still holds one. */
const outlineDoc = (sections: string[]) => ({
  type: "doc",
  content: sections.flatMap((title) => [
    { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: title }] },
    { type: "paragraph", content: [{ type: "text", text: TO_WRITE }] },
  ]),
});
const escapeHtml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const outlineHtml = (sections: string[]) => sections.map((title) => `<h2>${escapeHtml(title)}</h2><p>${TO_WRITE}</p>`).join("");

/**
 * Creates the four articles as drafts. Safe to run repeatedly: an address already used (article edited, published,
 * even deleted) is never touched. Returns how many were created.
 */
export async function seedBlogDrafts(prisma: PrismaClient): Promise<number> {
  const { count } = await prisma.blogPost.createMany({
    data: BLOG_DRAFTS.map(({ sections, ...post }) => ({ ...post, excerpt: "", contentJson: outlineDoc(sections), contentHtml: outlineHtml(sections), status: "DRAFT" })),
    skipDuplicates: true,
  });
  return count;
}
