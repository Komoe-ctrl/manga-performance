// Temporary accounts for an external auditor. Never exposed over HTTP: it takes a terminal on the server.
//   pnpm audit:accounts 2026-12-31   opens both accounts until the end of that day (7 days at most)
//   pnpm audit:revoke                closes them at once
import { resolve } from "node:path";
import { getEnv } from "@manga/core/env";
import { createAuditAccounts, parseExpiry } from "../src/server/auth/audit-accounts";
import { getPrisma } from "../src/server/db";
import { DomainError } from "../src/server/domain-error";
import { closeEnqueuer, getEnqueuer } from "../src/server/queue";
import { getStorage } from "../src/server/storage/object-storage";

try {
  process.loadEnvFile(resolve(import.meta.dirname, "../../../.env"));
} catch {
  // No .env file: variables come from the real environment.
}

async function main() {
  const [command, argument] = process.argv.slice(2);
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
      if (!response.ok) throw new DomainError("STORAGE", `Le stockage de fichiers a refusé l'envoi (HTTP ${response.status}).`);
    },
    templateSecret: env.TRACKING_HMAC_SECRET,
  });

  if (command === "revoke") {
    const closed = await accounts.revoke();
    console.log(closed.accounts || closed.sessions ? `Accès d'audit fermés : ${closed.accounts} compte(s), ${closed.sessions} session(s).` : "Aucun accès d'audit ouvert.");
    return;
  }
  if (command !== "create") throw new DomainError("INVALID", "Utilisation : pnpm audit:accounts AAAA-MM-JJ, ou pnpm audit:revoke.");

  const expiresAt = parseExpiry(argument, new Date());
  // The passwords appear once, on a screen: redirected to a file or a log, they would stay there.
  if (!process.stdout.isTTY) throw new DomainError("NO_TERMINAL", "Lancez cette commande dans un terminal : les mots de passe ne doivent pas être redirigés vers un fichier.");
  const access = await accounts.create(expiresAt);
  const site = env.SITE_URL.replace(/\/$/, "");
  console.log(`
Accès d'audit ouverts jusqu'au ${new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Abidjan" }).format(access.expiresAt)}.
Ces mots de passe ne seront plus jamais affichés. Transmettez-les par un moyen privé.

  Back-office, lecture seule (double authentification à activer à la première connexion)
    Adresse      : ${site}/admin/connexion
    Email        : ${access.admin.email}
    Mot de passe : ${access.admin.password}

  Client fictif « ${access.clientName} »
    Adresse      : ${site}/espace-client/connexion
    Email        : ${access.client.email}
    Mot de passe : ${access.client.password}

  Si la page affiche « Bientôt disponible », l'espace client est encore fermé sur ce site : ce second compte
  ne servira qu'après son ouverture.

Pour tout fermer avant cette date : pnpm audit:revoke
`);
}

async function run() {
  try {
    await main();
  } catch (error) {
    // Database errors can embed submitted values: only our own messages are printed in full.
    console.error(error instanceof DomainError ? error.message : `Échec (${error instanceof Error ? error.name : "inconnu"}).${process.argv[2] === "create" ? " Aucun accès n'a été ouvert." : " Les accès sont peut-être encore ouverts : recommencez."}`);
    process.exitCode = 1;
  } finally {
    await closeEnqueuer();
    await getPrisma().$disconnect();
  }
}
void run();
