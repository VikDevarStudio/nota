import { describe, expect, it } from "vitest";
import { formatJam, formatRupiah } from "./format";

describe("formatRupiah", () => {
  it("formats thousands with dots", () => {
    expect(formatRupiah(28000)).toBe("Rp 28.000");
    expect(formatRupiah(156000)).toBe("Rp 156.000");
    expect(formatRupiah(1250000)).toBe("Rp 1.250.000");
  });
  it("handles zero and negatives", () => {
    expect(formatRupiah(0)).toBe("Rp 0");
    expect(formatRupiah(-50000)).toBe("-Rp 50.000");
  });
});

describe("formatJam", () => {
  it("uses Jakarta time with a dot", () => {
    expect(formatJam("2026-11-17T05:21:00Z")).toBe("12.21");
  });
});
