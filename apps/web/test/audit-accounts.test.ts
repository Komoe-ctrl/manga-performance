import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createOTP } from "@better-auth/utils/otp";
import { AuthorizationError, requireAdmin, requireAdminOrClient, requireAdminReader, requireClient } from "@/server/auth/guards";
import { createAuditAccounts, parseExpiry } from "@/server/auth/audit-accounts";
import { createActivityService } from "@/server/activity/activity-service";
import { getAuth } from "@/server/auth/instance";
import { listProspectsAction, getSettingsAction, listClientsAction, saveSettingsAction } from "@/server/actions/crm";
import { getCollectionOverviewAction } from "@/server/actions/collection";
import { exportContactDataAction } from "@/server/actions/privacy";
import { signOutEverywhereAction } from "@/server/actions/auth";
import { GET as exportRoute } from "@/app/api/exports/[kind]/route";
import { GET as collectionExport } from "@/app/api/collection/export/route";
import { MemoryStorage } from "./memory-storage";
import { PASSWORD, actAs, createUser, db, login, requestState, resetDatabase, shutdown, tryLogin } from "./helpers";

vi.mock("next/headers", async () => {
  const { requestState } = await import("./helpers");
  return { headers: async () => requestState.headers };
});
vi.mock("next/server", async (original) => ({ ...(await original<object>()), connection: async () => undefined }));

const DAY = 24 * 60 * 60 * 1000;
const inDays = (days: number) => new Date(Date.now() + days * DAY);

function service(failUpload = false) {
  const storage = new MemoryStorage();
  const parsed: unknown[] = [];
  const accounts = createAuditAccounts({
    prisma: db(),
    storage,
    queue: { enqueueParseSubmission: async (job) => void parsed.push(job), enqueueHotelCompute: async () => undefined },
    upload: async (url, _headers, bytes) => {
      if (failUpload) throw new Error("storage down");
      storage.put(new URL(url).pathname.replace("/upload/", ""), bytes);
    },
    templateSecret: "s".repeat(40),
  });
  return { accounts, storage, parsed };
}

const codeOf = async (promise: Promise<unknown>) => {
  try {
    await promise;
    return "OK";
  } catch (error) {
    if (error instanceof AuthorizationError) return error.code;
    throw error;
  }
};
const logged = (action: string) => db().auditLog.findMany({ where: { action }, orderBy: { createdAt: "asc" } });

/** Signs the auditor in and enrols the second factor, through Better Auth as the screens do. */
async function enrolledAuditor(email: string, password: string) {
  const { cookie } = await login(email, password);
  const headers = new Headers({ cookie, "x-forwarded-for": "10.0.0.1" });
  const enrolment = await getAuth().api.enableTwoFactor({ body: { password }, headers });
  if (enrolment.method !== "totp") throw new Error("expected a TOTP enrolment");
  const secret = new TextDecoder().decode(base32(new URL(enrolment.totpURI).searchParams.get("secret")!));
  const verified = await getAuth().api.verifyTOTP({ body: { code: await createOTP(secret).totp() }, headers, returnHeaders: true });
  return verified.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ") || cookie;
}
function base32(value: string): Uint8Array {
  const bits = [...value.replace(/=+$/, "")].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
  return Uint8Array.from({ length: Math.floor(bits.length / 8) }, (_, i) => parseInt(bits.slice(i * 8, i * 8 + 8), 2));
}

beforeEach(async () => {
  await resetDatabase();
  actAs(null);
});
afterAll(shutdown);

describe("end date", () => {
  const now = new Date("2026-12-24T10:00:00Z");
  it("is the end of the day given, 7 days at most", () => {
    expect(parseExpiry("2026-12-24", now).toISOString()).toBe("2026-12-24T23:59:59.999Z");
    expect(parseExpiry("2026-12-31", now).toISOString()).toBe("2026-12-31T10:00:00.000Z");
  });
  it.each([undefined, "", "demain", "31/12/2026", "2026-02-31", "2026-12-23", "2027-01-01"])("refuses %s", (value) => {
    expect(() => parseExpiry(value, now)).toThrow();
  });
  it("cannot be bypassed: the database itself refuses", async () => {
    const auditor = { name: "A", role: "ADMIN_AUDIT" as const };
    await expect(db().user.create({ data: { ...auditor, email: "a@audit.invalid" } })).rejects.toThrow();
    await expect(db().user.create({ data: { ...auditor, email: "b@audit.invalid", accessExpiresAt: inDays(8) } })).rejects.toThrow();
    await expect(service().accounts.create(inDays(8))).rejects.toThrow(/7 jours/);
  });
});

describe("accounts created", () => {
  it("opens both accounts, with a complete fictitious client", async () => {
    const { accounts, storage, parsed } = service();
    const access = await accounts.create(inDays(3));
    const users = await db().user.findMany({ include: { client: { include: { entities: { include: { plans: { include: { periods: { include: { submissions: true } } } } } }, deliverables: true, messages: true, invoices: true } }, accounts: true } });
    expect(users.map((u) => u.role).sort()).toEqual(["ADMIN_AUDIT", "CLIENT_DIRECTION"]);
    expect(users.every((u) => u.accessExpiresAt?.getTime() === access.expiresAt.getTime() && u.email.endsWith("@audit.invalid"))).toBe(true);
    // No password in clear anywhere: neither in the account, nor in the log.
    expect(users.every((u) => u.accounts[0]!.password!.startsWith("$argon2id$"))).toBe(true);
    const log = JSON.stringify(await db().auditLog.findMany());
    for (const { password } of [access.admin, access.client]) expect(log).not.toContain(password);

    const client = users.find((u) => u.client)!.client!;
    expect(client.entities).toHaveLength(2);
    expect(client.deliverables).toHaveLength(1);
    expect(client.messages).toHaveLength(2);
    // Invoice numbers have no gap: a fictitious one would stay in the books.
    expect(client.invoices).toHaveLength(0);
    const periods = client.entities.flatMap((e) => e.plans.flatMap((p) => p.periods));
    expect(periods).toHaveLength(4);
    expect(periods.flatMap((p) => p.submissions)).toHaveLength(2);
    expect(parsed).toHaveLength(2);
    expect(storage.objects.size).toBe(3);
  });

  it("closes the previous accounts when run again, and leaves nothing open when a step fails", async () => {
    const first = await service().accounts.create(inDays(1));
    await service().accounts.create(inDays(1));
    expect((await tryLogin(first.admin.email, first.admin.password)).status).toBe("FORBIDDEN");
    expect(await db().user.count({ where: { disabledAt: null } })).toBe(2);
    await expect(service(true).accounts.create(inDays(1))).rejects.toThrow("storage down");
    expect(await db().user.count({ where: { disabledAt: null } })).toBe(0);
  });
});

describe("the auditor", () => {
  it("must enrol two-factor authentication, then reads, and every read is logged", async () => {
    const access = await service().accounts.create(inDays(3));
    actAs((await login(access.admin.email, access.admin.password)).cookie);
    expect(await codeOf(requireAdminReader("listProspects"))).toBe("TWO_FACTOR_REQUIRED");

    actAs(await enrolledAuditor(access.admin.email, access.admin.password));
    requestState.headers.set("referer", "http://localhost:3000/admin/prospects?q=secret");
    expect((await listProspectsAction()).ok).toBe(true);
    expect((await listClientsAction()).ok).toBe(true);
    expect((await getSettingsAction()).ok).toBe(true);
    const overview = await getCollectionOverviewAction();
    expect(overview.ok).toBe(true);

    const reads = await logged("audit.read");
    expect(reads.map((r) => (r.diff as { operation: string }).operation)).toEqual(["listProspects", "listClients", "getSettings", "getCollectionOverview"]);
    expect(reads[0]!.diff).toEqual({ operation: "listProspects", page: "/admin/prospects" });
    const { items } = await createActivityService({ prisma: db() }).list({ category: "audit" });
    expect(items[0]).toMatchObject({ label: "Consultation par l'auditeur" });
    expect(items[0]!.details).toContain("page /admin/prospects");
  });

  it("changes, exports and downloads nothing, and every refusal is logged", async () => {
    const access = await service().accounts.create(inDays(3));
    const cookie = await enrolledAuditor(access.admin.email, access.admin.password);
    actAs(cookie);
    const before = await db().prospect.findFirstOrThrow();

    expect(await codeOf(requireAdmin())).toBe("READ_ONLY");
    expect(await codeOf(requireAdmin({ allowWithoutTwoFactor: true }))).toBe("READ_ONLY");
    expect(await codeOf(requireAdminOrClient())).toBe("READ_ONLY");
    expect(await codeOf(requireClient())).toBe("READ_ONLY");
    expect(await saveSettingsAction({})).toMatchObject({ ok: false, code: "READ_ONLY" });
    expect(await exportContactDataAction(before.id)).toMatchObject({ ok: false, code: "READ_ONLY" });
    expect((await signOutEverywhereAction()).ok).toBe(false);
    expect((await exportRoute(new Request("http://localhost/api/exports/prospects?format=xlsx"), { params: Promise.resolve({ kind: "prospects" }) })).status).toBe(403);
    expect((await collectionExport(new Request("http://localhost/api/collection/export"))).status).toBe(403);
    expect(await db().prospect.findFirstOrThrow()).toEqual(before);
    const refusals = await logged("audit.refused");
    expect(refusals).toHaveLength(9);
    expect(refusals.map((r) => (r.diff as { operation?: string }).operation)).toEqual(expect.arrayContaining(["export prospects", "export collecte"]));
  });

  it("cannot touch its own security settings", async () => {
    const access = await service().accounts.create(inDays(3));
    const headers = new Headers({ cookie: await enrolledAuditor(access.admin.email, access.admin.password), "x-forwarded-for": "10.0.0.1" });
    const { password } = access.admin;
    const auth = getAuth().api;
    const attempts = [
      () => auth.disableTwoFactor({ body: { password }, headers }),
      () => auth.enableTwoFactor({ body: { password }, headers }),
      () => auth.generateBackupCodes({ body: { password }, headers }),
      () => auth.changePassword({ body: { currentPassword: password, newPassword: PASSWORD }, headers }),
      () => auth.updateUser({ body: { name: "Autre" }, headers }),
      () => auth.revokeSessions({ headers }),
    ];
    for (const attempt of attempts) await expect(attempt()).rejects.toMatchObject({ status: "FORBIDDEN" });
    expect(await logged("audit.refused")).toHaveLength(attempts.length);
    expect((await db().user.findFirstOrThrow({ where: { role: "ADMIN_AUDIT" } })).twoFactorEnabled).toBe(true);
  });

  it("leaves the consultant's own account as it was", async () => {
    const admin = await createUser({ role: "ADMIN" });
    const { cookie } = await login(admin.email);
    await db().user.update({ where: { id: admin.id }, data: { twoFactorEnabled: true } });
    actAs(cookie);
    expect(await codeOf(requireAdmin())).toBe("OK");
    expect(await codeOf(requireAdminReader("listProspects"))).toBe("OK");
    expect(await logged("audit.read")).toHaveLength(0);
  });
});

describe("the fictitious client", () => {
  it("signs in and sees its own data", async () => {
    const access = await service().accounts.create(inDays(3));
    actAs((await login(access.client.email, access.client.password)).cookie);
    expect((await requireClient()).role).toBe("CLIENT_DIRECTION");
    expect(await codeOf(requireAdminReader("listProspects"))).toBe("FORBIDDEN");
    const overview = await getCollectionOverviewAction();
    expect(JSON.stringify(overview)).toContain("Hôtel fictif Alpha");
  });
});

describe("end of the access", () => {
  it("expires by itself: open sessions and new sign-ins are refused", async () => {
    const access = await service().accounts.create(inDays(3));
    const cookies = [await enrolledAuditor(access.admin.email, access.admin.password), (await login(access.client.email, access.client.password)).cookie];
    await db().user.updateMany({ data: { accessExpiresAt: new Date(Date.now() - 1000) } });
    actAs(cookies[0]!);
    expect(await codeOf(requireAdminReader("listProspects"))).toBe("FORBIDDEN");
    actAs(cookies[1]!);
    expect(await codeOf(requireClient())).toBe("FORBIDDEN");
    for (const { email, password } of [access.admin, access.client]) expect((await tryLogin(email, password)).status).toBe("FORBIDDEN");
  });

  it("revoke closes both accounts and their sessions, clears the screens and touches nobody else", async () => {
    const { accounts } = service();
    const other = await createUser({ role: "ADMIN" });
    await login(other.email);
    const access = await accounts.create(inDays(3));
    const cookie = await enrolledAuditor(access.admin.email, access.admin.password);
    await login(access.client.email, access.client.password);

    const closed = await accounts.revoke();
    expect(closed.accounts).toBe(2);
    expect(closed.sessions).toBeGreaterThanOrEqual(2);
    actAs(cookie);
    expect(await codeOf(requireAdminReader("listProspects"))).toBe("UNAUTHENTICATED");
    for (const { email, password } of [access.admin, access.client]) expect((await tryLogin(email, password)).status).toBe("FORBIDDEN");
    expect(await db().session.findMany({ select: { userId: true } })).toEqual([{ userId: other.id }]);

    await db().user.update({ where: { id: other.id }, data: { twoFactorEnabled: false } });
    actAs((await login(other.email)).cookie);
    await db().user.update({ where: { id: other.id }, data: { twoFactorEnabled: true } });
    expect(JSON.stringify([await listProspectsAction(), await listClientsAction(), await getCollectionOverviewAction()])).not.toContain("fictif");
    expect(await logged("audit.accounts.revoked")).toHaveLength(1);
    expect(await accounts.revoke()).toEqual({ accounts: 0, sessions: 0 });
  });
});

it("is a command only: no route, action or screen imports it", () => {
  const files = (dir: string): string[] => readdirSync(dir).flatMap((name) => (statSync(join(dir, name)).isDirectory() ? files(join(dir, name)) : [join(dir, name)]));
  const importers = files(resolve(__dirname, "../src")).filter((path) => /\.tsx?$/.test(path) && /audit-accounts"/.test(readFileSync(path, "utf8")));
  expect(importers).toEqual([]);
});
