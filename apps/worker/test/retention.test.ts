import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { ANONYMIZED_NAME } from "@manga/db/privacy";
import { runPurgeLostProspects } from "../src/jobs/retention";
import { db, makeDeps, resetDatabase, shutdown } from "./helpers";

const NOW = new Date("2026-12-24T03:15:00Z");
const monthsAgo = (n: number) => new Date(Date.UTC(2026, 11 - n, 10));
const deps = () => makeDeps({ now: () => NOW }).deps;

beforeEach(resetDatabase);
afterAll(shutdown);

const choose = (months: number | null) => db().setting.create({ data: { key: "cabinet", value: { lostProspectRetentionMonths: months } } });

async function lost(name: string, updatedAt: Date, status: "PERDU" | "NOUVEAU" | "CLIENT" = "PERDU") {
  return db().prospect.create({ data: { companyName: name, companyNameNorm: name.toLowerCase(), contactName: "Awa", email: `${name.toLowerCase()}@example.com`, phone: "+2250701020304", notes: "note", sector: "BTP", source: "MANUEL", status, updatedAt } });
}
const names = async () => (await db().prospect.findMany({ orderBy: { id: "asc" } })).map((p) => p.companyName).sort();

describe("prospects.purge-lost", () => {
  it("erases nothing until the consultant chooses a period", async () => {
    await lost("Ancien", monthsAgo(60));
    expect(await runPurgeLostProspects(deps())).toEqual({ purged: 0 });
    await choose(null);
    expect(await runPurgeLostProspects(deps())).toEqual({ purged: 0 });
    expect(await names()).toEqual(["Ancien"]);
  });

  it("anonymizes only the lost prospects past the period, once, and records it", async () => {
    await choose(12);
    const old = await lost("Ancien", monthsAgo(13));
    await lost("Recent", monthsAgo(11));
    await lost("Ouvert", monthsAgo(40), "NOUVEAU");
    const contacted = await lost("Recontacte", monthsAgo(13));
    await db().interaction.create({ data: { prospectId: contacted.id, type: "APPEL", summary: "Appel", occurredAt: monthsAgo(2), createdBy: "u1" } });
    const converted = await lost("Facture", monthsAgo(40));
    await db().client.create({ data: { prospectId: converted.id, legalName: "Facture SARL" } });

    expect(await runPurgeLostProspects(deps())).toEqual({ purged: 1 });
    expect(await db().prospect.findUniqueOrThrow({ where: { id: old.id } })).toMatchObject({ companyName: ANONYMIZED_NAME, contactName: null, email: null, phone: null, notes: null, deletedAt: NOW });
    expect(await names()).toEqual([ANONYMIZED_NAME, "Facture", "Ouvert", "Recent", "Recontacte"].sort());
    const [entry, ...others] = await db().auditLog.findMany();
    expect(others).toHaveLength(0);
    expect(entry).toMatchObject({ action: "privacy.retention-expired", entityId: old.id, actorId: null });
    expect(JSON.stringify(entry.diff)).not.toContain("example.com");

    expect(await runPurgeLostProspects(deps())).toEqual({ purged: 0 });
  });
});
