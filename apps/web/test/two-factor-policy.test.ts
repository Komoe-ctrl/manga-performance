import { afterEach, describe, expect, it, vi } from "vitest";

async function loadPolicy() {
  vi.resetModules();
  return (await import("../src/lib/auth/two-factor-policy")).REQUIRE_ADMIN_TWO_FACTOR;
}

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
