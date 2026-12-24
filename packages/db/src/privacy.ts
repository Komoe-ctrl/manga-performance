import { Prisma, type PrismaClient } from "./generated/client";
import { hashedSuppressionKey } from "./marketing";

/** Marker kept on an anonymized prospect: it is how a second request is recognised. */
export const ANONYMIZED_MARKER = "anonymized";
export const ANONYMIZED_NAME = "Contact anonymisé";
export const anonymizedEmail = (id: string) => `anonymise-${id}@anonymise.invalid`;

type Tx = Omit<PrismaClient, "$connect" | "$disconnect" | "$on" | "$transaction" | "$extends">;

/**
 * Irreversibly erases what identifies a prospect, inside the caller's transaction. Someone who had unsubscribed or
 * bounced stays excluded from mailings, as a hash of the address. Returns counts only, safe for the audit log.
 * Used on request (web, privacy service) and at the end of the retention period (worker).
 */
export async function eraseProspect(tx: Tx, prospect: { id: string; email: string | null; phone: string | null; deletedAt: Date | null }, at: Date) {
  const { id: prospectId, email, phone } = prospect;
  await tx.prospect.update({
    where: { id: prospectId },
    data: {
      companyName: ANONYMIZED_NAME,
      companyNameNorm: `anonymise ${prospectId}`,
      contactName: null,
      email: null,
      phone: null,
      city: null,
      notes: null,
      lostReason: null,
      consentAt: null,
      consentSource: ANONYMIZED_MARKER,
      deletedAt: prospect.deletedAt ?? at,
    },
  });
  const interactions = await tx.interaction.updateMany({ where: { prospectId }, data: { summary: "[supprimé]" } });
  await tx.followUp.updateMany({ where: { prospectId, doneAt: null, cancelledAt: null }, data: { cancelledAt: at } });
  await tx.followUp.updateMany({ where: { prospectId }, data: { note: null } });
  await tx.sequenceEnrollment.updateMany({ where: { prospectId, status: "ACTIVE" }, data: { status: "STOPPED", nextSendAt: null } });

  let emailEvents = 0;
  let newsletterSubscriptions = 0;
  let suppressionHashed = false;
  if (email) {
    emailEvents = (await tx.emailEvent.updateMany({ where: { email }, data: { email: anonymizedEmail(prospectId), meta: Prisma.DbNull } })).count;
    newsletterSubscriptions = (await tx.newsletterSubscriber.deleteMany({ where: { email } })).count;
    const listed = await tx.suppression.findUnique({ where: { email } });
    if (listed) {
      const key = hashedSuppressionKey(email);
      await tx.suppression.upsert({ where: { email: key }, create: { email: key, reason: listed.reason, createdAt: listed.createdAt }, update: {} });
      await tx.suppression.delete({ where: { email } });
      suppressionHashed = true;
    }
  }
  const scraped = await tx.scrapeResult.updateMany({
    where: { OR: [...(email ? [{ email }] : []), ...(phone ? [{ phone }] : [])] },
    data: { email: null, phone: null },
  });
  return { interactions: interactions.count, emailEvents, newsletterSubscriptions, suppressionHashed, scrapeResults: scraped.count };
}
