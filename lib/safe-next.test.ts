import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({}));
vi.mock("next/navigation", () => ({ redirect: () => {} }));
const { safeNext } = await import("./auth");

describe("safeNext", () => {
  it("keeps same-site paths", () => {
    expect(safeNext("/keranjang")).toBe("/keranjang");
    expect(safeNext("/owner/ringkasan?x=1")).toBe("/owner/ringkasan?x=1");
  });
  it("blocks open redirects", () => {
    for (const bad of ["//evil.com", "/\t/evil.com", "/\n/evil.com", "/\\evil.com", "https://evil.com", "evil.com", ""]) {
      expect(safeNext(bad)).toBeNull();
    }
  });
});
