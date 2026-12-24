import { spawn, execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ADMIN_EMAIL, ADMIN_PASSWORD, BASE_URL, E2E_PORT, PASSWORD_FOR_CLIENT, appEnv } from "./env";
import { totp } from "./totp";

/** Last step of infra/backup/drill.sh: the application started on restored data must let people in. */
const CLIENT_EMAIL = "ebene.e2e@example.com"; // left by client-delivery.spec.ts
const REPORT = Buffer.from("%PDF-1.7\n%âãÏÓ\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< >>\n%%EOF\n", "latin1");
const sha = (data: Buffer) => createHash("sha256").update(data).digest("hex");

const jar = () => {
  const cookies = new Map<string, string>();
  return async (path: string, body?: object) => {
    const response = await fetch(`${BASE_URL}${path}`, {
      method: body ? "POST" : "GET",
      redirect: "manual",
      headers: { Origin: BASE_URL, "Content-Type": "application/json", cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join("; ") },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    for (const line of response.headers.getSetCookie()) {
      const [pair] = line.split(";");
      const at = pair!.indexOf("=");
      cookies.set(pair!.slice(0, at), pair!.slice(at + 1));
    }
    return response;
  };
};
function check(label: string, ok: boolean) {
  console.log(`${ok ? "OK    " : "FAILED"} ${label}`);
  if (!ok) process.exitCode = 1;
}

async function main() {
  const admin = jar();
  await admin("/api/auth/sign-in/email", { email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  check("consultant: no access before the 2FA code", (await admin("/api/exports/prospects?format=xlsx")).status === 401);
  const { secret } = JSON.parse(readFileSync(resolve(__dirname, "../.state/admin-2fa.json"), "utf8")) as { secret: string };
  check("consultant: password and 2FA code accepted", (await admin("/api/auth/two-factor/verify-totp", { code: totp(secret) })).status === 200);
  check("consultant: back-office data available", (await admin("/api/exports/prospects?format=xlsx")).status === 200);

  const client = jar();
  check("client: signs in", (await client("/api/auth/sign-in/email", { email: CLIENT_EMAIL, password: PASSWORD_FOR_CLIENT })).status === 200);
  const pg = (await import("pg")).default;
  const db = new pg.Client({ connectionString: appEnv.DATABASE_URL });
  await db.connect();
  const { rows } = await db.query<{ id: string }>('SELECT d.id FROM "Deliverable" d JOIN "User" u ON u."clientId" = d."clientId" WHERE u.email = $1', [CLIENT_EMAIL]);
  await db.end();
  const redirect = await client(`/api/deliverables/${rows[0]!.id}/download`);
  const link = redirect.headers.get("location") ?? "";
  check("client: the deliverable comes from the restored storage", link.startsWith(appEnv.S3_ENDPOINT));
  const file = Buffer.from(await (await fetch(link)).arrayBuffer());
  check(`client: file identical to the original (SHA-256 ${sha(file).slice(0, 16)}…)`, sha(file) === sha(REPORT));
}

const server = spawn(`npx next dev --port ${E2E_PORT}`, { shell: true, cwd: resolve(__dirname, "../.."), env: { ...process.env, ...appEnv } as NodeJS.ProcessEnv, stdio: "ignore" });
const deadline = Date.now() + 120_000;
void (async () => {
  try {
    while (!(await fetch(BASE_URL).then((r) => r.ok, () => false))) {
      if (Date.now() > deadline) throw new Error("the application did not start");
      await new Promise((r) => setTimeout(r, 1000));
    }
    await main();
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    // `shell: true` puts a shell between us and the server: end the whole tree we started.
    if (process.platform === "win32") execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: "ignore" });
    else server.kill();
  }
})();
