import type { PrismaClient } from "@manga/db";

const WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

/** Emails of the last 7 days that never left. A later success for the same person and template clears the failure. */
export async function countFailedEmails(prisma: PrismaClient, now: Date = new Date()): Promise<number> {
  const rows = await prisma.auditLog.findMany({
    where: { action: { in: ["email.failed", "email.sent"] }, createdAt: { gte: new Date(now.getTime() - WINDOW_MS) } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { action: true, entity: true, entityId: true, diff: true },
  });
  const failed = new Map<string, number>();
  for (const { action, entity, entityId, diff } of rows) {
    const key = `${entity}:${entityId}:${String((diff as { template?: unknown } | null)?.template)}`;
    if (action === "email.sent") failed.delete(key);
    else failed.set(key, (failed.get(key) ?? 0) + 1);
  }
  return [...failed.values()].reduce((sum, count) => sum + count, 0);
}
