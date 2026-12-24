import { createHash, randomBytes } from "node:crypto";
import ExcelJS from "exceljs";
import { AUDIT_ROLE, AUTH_POLICY } from "@manga/core";
import { newStorageKey } from "@manga/core/files";
import type { PrismaClient } from "@manga/db";
import { openPeriods } from "@manga/db/collection-jobs";
import type { CollectionActor } from "../collection/scope";
import { createSubmissionService, type SubmissionDeps } from "../collection/submission-service";
import { createTemplateService } from "../collection/template-service";
import { DomainError } from "../domain-error";
import { recordAudit } from "../repositories/audit";
import type { ObjectStorage } from "../storage/object-storage";
import { hashPassword } from "./password-hash";

/**
 * Temporary accounts for an external auditor (audit 2, lot 4): a read-only back-office account, and a client
 * account attached to a client made of fictitious data only. Used by `pnpm audit:accounts` and
 * `pnpm audit:revoke`; no route or Server Action may ever import this file (test/audit-accounts.test.ts).
 */
export interface AuditAccountsDeps {
  prisma: PrismaClient;
  storage: ObjectStorage;
  queue: SubmissionDeps["queue"];
  /** Sends a file the way a browser does: PUT on the presigned URL, with exactly these headers. */
  upload: (url: string, headers: Record<string, string>, bytes: Uint8Array) => Promise<void>;
  /** Signs the collection workbooks (TRACKING_HMAC_SECRET). */
  templateSecret: string;
  now?: () => Date;
}

export interface Credentials {
  email: string;
  password: string;
}
export interface AuditAccess {
  admin: Credentials;
  client: Credentials;
  clientName: string;
  expiresAt: Date;
}

const DAY = 24 * 60 * 60 * 1000;
const PDF = "application/pdf";
const CLIENT_NAME = "Société fictive de démonstration (audit)";
const FICTITIOUS = "Données fictives créées pour un audit. Aucune ne concerne une entreprise ou une personne réelle.";

/** End of access for `AAAA-MM-JJ`: the end of that day (Abidjan is on UTC), never beyond 7 days from now. */
export function parseExpiry(value: string | undefined, now: Date): Date {
  const start = value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00.000Z`) : null;
  if (!start || Number.isNaN(start.getTime()) || start.toISOString().slice(0, 10) !== value) {
    throw new DomainError("INVALID", "Indiquez la date de fin d'accès au format AAAA-MM-JJ.");
  }
  if (start.getTime() + DAY <= now.getTime()) throw new DomainError("INVALID", "La date de fin d'accès est déjà passée.");
  const limit = now.getTime() + AUTH_POLICY.auditAccessMaxMs;
  if (start.getTime() > limit) throw new DomainError("INVALID", "L'accès d'audit dure 7 jours au maximum : choisissez une date plus proche.");
  return new Date(Math.min(start.getTime() + DAY - 1, limit));
}

/** One page of plain text, built by hand: standard fonts, ASCII only. */
function fictitiousPdf(lines: string[]): Uint8Array {
  const text = lines.map((line, i) => `${i === 0 ? "" : "0 -24 Td "}(${line.replace(/[\\()]/g, "\\$&")}) Tj`).join("\n");
  const stream = `BT /F1 14 Tf 60 760 Td\n${text}\nET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((body, i) => {
    const at = pdf.length;
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return at;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new Uint8Array(Buffer.from(pdf, "latin1"));
}

/** Rows of the monthly hotel workbook: rooms, nights sold, revenue… The second hotel sold more nights than it has. */
const HOTELS = [
  { name: "Hôtel fictif Alpha", values: [40, 780, 45_000_000, 60_000_000, 25_000_000, 12_000_000] },
  { name: "Hôtel fictif Bêta", values: [40, 9_999, 45_000_000, 60_000_000, 25_000_000, 12_000_000] },
];

export function createAuditAccounts(deps: AuditAccountsDeps) {
  const { prisma, storage, queue, upload, templateSecret, now = () => new Date() } = deps;

  const newAccount = async (kind: "auditeur" | "client-fictif"): Promise<{ credentials: Credentials; passwordHash: string }> => {
    const password = randomBytes(18).toString("base64url");
    const email = `${kind}-${randomBytes(4).toString("hex")}@audit.invalid`;
    return { credentials: { email, password }, passwordHash: await hashPassword(password) };
  };

  /** Closes every temporary account and its sessions, and takes the fictitious client off the screens. */
  async function revoke(): Promise<{ accounts: number; sessions: number }> {
    return prisma.$transaction(async (tx) => {
      // Only accounts with an end date: a real one never has any.
      const users = await tx.user.findMany({ where: { accessExpiresAt: { not: null } }, select: { id: true, clientId: true, disabledAt: true } });
      const ids = users.map((u) => u.id);
      const at = now();
      const { count: sessions } = await tx.session.deleteMany({ where: { userId: { in: ids } } });
      const { count: accounts } = await tx.user.updateMany({ where: { id: { in: ids }, disabledAt: null }, data: { disabledAt: at } });

      const clientIds = users.flatMap((u) => (u.clientId ? [u.clientId] : []));
      const prospects = await tx.client.findMany({ where: { id: { in: clientIds } }, select: { prospectId: true } });
      await tx.collectionPlan.updateMany({ where: { entity: { clientId: { in: clientIds } } }, data: { active: false } });
      await tx.entity.updateMany({ where: { clientId: { in: clientIds } }, data: { active: false } });
      await tx.client.updateMany({ where: { id: { in: clientIds }, deletedAt: null }, data: { deletedAt: at } });
      await tx.prospect.updateMany({ where: { id: { in: prospects.map((p) => p.prospectId) }, deletedAt: null }, data: { deletedAt: at } });

      if (accounts || sessions) {
        await recordAudit(tx, { actorId: null, action: "audit.accounts.revoked", entity: "User", entityId: "audit", diff: { accounts, sessions } });
      }
      return { accounts, sessions };
    });
  }

  /** The same steps as a real client: template of the period, filled, sent, confirmed, then checked by the worker. */
  async function deposit(actor: CollectionActor, periodId: string, values: number[]) {
    const { buffer, filename } = await createTemplateService({ prisma, secret: templateSecret }).buildForPeriod(actor, periodId);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as unknown as ExcelJS.Buffer);
    const sheet = workbook.getWorksheet("Saisie_Mensuelle")!;
    values.forEach((value, i) => (sheet.getCell(2, i + 1).value = value));
    const bytes = new Uint8Array(await workbook.xlsx.writeBuffer());

    const submissions = createSubmissionService({ prisma, storage, queue, now });
    const ticket = await submissions.requestUpload(actor, periodId, { filename, sizeBytes: bytes.length });
    await upload(ticket.uploadUrl, ticket.headers, bytes);
    await submissions.confirmUpload(actor, periodId, { key: ticket.key, originalName: filename });
  }

  async function publishDocument(clientId: string) {
    const bytes = fictitiousPdf(["DOCUMENT FICTIF", "Exemple de livrable cree pour un audit.", "Il ne contient aucune donnee reelle."]);
    const key = newStorageKey(clientId, "pdf");
    await upload(await storage.presignUpload({ key, contentType: PDF, contentLength: bytes.length }), { "Content-Type": PDF }, bytes);
    await prisma.deliverable.create({
      data: { clientId, title: "Rapport fictif de démonstration", storageKey: key, mimeType: PDF, sizeBytes: bytes.length, checksum: createHash("sha256").update(bytes).digest("hex"), publishedAt: now(), publishedBy: "audit" },
    });
  }

  return {
    revoke,

    /** Opens both accounts until `expiresAt`, after closing those of an earlier audit. */
    async create(expiresAt: Date): Promise<AuditAccess> {
      const at = now();
      if (expiresAt <= at || expiresAt.getTime() - at.getTime() > AUTH_POLICY.auditAccessMaxMs) {
        throw new DomainError("INVALID", "L'accès d'audit dure 7 jours au maximum.");
      }
      await revoke();

      const [admin, portal] = await Promise.all([newAccount("auditeur"), newAccount("client-fictif")]);
      const lastMonths = new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth() - 2, 1));
      const temporary = { emailVerified: true, createdAt: at, accessExpiresAt: expiresAt };

      const { actor, clientId } = await prisma.$transaction(async (tx) => {
        const auditor = await tx.user.create({ data: { ...temporary, email: admin.credentials.email, name: "Auditeur externe", role: AUDIT_ROLE } });
        const prospect = await tx.prospect.create({
          data: { companyName: CLIENT_NAME, companyNameNorm: CLIENT_NAME.toLowerCase(), contactName: "Contact fictif", sector: "Hôtellerie", status: "CLIENT", source: "MANUEL", notes: FICTITIOUS, convertedAt: at },
        });
        const client = await tx.client.create({ data: { prospectId: prospect.id, legalName: CLIENT_NAME } });
        const user = await tx.user.create({
          data: { ...temporary, email: portal.credentials.email, name: "Contact fictif", role: "CLIENT_DIRECTION", clientId: client.id },
        });
        // Better Auth finds a password by the id of its user.
        await tx.account.createMany({
          data: [[auditor.id, admin.passwordHash], [user.id, portal.passwordHash]].map(([userId, password]) => ({ userId: userId!, accountId: userId!, providerId: "credential", password })),
        });
        for (const { name } of HOTELS) {
          await tx.entity.create({ data: { clientId: client.id, name, sector: "HOTELLERIE", plans: { create: { templateId: "hotel_mensuel", frequency: "MENSUELLE", startsOn: lastMonths } } } });
        }
        // Written directly: the usual path would send the consultant an email about a message nobody wrote.
        await tx.message.createMany({
          data: [
            { clientId: client.id, authorId: auditor.id, fromRole: "ADMIN", body: "Message fictif : votre rapport de démonstration est disponible dans vos livrables.", createdAt: new Date(at.getTime() - 60 * 60 * 1000) },
            { clientId: client.id, authorId: user.id, fromRole: "CLIENT_DIRECTION", body: "Message fictif : bien reçu, merci.", createdAt: at },
          ],
        });
        await recordAudit(tx, { actorId: null, action: "audit.accounts.created", entity: "User", entityId: auditor.id, diff: { clientId: client.id, expiresAt: expiresAt.toISOString() } });
        return { clientId: client.id, actor: { userId: user.id, role: "CLIENT_DIRECTION" as const, clientId: client.id } };
      });

      try {
        await publishDocument(clientId);
        // The daily job would open them tomorrow at 05:00.
        await openPeriods(prisma, new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate())));
        for (const { name, values } of HOTELS) {
          const oldest = await prisma.collectionPeriod.findFirstOrThrow({ where: { plan: { entity: { clientId, name } } }, orderBy: { periodStart: "asc" }, select: { id: true } });
          await deposit(actor, oldest.id, values);
        }
      } catch (error) {
        // Nobody has seen the passwords yet: leave nothing half open.
        await revoke();
        throw error;
      }
      return { admin: admin.credentials, client: portal.credentials, clientName: CLIENT_NAME, expiresAt };
    },
  };
}
