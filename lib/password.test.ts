import { describe, expect, it } from "vitest";
import { strongPassword } from "./password";

describe("strongPassword", () => {
  it("accepts upper + lower + digit + symbol, 8+", () => {
    expect(strongPassword.safeParse("Nota-2026").success).toBe(true);
  });
  it("rejects missing pieces", () => {
    for (const bad of ["nota-2026", "NOTA-2026", "Nota-abcd", "Nota2026", "Nt-1"]) {
      expect(strongPassword.safeParse(bad).success).toBe(false);
    }
  });
});
