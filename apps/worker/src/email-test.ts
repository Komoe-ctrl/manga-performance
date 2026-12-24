import { resolve } from "node:path";
import { getEnv } from "@manga/core";
import { createPrismaClient } from "@manga/db";
import { createEmailProvider } from "@manga/emails";
import { loadCabinet } from "./cabinet";

/** Sends one test message with the real settings: `pnpm --filter @manga/worker email:test someone@example.com` (docs/email-domaine.md). */
try {
  process.loadEnvFile(resolve(import.meta.dirname, "../../../.env"));
} catch {
  // Production: the variables come from the container.
}
const to = process.argv[2];
if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
  console.error("Usage : email:test adresse@exemple.com");
  process.exit(1);
}
const env = getEnv();
const prisma = createPrismaClient(env.DATABASE_URL);
const provider = createEmailProvider(env, { mailboxDirectory: resolve(import.meta.dirname, "../../../.dev-mailbox") });
const { email: replyTo } = await loadCabinet(prisma, env.CONTACT_EMAIL);
const text = "Message de test du site. S'il arrive hors des indésirables, l'envoi fonctionne. Répondez-y pour tester l'adresse de réponse.";
const { messageId } = await provider.send({ from: env.EMAIL_FROM_TRANSACTIONAL, to, ...(replyTo ? { replyTo } : {}), subject: "Test d'envoi du site", text, html: `<p>${text}</p>` });
console.log(`Envoyé par ${provider.name} (réponse à : ${replyTo || "aucune"}). Identifiant : ${messageId}`);
await prisma.$disconnect();
