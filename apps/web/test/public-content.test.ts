import { AUTH_POLICY } from "@manga/core";
import { contentAlerts } from "@/lib/content/admin-alerts";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { toPublicPost } from "@/lib/content/blog";
import { excerptFromContent, hasPlaceholder, isProvided, textOfHtml } from "@/lib/content/provided";
import { DEFAULT_KEY_FIGURES, FAQ_SLOTS, defaultIdentitySettings, defaultPublicPages, fallbackProfile, faqJsonLd, linesOf, toPublicProfile, withDefaults } from "@/lib/content/public-profile";
import { services } from "@/lib/content/site";
import { answerFor, type ChatSite } from "@/lib/content/chat-kb";
import { voiceText } from "@/lib/content/voice";
import { whatsAppUrl } from "@/lib/content/whatsapp";
import { publicNavFor } from "@/lib/nav";
import { blogPosts } from "@/lib/mock/business";
import type { BlogPost } from "@/lib/types";
import { COUNT_UP_MS, countUpAt, parseCountUp } from "@/lib/utils/count-up";

const SRC = resolve(import.meta.dirname, "../src");
const walk = (dir: string): string[] => readdirSync(dir).flatMap((name) => (statSync(join(dir, name)).isDirectory() ? walk(join(dir, name)) : [join(dir, name)]));

const contact = { cabinetName: "Cabinet", address: "Abidjan, Côte d'Ivoire", phone: "", email: "", whatsappNumber: "", whatsappMessage: "", editorialVoice: "je" as const, lostProspectRetentionMonths: null, publicIdentity: defaultIdentitySettings() };

const post = (over: Partial<BlogPost> = {}): BlogPost => ({
  id: "b",
  slug: "b",
  title: "Titre",
  excerpt: "Un extrait réel.",
  category: "data",
  content: "<p>Un contenu réel et suffisamment long pour être publié sur le site public.</p>",
  status: "publie",
  seo: {},
  ...over,
});

describe("what counts as provided (recette B1)", () => {
  it("recognises every placeholder wording, and only those", () => {
    for (const text of ["[À fournir par le client]", "[Extrait à fournir par le client] Un aperçu…", "[Contenu à fournir par le client]", "[À compléter]", "Texte [à fournir] ici"]) {
      expect(hasPlaceholder(text), text).toBe(true);
      expect(isProvided(text), text).toBe(false);
    }
    for (const text of ["", "   ", undefined, null]) expect(isProvided(text as string)).toBe(false);
    for (const text of ["10+", "Résidence Lagune", "Un texte [entre crochets] normal", "À fournir en fin de mission"]) expect(isProvided(text), text).toBe(true);
  });

  it("hides what the client has not provided from the public profile, and keeps the rest", () => {
    const pages = defaultPublicPages();
    pages.legalForm = "[À fournir par le client]";
    pages.host = "Hébergeur Exemple";
    pages.services["tresorerie"]!.caseStudy = { client: "Client fictif", summary: "[À fournir par le client]", authorized: true };
    pages.services["tresorerie"]!.faq[0] = { question: "Une question ?", answer: "Une réponse." };
    pages.services["tresorerie"]!.faq[1] = { question: "Sans réponse ?", answer: "" };
    const profile = toPublicProfile({ ...contact, keyFigures: { experience: "12+", missions: "", sectors: "[À fournir par le client]" }, publicPages: pages });

    expect(profile.keyFigures).toEqual({ experience: "12+", missions: undefined, sectors: undefined });
    expect(profile.legal).toEqual({ host: "Hébergeur Exemple" });
    expect(profile.services["tresorerie"]).toMatchObject({ caseStudy: undefined, faq: [{ question: "Une question ?", answer: "Une réponse." }] });
    expect(profile.services["business-plan-bancable"]).toMatchObject({ caseStudy: undefined, faq: [] });
    expect(JSON.stringify(profile)).not.toMatch(/À fournir/);
  });

  it("starts with nothing to show for what is not yet known, and the 10+ years of the brief for the key figures", () => {
    const profile = toPublicProfile({ ...contact, keyFigures: DEFAULT_KEY_FIGURES, publicPages: defaultPublicPages() });
    expect(DEFAULT_KEY_FIGURES).toEqual({ experience: "10+", missions: "", sectors: "" }); // the other two are not confirmed
    expect(profile.legal).toEqual({});
    expect(profile.privacy.extra).toBeUndefined();
    expect(profile.about).toMatchObject({ scopeStatement: undefined, confidentiality: undefined });
    for (const f of profile.formulas) expect(f).toMatchObject({ price: undefined, scope: undefined, paymentTerms: undefined, exclusions: [] });
    for (const s of services.filter((x) => !x.draft)) {
      // The texts of the site stay as they were; what was never provided stays hidden.
      expect(profile.services[s.slug]).toEqual({ problem: s.problem, steps: s.approach, deliverables: s.deliverables, delay: undefined, clientInputs: [], limits: [], caseStudy: undefined, faq: [] });
    }
    expect(defaultPublicPages().services[services[0]!.slug]!.faq).toHaveLength(FAQ_SLOTS);
  });

  it("has no placeholder wording left in the code that renders the public site", () => {
    const files = [...walk(join(SRC, "app/(public)")), ...walk(join(SRC, "components/public")), ...walk(join(SRC, "components/demo"))].filter((f) => /\.(tsx|ts)$/.test(f));
    expect(files.length).toBeGreaterThan(10);
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      expect(text, `${file} renders the TBD placeholder`).not.toMatch(/\bTBD\b/);
      expect(text, `${file} contains « À fournir »`).not.toMatch(/À fournir/);
    }
  });
});

describe("editable public pages (lot B)", () => {
  it("reads a list one line at a time, without blanks, bullets or placeholders", () => {
    expect(linesOf("Un\r\n\n - Deux \n• Trois\n[À fournir par le client]")).toEqual(["Un", "Deux", "Trois"]);
    expect(linesOf("")).toEqual([]);
  });

  it("publishes what the cabinet wrote on formulas, the about page and the privacy policy, and nothing else", () => {
    const pages = defaultPublicPages();
    pages.formulas["diagnostic-express"] = { ...pages.formulas["diagnostic-express"]!, price: "Prix saisi", exclusions: "A\nB" };
    pages.formulas["pilotage-complet"]!.name = " ";
    pages.about.method = "Cadrage : ce qui est cadré\nAnalyse";
    pages.privacy.retention = "Une durée.";
    const profile = toPublicProfile({ ...contact, keyFigures: DEFAULT_KEY_FIGURES, publicPages: pages });
    expect(profile.formulas.map((f) => f.id)).toEqual(["diagnostic-express", "abonnement-mensuel"]);
    expect(profile.formulas[0]).toMatchObject({ price: "Prix saisi", exclusions: ["A", "B"] });
    expect(profile.about.method).toEqual([{ title: "Cadrage", text: "ce qui est cadré" }, { title: "Analyse" }]);
    expect(profile.privacy.sections).toContainEqual({ key: "retention", title: "Durées de conservation", text: "Une durée." });
  });

  it("prefills the facts of the privacy policy, hides the legal wording still to write, and publishes the purge period really applied", () => {
    const read = (months: number | null) => toPublicProfile({ ...contact, lostProspectRetentionMonths: months, keyFigures: DEFAULT_KEY_FIGURES, publicPages: defaultPublicPages() }).privacy;
    expect(read(null).sections.map((s) => s.key)).toEqual(["collected", "purposes", "retention", "recipients", "security", "cookies", "newsletter"]);
    expect(JSON.stringify(read(null))).not.toMatch(/À compléter|À fournir|sans suite/);
    expect(read(24).sections.find((s) => s.key === "retention")!.text).toContain("anonymisées après 24 mois");
    expect(read(null).updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    // The periods written are those of the jobs.
    expect(readFileSync(resolve(import.meta.dirname, "../../worker/src/jobs/sequences.ts"), "utf8")).toMatch(/confirmedAt: null.+ 7 \* 86_400_000/);
    expect(AUTH_POLICY.clientSessionMaxAgeMs).toBe(7 * 24 * 3_600_000);
  });

  it("tells the consultant what is missing until it is done", () => {
    const pages = defaultPublicPages();
    expect(contentAlerts({ email: "", publicPages: pages }).map((a) => a.title)).toEqual(["Email de contact absent", "Mentions légales incomplètes", "Politique de confidentialité à valider"]);
    const done = { ...pages, legalForm: "x", rccm: "x", taxAccount: "x", privacyValidated: true };
    expect(contentAlerts({ email: "a@example.com", publicPages: done })).toEqual([]);
    expect(contentAlerts({ email: "a@example.com", publicPages: { ...done, taxAccount: "" } })[0]!.text).toBe("À renseigner : compte contribuable (NCC).");
  });

  it("completes settings saved before a field existed, and never loses or refills what was saved", () => {
    const defaults = { name: "d", pages: { a: "a", b: "b" }, list: [1] };
    expect(withDefaults(defaults, { name: "saved", pages: { a: "" }, list: [] })).toEqual({ name: "saved", pages: { a: "", b: "b" }, list: [] });
    expect(withDefaults(defaults, undefined)).toEqual(defaults);
  });

  it("shows no figure when the settings cannot be read", () => {
    expect(fallbackProfile().keyFigures).toEqual({});
  });

  it("builds the WhatsApp link from the settings, and none without a number", () => {
    expect(whatsAppUrl({ number: "2250700000000", message: "Bonjour à vous" })).toBe("https://wa.me/2250700000000?text=Bonjour%20%C3%A0%20vous");
    expect(whatsAppUrl({ message: "x" })).toBeUndefined();
  });

  it("changes the first person only when the cabinet chooses to", () => {
    expect(voiceText("keyMissions", "je")).toBe("Mes missions clés");
    expect(voiceText("keyMissions", "nous")).toBe("Nos missions clés");
  });

  it("lets the chatbot speak from the settings, and never sends to an empty blog", () => {
    const site: ChatSite = { voice: "nous", formulas: [], address: "Adresse saisie", phone: "+225 01", email: "contact@test.example", hasBlog: false, hasReferences: false, serviceSlugs: services.filter((s) => !s.draft).map((s) => s.slug) };
    expect(answerFor("quelle est votre adresse", site).text).toContain("Adresse saisie");
    expect(answerFor("votre email", site).text).toContain("contact@test.example");
    expect(answerFor("quels secteurs", site).text).toMatch(/^Nous intervenons/);
    for (const question of ["blog", "audit"]) {
      expect((answerFor(question, site).links ?? []).map((l) => l.href)).not.toContain("/blog");
      expect(answerFor(question, { ...site, hasBlog: true }).links?.map((l) => l.href)).toContain("/blog");
    }
    expect(answerFor("whatsapp", site).links?.[0]?.href).toBe("/contact");
  });

  it("keeps the blog out of the menu until an article is published", () => {
    expect(publicNavFor({ hasBlog: false, hasReferences: false }).map((i) => i.href)).not.toContain("/blog");
    expect(publicNavFor({ hasBlog: true, hasReferences: false }).map((i) => i.href)).toContain("/blog");
  });
});

describe("blog: nothing without real content, and an automatic excerpt (recette B1)", () => {
  it("never publishes an article whose content or title page is still a placeholder", () => {
    expect(blogPosts.length).toBeGreaterThan(0);
    const published = blogPosts.map(toPublicPost).filter(Boolean);
    expect(published).toEqual([]); // the demo articles are placeholders: none is shown to the public
    expect(toPublicPost(post({ content: "<p>[Contenu à fournir par le client]</p>" }))).toBeNull();
    expect(toPublicPost(post({ content: "<p></p>" }))).toBeNull();
    expect(toPublicPost(post({ status: "brouillon" }))).toBeNull();
  });

  it("keeps a real excerpt, and generates one from the first 160 characters when it is missing or provisional", () => {
    expect(toPublicPost(post())!.excerpt).toBe("Un extrait réel.");
    const long = `<p>${"Mot ".repeat(80)}</p>`;
    for (const excerpt of ["", "   ", "[Extrait à fournir par le client] Un aperçu court"]) {
      const out = toPublicPost(post({ content: long, excerpt }))!;
      expect(out.excerpt.length).toBeLessThanOrEqual(161);
      expect(out.excerpt.endsWith("…")).toBe(true);
      expect(out.excerpt).not.toMatch(/\[|À fournir/);
    }
    // Short content is used as is, without an ellipsis.
    expect(excerptFromContent("<p>Court et net.</p>")).toBe("Court et net.");
    expect(textOfHtml("<p>Un&nbsp;&amp; deux</p><p>trois</p>")).toBe("Un & deux trois");
  });

  it("cuts at a word boundary, never in the middle of a word", () => {
    const text = excerptFromContent(`<p>${"abcdefghi ".repeat(30)}</p>`);
    expect(text.length).toBeLessThanOrEqual(161);
    expect(text.replace("…", "").trim().endsWith("abcdefghi")).toBe(true);
  });
});

describe("key figures counter ends on the configured value (recette B5)", () => {
  it("parses a number with its suffix, and leaves non-numeric figures alone", () => {
    expect(parseCountUp("10+")).toEqual({ target: 10, suffix: "+" });
    expect(parseCountUp("250")).toEqual({ target: 250, suffix: "" });
    expect(parseCountUp("12 ans")).toEqual({ target: 12, suffix: " ans" });
    expect(parseCountUp("MBA")).toBeNull();
    expect(parseCountUp("")).toBeNull();
  });

  it("starts at 0, only grows, and lands exactly on the target whatever it is", () => {
    for (const target of [0, 1, 7, 10, 50, 99, 150, 1200]) {
      expect(countUpAt(target, 0)).toBe(0);
      let previous = 0;
      for (let ms = 0; ms <= COUNT_UP_MS; ms += 20) {
        const value = countUpAt(target, ms);
        expect(value).toBeGreaterThanOrEqual(previous);
        expect(value).toBeLessThanOrEqual(target);
        previous = value;
      }
      expect(countUpAt(target, COUNT_UP_MS)).toBe(target);
      expect(countUpAt(target, COUNT_UP_MS * 10)).toBe(target);
    }
    expect(countUpAt(10, -500)).toBe(0);
  });
});

describe("service pages (recette B6)", () => {
  it("gives each of the five pages its own title and description, within search-result limits", () => {
    expect(services).toHaveLength(5);
    expect(new Set(services.map((s) => s.title)).size).toBe(5);
    expect(new Set(services.map((s) => s.seoDescription)).size).toBe(5);
    for (const s of services) {
      expect(s.seoDescription.length, s.slug).toBeGreaterThan(60);
      expect(s.seoDescription.length, s.slug).toBeLessThanOrEqual(160);
      expect(s.seoDescription).not.toBe(s.short);
    }
  });

  it("serves that metadata from the page, with a canonical address", async () => {
    vi.resetModules();
    vi.doMock("next/server", async (original) => ({ ...(await original<object>()), connection: async () => undefined }));
    const { generateMetadata } = await import("@/app/(public)/services/[slug]/page");
    const seen = new Set<string>();
    for (const s of services.filter((x) => !x.draft)) {
      const meta = await generateMetadata({ params: Promise.resolve({ slug: s.slug }) });
      expect(meta.title).toEqual({ absolute: `${s.seoTitle} | MANGA PERFORMANCE` });
      expect(meta.description).toBe(s.seoDescription);
      expect(meta.alternates?.canonical).toBe(`https://mangaperformance.com/services/${s.slug}`);
      seen.add(`${meta.title}|${meta.description}`);
    }
    expect(seen.size).toBe(4);
    // An unknown page and a draft give the same answer: nothing says that the draft exists.
    for (const slug of ["inconnu", "audit-controle-interne"]) {
      expect(await generateMetadata({ params: Promise.resolve({ slug }) })).toEqual({ title: "Page introuvable", robots: { index: false } });
    }
  });

  it("gives every service a deliverables preview, and links nowhere to the retired public demo", () => {
    for (const s of services) {
      expect(s.demo).toBeUndefined();
      expect(s.deliverables.length).toBeGreaterThan(0);
    }
    const linking = walk(SRC).filter((f) => /["'`]\/demo\b/.test(readFileSync(f, "utf8")));
    expect(linking).toEqual([]);
  });

  it("builds FAQPage structured data from the questions provided, and nothing when there are none", () => {
    expect(faqJsonLd([])).toBeNull();
    expect(faqJsonLd([{ question: "", answer: "" }, { question: "[À fournir par le client]", answer: "x" }])).toBeNull();
    const data = faqJsonLd([
      { question: " Combien de temps ? ", answer: " Environ trois semaines. " },
      { question: "Sans réponse ?", answer: "" },
      { question: "Et la suite ?", answer: "Un suivi." },
    ]);
    expect(data).toEqual({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: [
        { "@type": "Question", name: "Combien de temps ?", acceptedAnswer: { "@type": "Answer", text: "Environ trois semaines." } },
        { "@type": "Question", name: "Et la suite ?", acceptedAnswer: { "@type": "Answer", text: "Un suivi." } },
      ],
    });
  });

  it("cannot be broken out of its script tag by an answer", () => {
    const data = faqJsonLd([{ question: "Piège ?", answer: "</script><script>alert(1)</script>" }]);
    const html = JSON.stringify(data).replace(/</g, "\\u003c");
    expect(html).not.toContain("</script>");
    expect(JSON.parse(html).mainEntity[0].acceptedAnswer.text).toBe("</script><script>alert(1)</script>");
  });
});
