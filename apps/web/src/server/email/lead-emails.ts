import { NEED_LABELS } from "@/lib/constants";
import type { Need } from "@/lib/types";
import { getPrisma } from "../db";
import { getEnqueuer, type Enqueuer } from "../queue";
import { recordAudit } from "../repositories/audit";

export interface LeadEmails {
  /** Tells the person that the request arrived. */
  acknowledge(lead: { to: string; prospectId: string; name?: string; need?: Need; receivedAt: Date }): Promise<void>;
  /** The queue refused the email: the worker will never see it, so the failure is recorded here. */
  reportFailure(template: "new-lead" | "lead-acknowledgement", prospectId: string): Promise<void>;
}

/** Letters, spaces, hyphens and apostrophes only: a stranger must not put a link or a message in an email we send. */
const NAME = /^[\p{L}\p{M}][\p{L}\p{M} '’-]{0,59}$/u;

export function createLeadEmails(getQueue: () => Promise<Pick<Enqueuer, "enqueueEmail">> = getEnqueuer): LeadEmails {
  return {
    async acknowledge({ to, prospectId, name, need, receivedAt }) {
      const queue = await getQueue();
      const cleanName = name?.trim();
      await queue.enqueueEmail({
        template: "lead-acknowledgement",
        to,
        data: {
          ...(cleanName && NAME.test(cleanName) ? { name: cleanName } : {}),
          ...(need && need !== "autre" ? { need: NEED_LABELS[need] } : {}),
          receivedAt: receivedAt.toISOString(),
        },
        trace: { entity: "Prospect", id: prospectId },
      });
    },
    async reportFailure(template, prospectId) {
      await recordAudit(getPrisma(), { actorId: null, action: "email.failed", entity: "Prospect", entityId: prospectId, diff: { template, reason: "queue" } });
    },
  };
}
