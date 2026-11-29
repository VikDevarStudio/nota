import { expect, test } from "vitest";
import { isRecent, lastSignIn, REAUTH_MS } from "./reauth";

test("uses the newest sign-in method timestamp", () => {
  expect(lastSignIn([{ method: "password", timestamp: 100 }, { method: "otp", timestamp: 250 }])).toBe(250_000);
  expect(lastSignIn(undefined)).toBe(0);
});

test("only a sign-in inside the window counts as recent", () => {
  const now = 1_000_000_000_000;
  expect(isRecent(now - 60_000, now)).toBe(true);
  expect(isRecent(now - REAUTH_MS - 1, now)).toBe(false);
  expect(isRecent(lastSignIn(undefined), now)).toBe(false); // no amr claim = not recent
});
