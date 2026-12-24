import { resolve } from "node:path";
import { createLogger, getEnv } from "@manga/core";
import { createPrismaClient } from "@manga/db";
import { createJobQueue } from "@manga/db/queue";
import { QUEUES, createEmailProvider } from "@manga/emails";
import type { WorkerDeps } from "./deps";
import { runDailyDigest } from "./jobs/daily-digest";
import { handleEmailSend } from "./jobs/email-send";
import { handleFanout } from "./jobs/fanout";
import { runMarkOverdue, runPaymentReminders } from "./jobs/invoices";
import { runMarkLate, runOpenPeriods, runReminders, runWeeklyDigest } from "./jobs/collection";
import { handleHotelCompute } from "./jobs/hotel-compute";
import { handleParseSubmission } from "./jobs/parse-submission";
import { runPurgeLostProspects } from "./jobs/retention";
import { runPurgeUnconfirmed, runSequenceDispatch } from "./jobs/sequences";
import { createS3Reader } from "./storage";

// The repository-level .env is the single source of configuration.
try {
  process.loadEnvFile(resolve(import.meta.dirname, "../../../.env"));
} catch {
  // No .env file (CI, production): variables come from the real environment.
}

const env = getEnv();
const logger = createLogger({ service: "worker", level: env.LOG_LEVEL });
const prisma = createPrismaClient(env.DATABASE_URL);
const queue = await createJobQueue(env.DATABASE_URL, {
  worker: true,
  onError: (error) => logger.error({ errorName: error.name }, "queue error"),
});

const provider = createEmailProvider(env, {
  mailboxDirectory: resolve(import.meta.dirname, "../../../.dev-mailbox"),
});
const deps: WorkerDeps = { prisma, provider, queue, env, logger };
logger.info({ provider: provider.name }, "worker started");

const { boss } = queue;

await boss.work(QUEUES.emailSend, { includeMetadata: true }, async (jobs) => {
  for (const job of jobs) await handleEmailSend(job.data, deps, { finalAttempt: job.retryCount >= job.retryLimit });
});
await boss.work(QUEUES.notificationsFanout, async (jobs) => {
  for (const job of jobs) await handleFanout(job, deps);
});
await boss.work(QUEUES.followupsDailyDigest, async () => {
  await runDailyDigest(deps);
});
await boss.work(QUEUES.invoicesMarkOverdue, async () => {
  await runMarkOverdue(deps);
});
await boss.work(QUEUES.invoicesPaymentReminders, async () => {
  await runPaymentReminders(deps);
});
await boss.work(QUEUES.sequencesDispatch, async () => {
  await runSequenceDispatch(deps);
});
const storage = createS3Reader(env);
await boss.work(QUEUES.collectionParseSubmission, { includeMetadata: true }, async (jobs) => {
  for (const job of jobs) {
    await handleParseSubmission({ ...(job.data as { submissionId: string }), finalAttempt: job.retryCount >= job.retryLimit }, { ...deps, storage });
  }
});
await boss.work(QUEUES.hotelCompute, async (jobs) => {
  for (const job of jobs) await handleHotelCompute(job.data as { periodId: string }, deps);
});
await boss.work(QUEUES.collectionOpenPeriods, async () => {
  await runOpenPeriods(deps);
});
await boss.work(QUEUES.collectionMarkLate, async () => {
  await runMarkLate(deps);
});
await boss.work(QUEUES.collectionReminders, async () => {
  await runReminders(deps);
});
await boss.work(QUEUES.collectionWeeklyDigest, async () => {
  await runWeeklyDigest(deps);
});
await boss.work(QUEUES.newsletterPurgeUnconfirmed, async () => {
  await runPurgeUnconfirmed(deps);
});
await boss.work(QUEUES.prospectsPurgeLost, async () => {
  await runPurgeLostProspects(deps);
});

// Schedules, in the cabinet timezone (spec, section 7).
const schedules: [string, string][] = [
  [QUEUES.invoicesMarkOverdue, "0 6 * * *"],
  [QUEUES.followupsDailyDigest, "0 7 * * *"],
  [QUEUES.invoicesPaymentReminders, "0 9 * * *"],
  [QUEUES.sequencesDispatch, "*/15 * * * *"],
  [QUEUES.newsletterPurgeUnconfirmed, "0 3 * * *"],
  [QUEUES.prospectsPurgeLost, "15 3 * * *"],
  [QUEUES.collectionOpenPeriods, "0 5 * * *"],
  [QUEUES.collectionMarkLate, "0 6 * * *"],
  // Hourly: the job only acts at the hour set in the reminder rules (default 08:00).
  [QUEUES.collectionReminders, "0 * * * *"],
  [QUEUES.collectionWeeklyDigest, "0 7 * * 1"],
];
for (const [name, cron] of schedules) await boss.schedule(name, cron, {}, { tz: env.TZ_DISPLAY });

// Heartbeat read by `/api/health`: proves the worker is alive and talking to the database.
async function beat() {
  try {
    await prisma.setting.upsert({
      where: { key: "worker.heartbeat" },
      create: { key: "worker.heartbeat", value: { at: new Date().toISOString() } },
      update: { value: { at: new Date().toISOString() } },
    });
  } catch (error) {
    logger.error({ errorName: error instanceof Error ? error.name : "unknown" }, "heartbeat failed");
  }
}
await beat();
const heartbeat = setInterval(() => void beat(), 30_000);

let stopping = false;
async function shutdown(signal: string) {
  if (stopping) return;
  stopping = true;
  logger.info({ signal }, "worker stopping");
  clearInterval(heartbeat);
  await queue.stop();
  await prisma.$disconnect();
  process.exit(0);
}
process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
