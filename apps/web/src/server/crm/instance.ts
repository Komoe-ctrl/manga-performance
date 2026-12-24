import { getEnv } from "@manga/core/env";
import { getAccountFlows } from "../auth/flows-instance";
import { getPrisma } from "../db";
import { createUploadService } from "../files/upload-service";
import { getStorage } from "../storage/object-storage";
import { createCrmService, type CrmService } from "./crm-service";

/** Images of real deliverables shown on the service pages: public site images, like the client logos. */
const previews = {
  verify: (key: string) => createUploadService({ storage: getStorage(getEnv()) }).verifyPublicLogo(key),
  remove: (key: string) => getStorage(getEnv()).delete(key),
};

/** CRM service wired to the real database and account flows. */
export function getCrm(): CrmService {
  return createCrmService({ prisma: getPrisma(), flows: getAccountFlows(), previews });
}
