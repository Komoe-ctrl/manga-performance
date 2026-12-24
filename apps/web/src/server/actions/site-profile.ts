"use server";

import { getEnv } from "@manga/core/env";
import { toPublicProfile } from "@/lib/content/public-profile";
import { getPrisma } from "../db";
import { publicFilesUrl } from "../storage/object-storage";
import { createSettingsRepository } from "../repositories/settings";
import { runAdminRead, runPublic } from "./result";

// ---- public site: only what the cabinet provided, never the rest of the settings (VAT, bank details…) ----------

export async function getPublicProfileAction() {
  return runPublic(async () => toPublicProfile({ ...(await createSettingsRepository(getPrisma()).get()), filesBaseUrl: publicFilesUrl(getEnv()) }));
}

/** Where the images of the site are served from: the back-office shows them before they are published. */
export async function publicFilesUrlAction() {
  return runAdminRead("publicFilesUrl", async () => publicFilesUrl(getEnv()));
}
