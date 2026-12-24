import { afterEach, describe, expect, it, vi } from "vitest";

async function loadPolicy() {
  vi.resetModules();
  return (await import("../src/lib/auth/two-factor-policy")).REQUIRE_ADMIN_TWO_FACTOR;
}

describe("client portal flag", () => {
  afterEach(() => vi.unstubAllEnvs());

  const load = async (value: string) => {
    vi.stubEnv("NEXT_PUBLIC_CLIENT_PORTAL_ENABLED", value);
    vi.resetModules();
    return import("../src/lib/client-portal");
  };

  it("is open unless CLIENT_PORTAL_ENABLED=false", async () => {
    expect((await load("")).CLIENT_PORTAL_ENABLED).toBe(true);
    expect((await load("false")).CLIENT_PORTAL_ENABLED).toBe(false);
  });

  it("closed: the server refuses client data before reading any session", async () => {
    await load("false");
    const { requireClient } = await import("../src/server/auth/guards");
    await expect(requireClient()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("closed: the assistant offers no link to it", async () => {
    await load("false");
    const { answerFor } = await import("../src/lib/content/chat-kb");
    const site = { address: "", phone: null, email: null, voice: "je", formulas: [], hasBlog: false, waLink: null } as unknown as Parameters<typeof answerFor>[1];
    expect(JSON.stringify(answerFor("espace client", site))).not.toContain("/espace-client");
  });
});

describe("two-factor policy", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is mandatory by default", async () => {
    vi.stubEnv("NEXT_PUBLIC_REQUIRE_ADMIN_2FA", "");
    expect(await loadPolicy()).toBe(true);
  });

  it("becomes optional only with REQUIRE_ADMIN_2FA=false", async () => {
    vi.stubEnv("NEXT_PUBLIC_REQUIRE_ADMIN_2FA", "false");
    expect(await loadPolicy()).toBe(false);
  });
});
