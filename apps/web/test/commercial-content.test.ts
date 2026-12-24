import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { BLOG_DRAFTS, seedBlogDrafts } from "@manga/db/blog-drafts";
import { caseStudyInputSchema } from "@manga/validation";
import { DeliverablePreviewSection } from "@/components/public/deliverable-preview";
import { toPublicPost } from "@/lib/content/blog";
import { answerFor, type ChatSite } from "@/lib/content/chat-kb";
import { FICTITIOUS_LABEL, deliverablePreview } from "@/lib/content/deliverable-previews";
import { defaultPublicPages, defaultServices, fallbackProfile, publishedServices, toPublicProfile, toPublicService } from "@/lib/content/public-profile";
import { services } from "@/lib/content/site";
import { publicNavFor } from "@/lib/nav";
import type { BlogPost } from "@/lib/types";
import { createCrmService } from "@/server/crm/crm-service";
import { createReferencesService } from "@/server/references/references-service";
import { DEFAULT_SETTINGS } from "@/server/repositories/settings";
import { createUser, db, resetDatabase, shutdown } from "./helpers";
import { MemoryStorage } from "./memory-storage";

const AUDIT = "audit-controle-interne";
const audit = services.find((s) => s.slug === AUDIT)!;
const failure = (promise: Promise<unknown>) => promise.then(() => Promise.reject(new Error("expected an error")), (error: { code: string; message: string }) => error);
const profileWith = (change: (pages: ReturnType<typeof defaultPublicPages>) => void) => {
  const publicPages = defaultPublicPages();
  change(publicPages);
  return toPublicProfile({ ...DEFAULT_SETTINGS, publicPages, filesBaseUrl: "https://files.example.com/bucket/" });
};

describe("fifth service, « Audit & Contrôle interne » (3.1)", () => {
  it("exists as a draft: absent from the public site until the cabinet publishes it", () => {
    expect(audit.draft).toBe(true);
    expect(defaultServices.map((s) => s.slug)).not.toContain(AUDIT);
    expect(fallbackProfile().services).not.toHaveProperty(AUDIT);
    expect(profileWith(() => undefined).services).not.toHaveProperty(AUDIT);
    const published = profileWith((p) => void (p.services[AUDIT]!.published = true));
    expect(publishedServices(published)).toHaveLength(5);
    // The four existing services cannot be hidden by mistake.
    expect(publishedServices(profileWith((p) => void (p.services["tresorerie"]!.published = false)))).toHaveLength(4);
  });

  it("proposes a complete, general text, without any figure, and says what the mission is not", () => {
    const page = toPublicService(defaultPublicPages().services[AUDIT]!);
    for (const value of [page.problem, page.steps, page.deliverables, page.delay, page.clientInputs, page.limits, page.faq]) expect(value?.length).toBeGreaterThan(0);
    expect(page.caseStudy).toBeUndefined();
    expect(JSON.stringify([page, audit.short, audit.seoDescription])).not.toMatch(/\d/);
    expect(page.limits.join(" ")).toMatch(/pas un audit légal.*commissaire aux comptes.*aucune certification/);
  });

  it("is offered by the chatbot only once published", () => {
    const site: ChatSite = { voice: "je", formulas: [], address: "", hasBlog: false, hasReferences: false, serviceSlugs: defaultServices.map((s) => s.slug) };
    const links = (question: string, over: Partial<ChatSite> = {}) => (answerFor(question, { ...site, ...over }).links ?? []).map((l) => l.href);
    for (const question of ["vos services", "audit"]) {
      expect(links(question)).not.toContain(`/services/${AUDIT}`);
      expect(links(question, { serviceSlugs: services.map((s) => s.slug) })).toContain(`/services/${AUDIT}`);
    }
    expect(answerFor("avez-vous des références", site).text).toMatch(/aucune référence n'est publiée/);
  });
});

describe("deliverable previews (3.2)", () => {
  const render = (slug: string, image?: string) => renderToStaticMarkup(createElement(DeliverablePreviewSection, { slug, title: "Titre", image }));

  it("shows, for every service, a labelled fictitious example that is not the list of deliverables", () => {
    for (const s of services) {
      const html = render(s.slug);
      expect(html, s.slug).toContain(FICTITIOUS_LABEL);
      expect(html, s.slug).toMatch(/<table|<figure/);
      for (const deliverable of s.deliverables) expect(html, `${s.slug}: ${deliverable}`).not.toContain(`>${deliverable}<`);
    }
    expect(FICTITIOUS_LABEL).toBe("Exemple illustratif — données fictives");
  });

  it("adds up: a wrong total would be worse than no example", () => {
    const value = (text: string) => Number(text.replace(/[^\d,−-]/g, "").replace("−", "-").replace(",", "."));
    const cash = deliverablePreview("tresorerie")!.table!;
    expect(cash.rows).toHaveLength(13);
    let balance = 6500;
    for (const [i, row] of cash.rows.entries()) {
      balance += value(row[2]!) - value(row[3]!);
      expect(value(row[4]!), row[0]).toBe(balance);
      expect(balance).toBeGreaterThan(0);
      expect(row[1]).toBe(balance < 2000 ? "Sous le seuil" : "Normal");
      expect(cash.highlight!.includes(i)).toBe(balance < 2000);
    }
    const costs = deliverablePreview("maitrise-des-couts")!.table!.rows;
    for (const column of [2, 3, 4]) expect(costs.slice(0, -1).reduce((sum, row) => sum + value(row[column]!), 0)).toBe(value(costs.at(-1)![column]!));
    const [revenue, charges, ebitda] = deliverablePreview("business-plan-bancable")!.table!.rows;
    for (const year of [1, 2, 3]) expect(value(revenue![year]!) - value(charges![year]!)).toBe(value(ebitda![year]!));
  });

  it("is replaced by the picture of a real deliverable, only when the cabinet confirmed it is anonymized and authorized", () => {
    const image = (authorized: boolean) => profileWith((p) => void (p.services["tresorerie"]!.preview = { imageKey: "public/references/x.png", authorized })).services["tresorerie"]!.previewImage;
    expect(image(false)).toBeUndefined();
    expect(image(true)).toBe("https://files.example.com/bucket/public/references/x.png");
    const html = render("tresorerie", image(true));
    expect(html).toContain("<img");
    expect(html).not.toContain(FICTITIOUS_LABEL);
  });
});

describe("formulas and menu (3.3, 3.4)", () => {
  it("publishes the new fields once filled in, and nothing before", () => {
    expect(fallbackProfile().formulas[0]).toMatchObject({ conditions: undefined, clientDuties: [], price: undefined });
    const profile = profileWith((p) => Object.assign(p.formulas["diagnostic-express"]!, { conditions: "Sur site", clientDuties: "Fournir les états\nDésigner un interlocuteur" }));
    expect(profile.formulas[0]).toMatchObject({ conditions: "Sur site", clientDuties: ["Fournir les états", "Désigner un interlocuteur"] });
  });

  it("does not announce references in the menu while none is published", () => {
    const label = (hasReferences: boolean) => publicNavFor({ hasBlog: false, hasReferences }).find((i) => i.href === "/references")!.label;
    expect(label(false)).toBe("Secteurs");
    expect(label(true)).toBe("Références");
  });

  it("shows a client case on a service page only with the written permission", () => {
    const shown = (authorized: boolean) => profileWith((p) => void (p.services["tresorerie"]!.caseStudy = { client: "C", summary: "S", authorized })).services["tresorerie"]!.caseStudy;
    expect(shown(false)).toBeUndefined();
    expect(shown(true)).toEqual({ client: "C", summary: "S" });
  });
});

describe("with the database", () => {
  let adminId: string;
  beforeEach(async () => {
    await resetDatabase();
    adminId = (await createUser({ role: "ADMIN" })).id;
  });
  afterAll(shutdown);

  const references = () => createReferencesService({ prisma: db(), storage: new MemoryStorage(), publicBaseUrl: "https://files.example.com" });
  const study = (over: Record<string, unknown> = {}) =>
    caseStudyInputSchema.parse({ sector: "Secteur fictif", size: "PME", context: "Contexte", problem: "Problème", method: "Méthode", deliverable: "Livrable", results: "", resultsSource: "", anonymized: true, writtenAuthorization: true, published: true, ...over });

  it("keeps an incomplete case study as a draft, and publishes it only with permission, content and sourced results (3.4)", async () => {
    const draft = await references().saveCaseStudy(study({ context: "", published: false, writtenAuthorization: false }), adminId);
    expect(await references().listPublicCaseStudies()).toEqual([]);
    for (const [over, message] of [
      [{ writtenAuthorization: false }, /autorisation écrite/],
      [{ method: "" }, /méthode/],
      [{ results: "Un résultat" }, /source/],
      [{ context: "[À compléter]" }, /crochets/],
    ] as const) {
      expect((await failure(references().saveCaseStudy(study(over), adminId, draft.id))).message).toMatch(message);
    }
    await references().saveCaseStudy(study({ results: "Un résultat", resultsSource: "Un document" }), adminId, draft.id);
    const [shown] = await references().listPublicCaseStudies();
    expect(shown).toMatchObject({ sector: "Secteur fictif", resultsSource: "Un document", anonymized: true });
    expect(shown).not.toHaveProperty("writtenAuthorization");
    await references().removeCaseStudy(draft.id, adminId);
    expect(await references().listPublicCaseStudies()).toEqual([]);
    expect((await db().auditLog.findMany({ where: { entity: "CaseStudy" }, orderBy: { id: "asc" } })).map((a) => a.action).sort()).toEqual(["case_study.created", "case_study.deleted", "case_study.published"]);
  });

  it("refuses an unauthorized or unsourced publication in the database itself", async () => {
    const base = { sector: "S", size: "", context: "c", problem: "p", method: "m", deliverable: "d", results: "", resultsSource: "", published: true };
    await expect(db().caseStudy.create({ data: { ...base, writtenAuthorization: false } })).rejects.toThrow();
    await expect(db().caseStudy.create({ data: { ...base, writtenAuthorization: true, results: "R" } })).rejects.toThrow();
  });

  it("checks a deliverable picture when it is attached, and erases the one it replaces (3.2)", async () => {
    const calls: string[] = [];
    const crm = createCrmService({ prisma: db(), flows: {} as never, previews: { verify: async (key) => void calls.push(`verify ${key}`), remove: async (key) => void calls.push(`remove ${key}`) } });
    const save = (imageKey: string, authorized: boolean) => {
      const publicPages = defaultPublicPages();
      publicPages.services["tresorerie"]!.preview = { imageKey, authorized };
      return crm.saveSettings({ ...DEFAULT_SETTINGS, publicPages }, adminId);
    };
    expect((await failure(save("a.png", false))).message).toMatch(/anonymisées et autorisées/);
    expect(calls).toEqual([]);
    await save("a.png", true);
    await save("a.png", true);
    await save("b.png", true);
    expect(calls).toEqual(["verify a.png", "verify b.png", "remove a.png"]);
  });

  it("creates the four articles as drafts, once, never visible as they are (3.5)", async () => {
    expect(await seedBlogDrafts(db())).toBe(4);
    const posts = await db().blogPost.findMany();
    expect(posts.map((p) => p.status)).toEqual(["DRAFT", "DRAFT", "DRAFT", "DRAFT"]);
    for (const post of posts) {
      expect(post.contentHtml.match(/<h2>/g)!.length).toBeGreaterThanOrEqual(5);
      expect(post.metaTitle!.length).toBeLessThanOrEqual(60);
      expect(post.metaDescription!.length).toBeLessThanOrEqual(160);
      // Published by mistake, an outline without its text stays hidden.
      expect(toPublicPost({ ...post, content: post.contentHtml, status: "publie", seo: {} } as unknown as BlogPost)).toBeNull();
    }
    await db().blogPost.updateMany({ where: { slug: BLOG_DRAFTS[0]!.slug }, data: { title: "Titre modifié", deletedAt: new Date() } });
    expect(await seedBlogDrafts(db())).toBe(0);
    expect(await db().blogPost.count()).toBe(4);
  });
});
