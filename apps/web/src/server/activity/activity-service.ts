import type { Prisma, PrismaClient } from "@manga/db";
import { ACTIVITY_ACTIONS, type ActivityEntry, type ActivityFilters } from "@/lib/activity";
import { UNKNOWN_ACCOUNT } from "../repositories/audit";

const PAGE = 50;
const DAY = 24 * 60 * 60 * 1000;

const DETAILS: Record<string, Record<string, string>> = {
  template: {
    "new-lead": "alerte au consultant",
    "lead-acknowledgement": "accusé de réception au prospect",
    "newsletter-confirmation": "confirmation d'inscription à la newsletter",
    invitation: "invitation à l'espace client",
    "password-reset": "réinitialisation du mot de passe",
    "new-deliverable": "nouveau livrable",
    "new-message": "nouveau message",
    "payment-reminder": "rappel de paiement",
  },
  reason: { wrong_credentials: "email ou mot de passe incorrect", wrong_code: "code incorrect", locked: "compte bloqué", disabled: "accès fermé par le consultant", refused: "refusé par le service d'envoi", unreachable: "service d'envoi injoignable", queue: "file d'envoi indisponible" },
  method: { password: "mot de passe", totp: "code de l'application", backup_code: "code de secours" },
};

/** Only these fields leave the log: anything else in `diff` stays in the database. */
function detailsOf(action: string, entityId: string, diff: Prisma.JsonValue | null): string {
  const data = diff && typeof diff === "object" && !Array.isArray(diff) ? diff : {};
  const parts: string[] = [];
  for (const [field, words] of Object.entries(DETAILS)) {
    const value = data[field];
    if (typeof value === "string" && words[value]) parts.push(words[value]);
  }
  if (action.startsWith("audit.")) {
    if (typeof data.page === "string") parts.push(`page ${data.page}`);
    if (typeof data.operation === "string") parts.push(data.operation);
    if (typeof data.expiresAt === "string") parts.push(`jusqu'au ${data.expiresAt.slice(0, 10)}`);
  }
  if (typeof data.number === "string") parts.push(`n° ${data.number}`);
  if (typeof data.format === "string") parts.push(data.format.toUpperCase());
  if (typeof data.rows === "number") parts.push(`${data.rows} ligne(s)`);
  if (action === "auth.login.failed" && entityId === UNKNOWN_ACCOUNT) parts.push("compte inconnu");
  return parts.join(" · ");
}

/** The activity log, read-only (audit 2, S6). Abidjan is on UTC all year: a day is a UTC day. */
export function createActivityService({ prisma }: { prisma: PrismaClient }) {
  return {
    async list(filters: ActivityFilters): Promise<{ items: ActivityEntry[]; nextCursor: string | null }> {
      const where: Prisma.AuditLogWhereInput = {};
      if (filters.category) {
        const known = Object.keys(ACTIVITY_ACTIONS);
        const wanted = known.filter((action) => ACTIVITY_ACTIONS[action]!.category === filters.category);
        where.AND = [filters.category === "autres" ? { OR: [{ action: { in: wanted } }, { action: { notIn: known } }] } : { action: { in: wanted } }];
      }
      if (filters.from || filters.to) {
        where.createdAt = {
          ...(filters.from ? { gte: new Date(filters.from) } : {}),
          ...(filters.to ? { lt: new Date(new Date(filters.to).getTime() + DAY) } : {}),
        };
      }
      if (filters.actor) {
        const people = await prisma.user.findMany({
          where: { OR: [{ name: { contains: filters.actor, mode: "insensitive" } }, { email: { contains: filters.actor, mode: "insensitive" } }] },
          select: { id: true },
        });
        where.actorId = { in: people.map((p) => p.id) };
      }

      const rows = await prisma.auditLog.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: PAGE + 1,
        ...(filters.cursor ? { cursor: { id: filters.cursor }, skip: 1 } : {}),
      });
      const page = rows.slice(0, PAGE);
      const users = await prisma.user.findMany({
        where: { id: { in: [...new Set(page.flatMap((r) => (r.actorId ? [r.actorId] : [])))] } },
        select: { id: true, name: true, email: true },
      });
      const names = new Map(users.map((u) => [u.id, `${u.name} (${u.email})`]));
      return {
        items: page.map((row) => ({
          id: row.id,
          at: row.createdAt.toISOString(),
          action: row.action,
          label: ACTIVITY_ACTIONS[row.action]?.label ?? row.action,
          category: ACTIVITY_ACTIONS[row.action]?.category ?? "autres",
          actor: row.actorId ? (names.get(row.actorId) ?? "Compte supprimé") : row.action.startsWith("auth.") ? "Visiteur non identifié" : "Système",
          details: detailsOf(row.action, row.entityId, row.diff),
          ip: row.ip,
        })),
        nextCursor: rows.length > PAGE ? page[page.length - 1]!.id : null,
      };
    },
  };
}
