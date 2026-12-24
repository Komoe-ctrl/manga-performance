"use server";

import { z } from "zod";
import { isActivityCategory } from "@/lib/activity";
import { contentAlerts, failedEmailsAlert } from "@/lib/content/admin-alerts";
import { createActivityService } from "../activity/activity-service";
import { countFailedEmails } from "../activity/failed-emails";
import { getPrisma } from "../db";
import { createSettingsRepository } from "../repositories/settings";
import { parseInput, runAdminRead } from "./result";

const filtersSchema = z.object({
  category: z.string().refine(isActivityCategory).optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  actor: z.string().trim().min(1).max(120).optional(),
  cursor: z.string().min(1).max(64).optional(),
});

/** Admin: the activity log. There is no action to change or delete an entry. */
export async function listActivityAction(filters: unknown) {
  return runAdminRead("listActivity", () => createActivityService({ prisma: getPrisma() }).list(parseInput(filtersSchema, filters)));
}

/** Admin dashboard: what the firm still has to do, and the emails that never left. */
export async function listAdminAlertsAction() {
  return runAdminRead("listAdminAlerts", async () => {
    const [settings, failed] = await Promise.all([createSettingsRepository(getPrisma()).get(), countFailedEmails(getPrisma())]);
    return [...failedEmailsAlert(failed), ...contentAlerts(settings)];
  });
}
