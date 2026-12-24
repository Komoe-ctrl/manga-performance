-- Temporary access for an external auditor (audit 2, lot 4): read-only role, always with an end date.
ALTER TYPE "Role" ADD VALUE 'ADMIN_AUDIT';

ALTER TABLE "User" ADD COLUMN "accessExpiresAt" TIMESTAMPTZ(3);

-- Compared as text: a value added to an enum cannot be used as such in the transaction that adds it.
-- Whatever the code does, an audit account without an end date, or open for more than 7 days, cannot exist.
ALTER TABLE "User" ADD CONSTRAINT "User_audit_access_limited"
  CHECK ("role"::text <> 'ADMIN_AUDIT' OR ("accessExpiresAt" IS NOT NULL AND "accessExpiresAt" <= "createdAt" + INTERVAL '7 days'));
