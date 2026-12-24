// Test only: the same service as `pnpm audit:accounts`, on the throw-away database, with the answer in JSON.
import { getEnv } from "@manga/core/env";
import { createAuditAccounts } from "../../src/server/auth/audit-accounts";
import { getPrisma } from "../../src/server/db";
import { closeEnqueuer, getEnqueuer } from "../../src/server/queue";
import { getStorage } from "../../src/server/storage/object-storage";

async function main() {
  const env = getEnv();
  const accounts = createAuditAccounts({
    prisma: getPrisma(),
    storage: getStorage(env),
    queue: {
      enqueueParseSubmission: async (...args) => (await getEnqueuer()).enqueueParseSubmission(...args),
      enqueueHotelCompute: async (...args) => (await getEnqueuer()).enqueueHotelCompute(...args),
    },
    upload: async (url, headers, bytes) => {
      const response = await fetch(url, { method: "PUT", headers, body: bytes as BodyInit });
      if (!response.ok) throw new Error(`storage answered ${response.status}`);
    },
    templateSecret: env.TRACKING_HMAC_SECRET,
  });
  const result = process.argv[2] === "revoke" ? await accounts.revoke() : await accounts.create(new Date(Date.now() + 2 * 24 * 60 * 60 * 1000));
  console.log(JSON.stringify(result));
  await closeEnqueuer();
  await getPrisma().$disconnect();
}
void main();
