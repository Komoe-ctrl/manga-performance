import { isSuppressed } from "@manga/db/marketing";
import { PermanentEmailError, emailJobSchema, isMarketingTemplate, renderEmail, type EmailJob } from "@manga/emails";
import { loadCabinet } from "../cabinet";
import type { WorkerDeps } from "../deps";

type Trace = { entity: string; id: string } | undefined;
const traceOf = (job: EmailJob): Trace => (job.template === "marketing" ? undefined : job.trace);

/**
 * Outcome of an email in the activity log. "Sent" means accepted by the provider. Best effort: once the
 * email has left, a failure here must not make the job run again and send it twice.
 */
async function record(deps: WorkerDeps, job: EmailJob, action: "email.sent" | "email.failed", reason?: string) {
  const trace = traceOf(job);
  try {
    await deps.prisma.auditLog.create({
      data: { actorId: null, action, entity: trace?.entity ?? "Email", entityId: trace?.id ?? job.template, diff: { template: job.template, ...(reason ? { reason } : {}) } },
    });
    if (action === "email.sent") return;
    const admins = await deps.prisma.user.findMany({ where: { role: "ADMIN", disabledAt: null }, select: { id: true } });
    const payload = { template: job.template, ...(trace?.entity === "Prospect" ? { prospectId: trace.id } : {}) };
    await deps.prisma.notification.createMany({ data: admins.map(({ id }) => ({ userId: id, type: "EMAIL_FAILED", payload })) });
  } catch (error) {
    deps.logger.error({ template: job.template, errorName: error instanceof Error ? error.name : "unknown" }, "email outcome not recorded");
  }
}

/**
 * `email.send`: validates, renders and sends one email. A transient failure throws, so
 * pg-boss retries (3 attempts, exponential backoff); a permanent one (bad key, bad
 * address) or a malformed payload is logged and dropped, since retrying cannot help.
 *
 * Marketing emails get extra guard-rails (spec, 6.7): the suppression list is checked
 * right before sending, they leave from the marketing address, and they carry the
 * one-click unsubscribe headers.
 */
export async function handleEmailSend(payload: unknown, deps: WorkerDeps, { finalAttempt = false } = {}): Promise<void> {
  const parsed = emailJobSchema.safeParse(payload);
  if (!parsed.success) {
    deps.logger.error("email job dropped: invalid payload");
    return;
  }
  const job = parsed.data;
  const marketing = isMarketingTemplate(job.template);

  if (marketing && (await isSuppressed(deps.prisma, job.to))) {
    deps.logger.info({ template: job.template, to: job.to }, "marketing email skipped: address is suppressed");
    return;
  }

  // `.invalid` never exists (RFC 2606): the fictitious client of an audit. Sent anyway, it would come back as a bounce.
  if (/\.invalid$/i.test(job.to)) {
    deps.logger.info({ template: job.template }, "email skipped: fictitious address");
    return;
  }

  const cabinet = await loadCabinet(deps.prisma, deps.env.CONTACT_EMAIL);
  const rendered = await renderEmail(job, cabinet);
  const headers =
    job.template === "marketing"
      ? { "List-Unsubscribe": `<${job.data.unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" }
      : undefined;

  try {
    const { messageId } = await deps.provider.send({
      from: marketing ? deps.env.EMAIL_FROM_MARKETING : deps.env.EMAIL_FROM_TRANSACTIONAL,
      to: job.to,
      ...(cabinet.email ? { replyTo: cabinet.email } : {}),
      ...rendered,
      headers,
    });
    if (job.template === "marketing" && job.enrollmentId) {
      // Links the provider's id to the enrolment, so bounces and complaints find their way back.
      await deps.prisma.emailEvent.create({
        data: { messageId, enrollmentId: job.enrollmentId, email: job.to, type: "SENT", occurredAt: (deps.now ?? (() => new Date()))() },
      });
    }
    deps.logger.info({ template: job.template, provider: deps.provider.name, to: job.to, messageId }, "email sent");
    if (traceOf(job)) await record(deps, job, "email.sent");
  } catch (error) {
    if (error instanceof PermanentEmailError) {
      deps.logger.error({ template: job.template, to: job.to, reason: error.message }, "email rejected, not retrying");
      if (!marketing) await record(deps, job, "email.failed", "refused");
      return;
    }
    if (finalAttempt && !marketing) await record(deps, job, "email.failed", "unreachable");
    throw error;
  }
}
