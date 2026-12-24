import { createLogger } from "@manga/core";
import { AuthorizationError, requireAdmin, requireAdminOrClient, requireAdminReader, requireClient, requireDirection, requireReaderOrClient, type AdminSession, type ClientSession } from "../auth/guards";
import type { z } from "zod";
import { DomainError } from "../domain-error";
import { CrmError } from "../crm/errors";

/**
 * Server Actions must not throw to the browser: in production Next.js replaces the
 * message with a generic one. Every action therefore returns a `Result`, and the
 * front services (`lib/services`) turn failures back into exceptions.
 */
export type Result<T> = { ok: true; data: T } | { ok: false; error: string; code: string };

/** Validates untrusted input inside `runAdmin`; failures become an `INVALID` result. */
export function parseInput<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw new CrmError("INVALID", "Les données saisies sont invalides.");
  return parsed.data;
}

const logger = createLogger({ service: "web" });

/** Lecture publique (site vitrine) : pas de session, mais jamais d'erreur interne exposée. Les actions qui l'utilisent ne renvoient que du contenu publiable. */
export async function runPublic<T>(operation: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await operation() };
  } catch (error) {
    if (error instanceof DomainError) return { ok: false, code: error.code, error: error.message };
    logger.error({ errorName: error instanceof Error ? error.name : "unknown" }, "public action failure");
    return { ok: false, code: "INTERNAL", error: "Une erreur est survenue." };
  }
}

const AUTH_MESSAGES: Record<AuthorizationError["code"], string> = {
  UNAUTHENTICATED: "Session expirée. Reconnectez-vous.",
  SESSION_EXPIRED: "Session expirée. Reconnectez-vous.",
  FORBIDDEN: "Accès refusé.",
  READ_ONLY: "Compte d'audit en lecture seule : cette action est refusée et inscrite au journal.",
  TWO_FACTOR_REQUIRED: "Activez la double authentification pour continuer.",
};

async function runAs<S, T>(authorize: () => Promise<S>, operation: (session: S) => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await operation(await authorize()) };
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return { ok: false, code: error.code, error: AUTH_MESSAGES[error.code] };
    }
    if (error instanceof DomainError) {
      return { ok: false, code: error.code, error: error.message };
    }
    // Never log the error object itself: database errors can embed submitted values.
    logger.error({ errorName: error instanceof Error ? error.name : "unknown" }, "unexpected action failure");
    return { ok: false, code: "INTERNAL", error: "Une erreur est survenue. Réessayez." };
  }
}

/** Runs an admin-only operation: authorization first, then business errors mapped to a `Result`. */
export const runAdmin = <T>(operation: (admin: AdminSession) => Promise<T>): Promise<Result<T>> => runAs(() => requireAdmin(), operation);

/**
 * Same, for an operation that only reads: also open to the external auditor, each read being logged under `name`.
 * Anything that changes, exports or downloads stays on `runAdmin` (checked by test/guard-coverage.test.ts).
 */
export const runAdminRead = <T>(name: string, operation: (admin: AdminSession) => Promise<T>): Promise<Result<T>> => runAs(() => requireAdminReader(name), operation);

/** Read-only operation shared with the client space. */
export const runReaderOrClient = <T>(name: string, operation: (session: AdminSession | ClientSession) => Promise<T>): Promise<Result<T>> => runAs(() => requireReaderOrClient(name), operation);

/** Same contract for the client space: authorization first, then the operation scoped to that session. */
export const runClient = <T>(operation: (session: ClientSession) => Promise<T>): Promise<Result<T>> => runAs(() => requireClient(), operation);

/** Deliverables and messages: the client's management only (avenant n°1, §3). */
export const runDirection = <T>(operation: (session: ClientSession) => Promise<T>): Promise<Result<T>> => runAs(() => requireDirection(), operation);

/** Operations open to the admin and to every client role: the operation itself narrows the scope (`entityScope`). */
export const runAdminOrClient = <T>(operation: (session: AdminSession | ClientSession) => Promise<T>): Promise<Result<T>> => runAs(() => requireAdminOrClient(), operation);
