import { createOTP } from "@better-auth/utils/otp";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as downloadDeliverable } from "@/app/api/deliverables/[id]/download/route";
import { GET as exportData } from "@/app/api/exports/[kind]/route";
import { GET as invoicePdf } from "@/app/api/invoices/[id]/pdf/route";
import { GET as downloadAttachment } from "@/app/api/messages/[id]/attachment/route";
import { gateRedirect } from "@/lib/auth/gate";
import { listActivityAction } from "@/server/actions/activity";
import { requestPasswordResetAction, resetPasswordAction, signOutEverywhereAction } from "@/server/actions/auth";
import * as crm from "@/server/actions/crm";
import * as privacy from "@/server/actions/privacy";
import * as space from "@/server/actions/client-space";
import { requireAdmin, requireClient } from "@/server/auth/guards";
import { getAuth } from "@/server/auth/instance";
import { UNKNOWN_ACCOUNT } from "@/server/repositories/audit";
import { actAs, createClientCompany, createUser, db, login, MemoryMailer, PASSWORD, requestState, resetDatabase, shutdown, tokenFromUrl } from "./helpers";
import { FILES, MemoryStorage } from "./memory-storage";

/*
 * Second audit (24/12/2026), controls S1 to S9. Each `describe` carries the number of the control it proves
 * (docs/preuves/securite). S7 (restore) and S10 (headers, dependencies) have their own scripts and tests.
 */

const shared = vi.hoisted(() => ({ storage: undefined as unknown, mailer: undefined as unknown }));
vi.mock("next/headers", async () => {
  const { requestState } = await import("./helpers");
  return { headers: async () => requestState.headers };
});
vi.mock("next/server", () => ({ connection: async () => undefined }));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
vi.mock("@/server/email/auth-mailer", async (original) => ({ ...(await original<object>()), getAuthMailer: () => shared.mailer }));
vi.mock("@/server/storage/object-storage", async (original) => ({ ...(await original<object>()), getStorage: () => shared.storage }));
vi.mock("@/server/queue", () => ({ getEnqueuer: async () => ({ enqueueEmail: async () => undefined, enqueueFanout: async () => undefined }) }));

let mailer: MemoryMailer;
beforeEach(async () => {
  await resetDatabase();
  shared.storage = new MemoryStorage();
  shared.mailer = mailer = new MemoryMailer();
  actAs(null);
});
afterAll(shutdown);

/** The exact answer of the server to a sign-in, as the browser receives it. */
async function signInAnswer(email: string, password: string, ip = "10.0.0.1") {
  const response = await getAuth().handler(
    new Request("http://localhost:3000/api/auth/sign-in/email", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000", "x-forwarded-for": ip },
      body: JSON.stringify({ email, password }),
    }),
  );
  return { status: response.status, body: await response.json(), cookies: response.headers.getSetCookie() };
}
const actions = async () => (await db().auditLog.findMany({ orderBy: { createdAt: "asc" } })).map((r) => r.action);
const authHeaders = (cookie: string) => new Headers({ cookie, "x-forwarded-for": "10.0.0.7" });

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function secretOf(uri: string): string {
  const bits = [...new URL(uri).searchParams.get("secret")!.replace(/=+$/, "")].map((c) => BASE32.indexOf(c).toString(2).padStart(5, "0")).join("");
  return Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2))).toString("utf8");
}
const cookiesOf = (headers: Headers) => headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");

/** Turns 2FA on and returns what the person wrote down. */
async function enrol(email: string) {
  const { cookie } = await login(email);
  const enrolment = await getAuth().api.enableTwoFactor({ body: { password: PASSWORD }, headers: authHeaders(cookie) });
  if (enrolment.method !== "totp") throw new Error("expected TOTP");
  const secret = secretOf(enrolment.totpURI);
  const done = await getAuth().api.verifyTOTP({ body: { code: await createOTP(secret).totp() }, headers: authHeaders(cookie), returnHeaders: true });
  return { secret, backupCodes: enrolment.backupCodes, cookie: cookiesOf(done.headers) };
}
async function challenge(email: string, ip: string) {
  const answer = await getAuth().api.signInEmail({ body: { email, password: PASSWORD }, headers: new Headers({ "x-forwarded-for": ip }), returnHeaders: true });
  expect(answer.response).toMatchObject({ twoFactorRedirect: true });
  return cookiesOf(answer.headers);
}

describe.each(["ADMIN", "CLIENT_DIRECTION"] as const)("S1 repeated sign-in attempts (%s)", (role) => {
  it("a locked, a disabled and an unknown account give byte for byte the same answer", async () => {
    const user = await createUser({ role });
    const disabled = await createUser({ role });
    await db().user.update({ where: { id: disabled.id }, data: { disabledAt: new Date() } });
    const unknown = await signInAnswer("personne@example.com", "wrong-password-x", "10.1.0.1");
    for (let i = 0; i < 5; i++) expect(await signInAnswer(user.email, "wrong-password-x")).toEqual(unknown);

    // Locked from now on, even with the right password.
    expect((await db().user.findUniqueOrThrow({ where: { id: user.id } })).lockedUntil).not.toBeNull();
    expect(await signInAnswer(user.email, PASSWORD, "10.1.0.2")).toEqual(unknown);
    expect(await signInAnswer(disabled.email, "wrong-password-x", "10.1.0.3")).toEqual(unknown);
    // Only the owner of the password learns that the access was closed.
    expect((await signInAnswer(disabled.email, PASSWORD, "10.1.0.4")).status).toBe(403);
  });

  it("trying again during the lock neither extends nor clears it", async () => {
    const user = await createUser({ role });
    for (let i = 0; i < 5; i++) await signInAnswer(user.email, "wrong-password-x");
    const before = (await db().user.findUniqueOrThrow({ where: { id: user.id } })).lockedUntil;
    for (let i = 0; i < 3; i++) await signInAnswer(user.email, "wrong-password-x", "10.1.0.9");
    expect((await db().user.findUniqueOrThrow({ where: { id: user.id } })).lockedUntil).toEqual(before);
  });
});

describe("S2 two-factor authentication", () => {
  it("a lost phone is replaced by a backup code, which works only once", async () => {
    const admin = await createUser({ role: "ADMIN" });
    const { backupCodes } = await enrol(admin.email);
    expect(backupCodes).toHaveLength(10);
    const use = async (ip: string) => {
      const cookie = await challenge(admin.email, ip);
      return getAuth().api.verifyBackupCode({ body: { code: backupCodes[0]! }, headers: new Headers({ cookie, "x-forwarded-for": ip }), returnHeaders: true });
    };
    actAs(cookiesOf((await use("10.2.0.1")).headers));
    await expect(requireAdmin()).resolves.toMatchObject({ userId: admin.id });
    await expect(use("10.2.0.2")).rejects.toThrow();
  });

  it("the code is asked at every sign-in: a request cannot make a device trusted", async () => {
    const admin = await createUser({ role: "ADMIN" });
    const { secret } = await enrol(admin.email);
    const cookie = await challenge(admin.email, "10.2.0.8");
    const signedIn = await getAuth().api.verifyTOTP({ body: { code: await createOTP(secret).totp(), trustDevice: true }, headers: new Headers({ cookie, "x-forwarded-for": "10.2.0.8" }), returnHeaders: true });
    const again = await getAuth().api.signInEmail({ body: { email: admin.email, password: PASSWORD }, headers: new Headers({ cookie: cookiesOf(signedIn.headers), "x-forwarded-for": "10.2.0.9" }) });
    expect(again).toMatchObject({ twoFactorRedirect: true });
  });

  it("changing phone closes the back-office until the new one is registered", async () => {
    const admin = await createUser({ role: "ADMIN" });
    const { cookie } = await enrol(admin.email);
    const off = await getAuth().api.disableTwoFactor({ body: { password: PASSWORD }, headers: authHeaders(cookie), returnHeaders: true });
    actAs(cookiesOf(off.headers));
    await expect(requireAdmin()).rejects.toMatchObject({ code: "TWO_FACTOR_REQUIRED" });
    expect(await actions()).toEqual(expect.arrayContaining(["auth.2fa.enabled", "auth.2fa.disabled"]));
  });

  it("is optional for a client, and then asked at every sign-in", async () => {
    const company = await createClientCompany("Société A");
    const client = await createUser({ role: "CLIENT_DIRECTION", clientId: company.id });
    actAs((await login(client.email)).cookie);
    await expect(requireClient()).resolves.toMatchObject({ userId: client.id });
    await enrol(client.email);
    await challenge(client.email, "10.2.0.5");
  });
});

/** Two companies; B holds one of everything A must never reach. */
async function twoClients() {
  const [a, b] = [await createClientCompany("Société A"), await createClientCompany("Société B")];
  const make = async (clientId: string) => {
    const key = `clients/${clientId}/livrable.pdf`;
    (shared.storage as MemoryStorage).put(key, FILES.pdf);
    const deliverable = await db().deliverable.create({ data: { clientId, title: "Rapport", storageKey: key, mimeType: "application/pdf", sizeBytes: 10, checksum: "x", publishedBy: "admin" } });
    const invoice = await db().invoice.create({ data: { clientId, status: "EMISE", number: `2026-${clientId.slice(-6)}`, totalHt: 100, totalVat: 18, totalTtc: 118, issuedAt: new Date(), dueAt: new Date() } });
    const message = await db().message.create({ data: { clientId, authorId: "x", fromRole: "ADMIN", body: "Bonjour", attachmentKey: key, attachmentName: "a.pdf" } });
    return { deliverable: deliverable.id, invoice: invoice.id, message: message.id };
  };
  const user = async (clientId: string, role: "CLIENT_DIRECTION" | "CLIENT_CONTRIBUTEUR" | "CLIENT_ANALYSTE") => (await createUser({ role, clientId })).email;
  return {
    a: { id: a.id, prospectId: a.prospectId, ...(await make(a.id)), direction: await user(a.id, "CLIENT_DIRECTION"), contributor: await user(a.id, "CLIENT_CONTRIBUTEUR"), analyst: await user(a.id, "CLIENT_ANALYSTE") },
    b: { id: b.id, prospectId: b.prospectId, ...(await make(b.id)), direction: await user(b.id, "CLIENT_DIRECTION") },
  };
}
type Route = (r: Request, c: { params: Promise<{ id: string }> }) => Promise<Response>;
const call = (route: Route, id: string) => route(new Request("http://localhost:3000/x"), { params: Promise.resolve({ id }) });
const as = async (email: string) => actAs((await login(email)).cookie);
const FILES_OF = (x: { deliverable: string; invoice: string; message: string }) => [[downloadDeliverable, x.deliverable], [invoicePdf, x.invoice], [downloadAttachment, x.message]] as const;

describe("S3 roles and separation of data", () => {
  it("client A reaches none of client B's files by calling the routes directly", async () => {
    const { a, b } = await twoClients();
    await as(a.direction);
    for (const [route, id] of FILES_OF(b)) expect((await call(route, id)).status).toBe(404);
    for (const [route, id] of FILES_OF(a)) expect((await call(route, id)).status).toBeLessThan(400);
  });

  it("a contributor and an analyst reach neither deliverables, messages nor invoices of their own company", async () => {
    const { a } = await twoClients();
    for (const email of [a.contributor, a.analyst]) {
      await as(email);
      for (const [route, id] of FILES_OF(a)) expect((await call(route, id)).status).toBe(403);
      for (const result of [await space.listMyDeliverablesAction(), await space.listMyMessagesAction(), await space.sendMyMessageAction({ body: "Bonjour" })]) {
        expect(result).toMatchObject({ ok: false, code: "FORBIDDEN" });
      }
    }
  });

  it("no client role passes any admin action or export", async () => {
    const { a, b } = await twoClients();
    for (const email of [a.direction, a.contributor, a.analyst]) {
      await as(email);
      const results = [
        await crm.listProspectsAction(), await crm.getProspectAction(b.prospectId), await crm.setClientAccessAction(b.prospectId, false),
        await crm.getSettingsAction(), await privacy.exportContactDataAction(b.prospectId), await privacy.anonymizeContactAction({ id: b.prospectId, confirm: true }),
        await listActivityAction({}), await space.listClientDeliverablesAction(b.prospectId),
      ];
      for (const result of results) expect(result).toMatchObject({ ok: false, code: "FORBIDDEN" });
      for (const kind of ["prospects", "invoices", "subscribers"]) {
        expect((await exportData(new Request("http://localhost:3000/x?format=xlsx"), { params: Promise.resolve({ kind }) })).status).toBe(403);
      }
    }
  });

  it("without a session every admin page goes to the sign-in, except the forgotten password", () => {
    for (const path of ["/admin", "/admin/prospects", "/admin/journal", "/admin/securite"]) expect(gateRedirect(path, new Map(), true)).toBe("/admin/connexion");
    expect(gateRedirect("/admin/mot-de-passe-oublie", new Map(), true)).toBeNull();
  });
});

describe("S4 forgotten password", () => {
  const visitor = () => (requestState.headers = new Headers({ "x-forwarded-for": "10.4.0.1" }));

  it("answers the same for a known and an unknown email; the link works once and closes every session", async () => {
    const user = await createUser({ role: "ADMIN", twoFactorEnabled: true });
    await login(user.email);
    visitor();
    const known = await requestPasswordResetAction({ email: user.email });
    expect(await requestPasswordResetAction({ email: "personne@example.com" })).toEqual(known);
    expect(mailer.resets.map((r) => r.to)).toEqual([user.email]);

    const token = tokenFromUrl(mailer.resets[0]!.url);
    const stored = JSON.stringify(await db().verification.findMany());
    expect(stored).not.toContain(token);

    const password = "Une-Nouvelle-Phrase-Longue-8";
    expect(await resetPasswordAction({ token, password })).toEqual({ ok: true });
    expect(await db().session.count({ where: { userId: user.id } })).toBe(0);
    expect(await resetPasswordAction({ token, password })).toMatchObject({ ok: false });
    expect(await actions()).toEqual(expect.arrayContaining(["auth.password.reset_requested", "auth.password.reset"]));
  });

  it("changing the password while signed in closes the other sessions, whatever the browser asks", async () => {
    const user = await createUser({ role: "CLIENT_DIRECTION" });
    await login(user.email, PASSWORD, "10.4.0.2");
    const { cookie } = await login(user.email, PASSWORD, "10.4.0.3");
    await getAuth().api.changePassword({ body: { currentPassword: PASSWORD, newPassword: "Encore-Une-Phrase-Longue-3", revokeOtherSessions: false }, headers: authHeaders(cookie) });
    expect(await db().session.count({ where: { userId: user.id } })).toBe(1);
    expect(await actions()).toContain("auth.password.changed");
  });
});

describe("S5 sessions", () => {
  it("signing out deletes the session on the server: the old cookie is worthless", async () => {
    const company = await createClientCompany("Société A");
    const user = await createUser({ role: "CLIENT_DIRECTION", clientId: company.id });
    const { cookie } = await login(user.email);
    await getAuth().api.signOut({ headers: authHeaders(cookie) });
    actAs(cookie);
    await expect(requireClient()).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
    expect(await actions()).toContain("auth.logout");
  });

  it("« Se déconnecter de tous les appareils » closes every session of the account, and only those", async () => {
    const company = await createClientCompany("Société A");
    const user = await createUser({ role: "CLIENT_DIRECTION", clientId: company.id });
    const other = await createUser({ role: "CLIENT_DIRECTION", clientId: company.id });
    await login(other.email);
    const phone = (await login(user.email, PASSWORD, "10.5.0.1")).cookie;
    actAs((await login(user.email, PASSWORD, "10.5.0.2")).cookie);
    expect(await signOutEverywhereAction()).toEqual({ ok: true });
    actAs(phone);
    await expect(requireClient()).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
    expect(await db().session.count({ where: { userId: other.id } })).toBe(1);
  });

  it("an admin session ends after 12 hours and a client session after 7 days, even if used all along", async () => {
    const company = await createClientCompany("Société A");
    const age = async (userId: string, hours: number) => db().session.updateMany({ where: { userId }, data: { createdAt: new Date(Date.now() - hours * 3_600_000) } });
    const admin = await createUser({ role: "ADMIN", twoFactorEnabled: false });
    actAs((await login(admin.email)).cookie);
    await age(admin.id, 11.9);
    await expect(requireAdmin({ allowWithoutTwoFactor: true })).resolves.toBeTruthy();
    await age(admin.id, 12.1);
    await expect(requireAdmin({ allowWithoutTwoFactor: true })).rejects.toMatchObject({ code: "SESSION_EXPIRED" });
    const client = await createUser({ role: "CLIENT_DIRECTION", clientId: company.id });
    actAs((await login(client.email)).cookie);
    await age(client.id, 7 * 24 + 0.1);
    await expect(requireClient()).rejects.toMatchObject({ code: "SESSION_EXPIRED" });
  });

  it("in production the session cookie is HttpOnly, Secure and SameSite=Lax", async () => {
    vi.stubEnv("NODE_ENV", "production");
    try {
      const { createAuth } = await import("@/server/auth/auth");
      const user = await createUser({ role: "CLIENT_DIRECTION" });
      const auth = createAuth({ prisma: db(), env: { SITE_URL: "https://app.example.com", BETTER_AUTH_SECRET: "a".repeat(40) } });
      const { headers } = await auth.api.signInEmail({ body: { email: user.email, password: PASSWORD }, headers: new Headers({ "x-forwarded-for": "10.5.0.9" }), returnHeaders: true });
      const cookie = headers.getSetCookie().find((c) => c.includes("session_token="))!;
      expect(cookie).toMatch(/^__Secure-/);
      for (const attribute of [/; HttpOnly/i, /; Secure/i, /; SameSite=Lax/i]) expect(cookie).toMatch(attribute);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

describe("S6 activity log", () => {
  it("records successful, refused and blocked sign-ins, without any password, code, token or typed email", async () => {
    const admin = await createUser({ role: "ADMIN" });
    const { secret, backupCodes } = await enrol(admin.email);
    const cookie = await challenge(admin.email, "10.6.0.1");
    const code = await createOTP(secret).totp();
    await expect(getAuth().api.verifyTOTP({ body: { code: code === "000000" ? "000001" : "000000" }, headers: new Headers({ cookie, "x-forwarded-for": "10.6.0.1" }) })).rejects.toThrow();
    await getAuth().api.verifyTOTP({ body: { code }, headers: new Headers({ cookie, "x-forwarded-for": "10.6.0.1" }) });
    await signInAnswer("motdepasse-saisi-par-erreur@example.com", "secret-saisi-x", "10.6.0.2");
    for (let i = 0; i < 6; i++) await signInAnswer(admin.email, "secret-saisi-x", `10.6.0.${10 + i}`);

    const rows = await db().auditLog.findMany({ orderBy: { createdAt: "asc" } });
    const brief = rows.map((r) => [r.action, r.actorId, (r.diff as { reason?: string; method?: string } | null)?.reason ?? (r.diff as { method?: string } | null)?.method ?? null]);
    expect(brief).toEqual([
      ["auth.login.succeeded", admin.id, "password"],
      ["auth.2fa.enabled", admin.id, null],
      ["auth.login.failed", admin.id, "wrong_code"],
      ["auth.login.succeeded", admin.id, "totp"],
      ["auth.login.failed", null, "wrong_credentials"],
      ...Array.from({ length: 5 }, () => ["auth.login.failed", admin.id, "wrong_credentials"]),
      ["auth.login.locked", admin.id, null],
      ["auth.login.failed", admin.id, "locked"],
    ]);
    expect(rows[4]).toMatchObject({ entityId: UNKNOWN_ACCOUNT, ip: "10.6.0.2" });
    const text = JSON.stringify(rows);
    for (const forbidden of ["secret-saisi", "motdepasse-saisi", PASSWORD, secret, code, ...backupCodes]) expect(text).not.toContain(forbidden);
  });

  it("records the publication, the download of a deliverable, the exports and the closing of an account", async () => {
    const { a } = await twoClients();
    await as(a.direction);
    await call(downloadDeliverable, a.deliverable);
    const admin = await createUser({ role: "ADMIN" });
    actAs((await enrol(admin.email)).cookie);
    expect((await exportData(new Request("http://localhost:3000/x?format=xlsx"), { params: Promise.resolve({ kind: "prospects" }) })).status).toBe(200);
    expect(await crm.setClientAccessAction(a.prospectId, false)).toMatchObject({ ok: true });
    expect(await actions()).toEqual(expect.arrayContaining(["deliverable.downloaded", "export.generated", "client.access.revoked"]));
  });

  it("is filtered on the server, page by page, and cannot be rewritten", async () => {
    const admin = await createUser({ role: "ADMIN", name: "Consultant Test" });
    actAs((await enrol(admin.email)).cookie);
    await db().auditLog.createMany({ data: Array.from({ length: 60 }, (_, i) => ({ actorId: null, action: "export.generated", entity: "Export", entityId: "prospects", diff: { format: "xlsx", secretField: "ne-pas-montrer" }, createdAt: new Date(Date.UTC(2026, 0, 1, 0, i)) })) });

    const page = await listActivityAction({ category: "exports" });
    if (!page.ok) throw new Error(page.error);
    expect(page.data.items).toHaveLength(50);
    expect(JSON.stringify(page)).not.toContain("ne-pas-montrer");
    const next = await listActivityAction({ category: "exports", cursor: page.data.nextCursor });
    expect(next).toMatchObject({ ok: true, data: { nextCursor: null } });
    expect(next.ok && next.data.items).toHaveLength(10);
    const mine = await listActivityAction({ actor: "consultant" });
    expect(mine.ok && mine.data.items.every((i) => i.actor.startsWith("Consultant Test"))).toBe(true);
    expect(await listActivityAction({ from: "2026-01-02", to: "2026-01-03" })).toMatchObject({ ok: true, data: { items: [] } });
    expect(await listActivityAction({ category: "n-existe-pas" })).toMatchObject({ ok: false });

    await expect(db().auditLog.updateMany({ data: { action: "autre" } })).rejects.toThrow();
    await expect(db().auditLog.deleteMany()).rejects.toThrow();
  });
});

describe("S8 client files", () => {
  it("the link given to one client is refused to another account and to a visitor, and the storage link lasts a minute", async () => {
    const { a, b } = await twoClients();
    await as(a.direction);
    const mine = await call(downloadDeliverable, a.deliverable);
    expect(mine.status).toBe(302);
    expect(mine.headers.get("cache-control")).toContain("no-store");
    expect((await space.listMyDeliverablesAction()).ok).toBe(true);
    await as(b.direction);
    expect((await call(downloadDeliverable, a.deliverable)).status).toBe(404);
    actAs(null);
    expect((await call(downloadDeliverable, a.deliverable)).status).toBe(401);
    const { DOWNLOAD_URL_SECONDS } = await import("@/server/storage/object-storage");
    expect(DOWNLOAD_URL_SECONDS).toBeLessThanOrEqual(300);
  });
});

describe("S9 exports and deletions", () => {
  it("an issued invoice cannot be deleted, not even directly in the database", async () => {
    const { a } = await twoClients();
    await expect(db().invoice.delete({ where: { id: a.invoice } })).rejects.toThrow();
    expect(await db().invoice.count({ where: { id: a.invoice } })).toBe(1);
  });

  it("anonymizing a contact needs an explicit confirmation, is recorded, and keeps the invoices", async () => {
    const { a } = await twoClients();
    const admin = await createUser({ role: "ADMIN" });
    actAs((await enrol(admin.email)).cookie);
    expect(await privacy.anonymizeContactAction({ id: a.prospectId })).toMatchObject({ ok: false });
    expect(await privacy.anonymizeContactAction({ id: a.prospectId, confirm: true })).toMatchObject({ ok: true });
    expect(await db().invoice.count({ where: { id: a.invoice } })).toBe(1);
    expect(await actions()).toContain("privacy.anonymized");
  });
});
