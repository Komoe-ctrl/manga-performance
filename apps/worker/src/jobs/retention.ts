import { ANONYMIZED_MARKER, eraseProspect } from "@manga/db/privacy";
import type { WorkerDeps } from "../deps";

/** The retention period chosen by the consultant, in months. Nothing chosen: nothing is ever erased automatically. */
async function retentionMonths(deps: WorkerDeps): Promise<number | null> {
  const row = await deps.prisma.setting.findUnique({ where: { key: "cabinet" } });
  const value = (row?.value as { lostProspectRetentionMonths?: unknown } | null)?.lostProspectRetentionMonths;
  return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : null;
}

/**
 * `prospects.purge-lost` (daily): anonymizes lost prospects with neither a change nor an exchange for the chosen
 * period. Contacts that became clients are never touched: their invoices have their own legal retention.
 */
export async function runPurgeLostProspects(deps: WorkerDeps): Promise<{ purged: number }> {
  const months = await retentionMonths(deps);
  if (months === null) return { purged: 0 };
  const now = (deps.now ?? (() => new Date()))();
  const cutoff = new Date(now);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - months);

  const expired = {
    status: "PERDU" as const,
    client: null,
    updatedAt: { lt: cutoff },
    interactions: { none: { occurredAt: { gte: cutoff } } },
    OR: [{ consentSource: null }, { consentSource: { not: ANONYMIZED_MARKER } }],
  };
  const ids = await deps.prisma.prospect.findMany({ where: expired, select: { id: true }, take: 500 });
  let purged = 0;
  for (const { id } of ids) {
    await deps.prisma.$transaction(async (tx) => {
      // Read again inside the transaction: the consultant may have reopened the file meanwhile.
      const prospect = await tx.prospect.findFirst({ where: { ...expired, id } });
      if (!prospect) return;
      const counts = await eraseProspect(tx, prospect, now);
      await tx.auditLog.create({ data: { actorId: null, action: "privacy.retention-expired", entity: "Prospect", entityId: id, diff: { months, ...counts } } });
      purged++;
    });
  }
  deps.logger.info({ purged, months }, "expired lost prospects anonymized");
  return { purged };
}
