import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { AUDIT_ROLE, AUTH_POLICY, PASSWORD_MESSAGES, checkPassword, type Env } from "@manga/core";
import type { PrismaClient } from "@manga/db";
import { createUsersRepository } from "../repositories/users";
import { UNKNOWN_ACCOUNT, recordAudit } from "../repositories/audit";
import { hashPassword, verifyPassword } from "./password-hash";
import { LIMITS, RateLimitError, clientIp, consume } from "./rate-limit";

const SIGN_IN_PATH = "/sign-in/email";
const PASSWORD_PATHS = new Set(["/change-password", "/set-password"]);
/** Second step of a sign-in, with the value written in the activity log. */
const TWO_FACTOR_METHODS: Record<string, string> = {
  "/two-factor/verify-totp": "totp",
  "/two-factor/verify-backup-code": "backup_code",
};

/**
 * All an external auditor may do with the account itself: sign in, enrol two-factor authentication, sign out.
 * Everything else (password, email, turning 2FA off, new backup codes…) is refused, whatever the plugins add later.
 */
const AUDITOR_PATHS = new Set([SIGN_IN_PATH, "/sign-out", "/get-session", ...Object.keys(TWO_FACTOR_METHODS)]);
const ENROL_PATH = "/two-factor/enable";

/** Exactly the answer Better Auth gives for an unknown email: nothing tells the cases apart. */
const wrongCredentials = () => new APIError("UNAUTHORIZED", { code: "INVALID_EMAIL_OR_PASSWORD", message: "Invalid email or password" });

const emailOf = (body: unknown) => String((body as { email?: unknown } | undefined)?.email ?? "").trim().toLowerCase();

const hasSessionCookie = (headers: Headers | undefined | null) => /session_token=[^;\s]/.test(headers?.get("cookie") ?? "");

function tooManyRequests(error: RateLimitError): APIError {
  return new APIError("TOO_MANY_REQUESTS", {
    message: `Trop de tentatives. Réessayez dans ${Math.ceil(error.retryAfterSeconds / 60)} min.`,
  });
}

export interface AuthDeps {
  prisma: PrismaClient;
  env: Pick<Env, "SITE_URL" | "BETTER_AUTH_SECRET">;
}

/**
 * Better Auth instance (spec, section 5).
 *
 * - Accounts are never self-service: sign-up is disabled, clients are invited.
 * - Invitations and password resets use our own hashed single-use tokens
 *   (see `@manga/db` token store), not Better Auth's, to get 72 h / 1 h lifetimes
 *   and hashed storage.
 * - Brute force: per-IP and per-email rate limits, then a 15 min lock after 5 failures. A locked
 *   account answers like an unknown email, so the lock never reveals that an account exists.
 * - Sign-ins, sign-outs, password and 2FA changes are written in the activity log (audit 2, S6).
 */
export function createAuth({ prisma, env }: AuthDeps) {
  const users = createUsersRepository(prisma);

  /** Never a password, a code, a token or the typed email in the log. */
  const log = (action: string, userId: string | null, headers: Headers | null | undefined, diff?: Record<string, string>) =>
    recordAudit(prisma, { actorId: userId, action, entity: "User", entityId: userId ?? UNKNOWN_ACCOUNT, diff, ip: clientIp(headers) });

  return betterAuth({
    appName: "Manga Performance",
    baseURL: env.SITE_URL,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [env.SITE_URL],
    database: prismaAdapter(prisma, { provider: "postgresql" }),

    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 10,
      maxPasswordLength: 256,
      password: { hash: hashPassword, verify: verifyPassword },
    },

    session: {
      // Sliding expiry. The 12 h admin cap is enforced by `requireAdmin` (absolute age).
      expiresIn: AUTH_POLICY.clientSessionMaxAgeMs / 1000,
      updateAge: 60 * 60,
    },

    user: {
      additionalFields: {
        role: { type: "string", required: false, defaultValue: "CLIENT_DIRECTION", input: false },
        clientId: { type: "string", required: false, input: false },
        disabledAt: { type: "date", required: false, input: false },
        accessExpiresAt: { type: "date", required: false, input: false },
      },
    },

    advanced: {
      // Explicit rather than inferred: session cookies are `Secure` in production.
      useSecureCookies: process.env.NODE_ENV === "production",
      // Ids come from Prisma (`@default(cuid(2))`), as for every other table.
      database: { generateId: false },
      ipAddress: { ipAddressHeaders: ["x-forwarded-for", "x-real-ip"] },
    },

    databaseHooks: {
      user: {
        update: {
          // Every change of the 2FA state goes through here, whichever endpoint made it.
          before: async (data, ctx) => {
            const enabled = (data as { twoFactorEnabled?: boolean }).twoFactorEnabled;
            if (enabled === undefined || !ctx) return;
            const userId = (await getSessionFromCtx(ctx as Parameters<typeof getSessionFromCtx>[0]).catch(() => null))?.user.id;
            if (userId) await log(enabled ? "auth.2fa.enabled" : "auth.2fa.disabled", userId, ctx.headers);
          },
        },
      },
    },

    plugins: [twoFactor({ issuer: "Manga Performance" }), nextCookies()],

    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        const ip = clientIp(ctx.headers);
        try {
          if (ctx.path === SIGN_IN_PATH) {
            const email = emailOf(ctx.body);
            const password = String((ctx.body as { password?: unknown } | undefined)?.password ?? "");
            await consume(LIMITS.loginIp, ip);
            if (email) await consume(LIMITS.loginEmail, email);
            // A refusal decided here never reaches the `after` hook: it is logged on the spot.
            const refuse = async (reason: string) => log("auth.login.failed", (await users.findByEmail(email))?.id ?? null, ctx.headers, { reason });
            if (email && (await users.isLockedOut(email))) {
              await refuse("locked");
              // Same answer and same amount of work as a wrong password.
              await hashPassword(password);
              throw wrongCredentials();
            }
            if (email && (await users.isDisabled(email))) {
              await refuse("disabled");
              // The reason is given only to someone who knows the password.
              if (!(await users.passwordMatches(email, password))) throw wrongCredentials();
              throw new APIError("FORBIDDEN", {
                message: "Accès désactivé. Contactez votre consultant.",
              });
            }
          } else if (ctx.path.startsWith("/two-factor/")) {
            await consume(LIMITS.twoFactorIp, ip);
          }
        } catch (error) {
          if (error instanceof RateLimitError) throw tooManyRequests(error);
          throw error;
        }

        if (!AUDITOR_PATHS.has(ctx.path)) {
          const user = (await getSessionFromCtx(ctx).catch(() => null))?.user as { id: string; role?: string; twoFactorEnabled?: boolean | null } | undefined;
          // Enrolment is open once: started again later, it would replace the secret.
          if (user?.role === AUDIT_ROLE && !(ctx.path === ENROL_PATH && !user.twoFactorEnabled)) {
            await log("audit.refused", user.id, ctx.headers, { operation: ctx.path });
            throw new APIError("FORBIDDEN", { message: "Compte d'audit en lecture seule." });
          }
        }

        if (TWO_FACTOR_METHODS[ctx.path]) {
          // No "trusted device": the code is asked at every sign-in, even if a request says otherwise.
          return { context: { body: { ...(ctx.body as object | undefined), trustDevice: false } } };
        }
        if (PASSWORD_PATHS.has(ctx.path)) {
          const body = ctx.body as { newPassword?: unknown } | undefined;
          const candidate = typeof body?.newPassword === "string" ? body.newPassword : "";
          const check = checkPassword(candidate);
          if (!check.ok) {
            throw new APIError("BAD_REQUEST", { message: PASSWORD_MESSAGES[check.issues[0]!] });
          }
          // A new password always closes the other sessions, whatever the browser asked for.
          return { context: { body: { ...body, revokeOtherSessions: true } } };
        }
        if (ctx.path === "/sign-out") {
          // Read before the session is deleted.
          const session = await getSessionFromCtx(ctx).catch(() => null);
          if (session) await log("auth.logout", session.user.id, ctx.headers);
        }
      }),

      after: createAuthMiddleware(async (ctx) => {
        const failed = ctx.context.returned instanceof APIError;
        const method = TWO_FACTOR_METHODS[ctx.path];
        if (method) {
          // With a session cookie this is the enrolment (logged above), not a sign-in.
          const signedIn = ctx.context.newSession?.user.id;
          if (signedIn && !failed && !hasSessionCookie(ctx.headers)) await log("auth.login.succeeded", signedIn, ctx.headers, { method });
          else if (failed && !hasSessionCookie(ctx.headers)) {
            const cookie = await ctx.getSignedCookie(ctx.context.createAuthCookie("two_factor").name, ctx.context.secret);
            const challenge = cookie ? await ctx.context.internalAdapter.findVerificationValue(cookie) : null;
            await log("auth.login.failed", challenge?.value ?? null, ctx.headers, { reason: "wrong_code", method });
          }
          return;
        }
        if (ctx.path === "/two-factor/generate-backup-codes") {
          const userId = ctx.context.session?.user.id;
          if (!failed && userId) await log("auth.2fa.codes_renewed", userId, ctx.headers);
          return;
        }
        if (PASSWORD_PATHS.has(ctx.path)) {
          const userId = ctx.context.session?.user.id;
          if (!failed && userId) await log("auth.password.changed", userId, ctx.headers);
          return;
        }
        if (ctx.path !== SIGN_IN_PATH) return;
        const email = emailOf(ctx.body);
        if (!email) return;
        if (failed) {
          // Rate-limit rejections are not counted: they never looked at the password.
          if ((ctx.context.returned as APIError).status === "TOO_MANY_REQUESTS") return;
          const outcome = await users.recordLoginFailure(email);
          await log("auth.login.failed", outcome.userId, ctx.headers, { reason: outcome.alreadyLocked ? "locked" : "wrong_credentials" });
          if (outcome.lockedNow) await log("auth.login.locked", outcome.userId, ctx.headers);
        } else {
          await users.recordLoginSuccess(email);
          // Two-factor accounts are signed in only after the code, logged above. The plugin replaces the
          // session by the code request after this hook, so the account itself is what tells them apart.
          const user = ctx.context.newSession?.user as { id: string; twoFactorEnabled?: boolean | null } | undefined;
          if (user && !user.twoFactorEnabled) await log("auth.login.succeeded", user.id, ctx.headers, { method: "password" });
        }
      }),
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
