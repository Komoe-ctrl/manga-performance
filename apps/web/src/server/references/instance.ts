import { revalidatePath } from "next/cache";
import { getEnv } from "@manga/core/env";
import { getPrisma } from "../db";
import { getStorage, publicFilesUrl } from "../storage/object-storage";
import { createReferencesService, type ReferencesService } from "./references-service";

export function getReferences(): ReferencesService {
  const env = getEnv();
  return createReferencesService({
    prisma: getPrisma(),
    storage: getStorage(env),
    publicBaseUrl: publicFilesUrl(env),
    revalidate: (paths) => paths.forEach((path) => revalidatePath(path)),
  });
}
