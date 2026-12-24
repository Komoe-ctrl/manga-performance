import type { Logger } from "@manga/core";
import type { PrismaClient } from "@manga/db";
import type { JobQueue } from "@manga/db/queue";
import type { EmailProvider } from "@manga/emails";

export interface WorkerEnv {
  EMAIL_FROM_TRANSACTIONAL: string;
  EMAIL_FROM_MARKETING: string;
  TRACKING_HMAC_SECRET: string;
  ADMIN_NOTIFICATION_EMAIL: string;
  CONTACT_EMAIL?: string;
  SITE_URL: string;
  TZ_DISPLAY: string;
}

/** Everything a job handler needs, injected so handlers can be tested without pg-boss. */
export interface WorkerDeps {
  prisma: PrismaClient;
  provider: EmailProvider;
  queue: Pick<JobQueue, "enqueueEmail" | "enqueueFanout" | "enqueueHotelCompute">;
  env: WorkerEnv;
  logger: Logger;
  now?: () => Date;
}
