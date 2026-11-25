import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { mapStatus, verifyNotificationSignature } = await import("./midtrans");

describe("mapStatus", () => {
  it("maps Midtrans statuses to Nota payment statuses", () => {
    expect(mapStatus(null)).toBe("belum_bayar");
    expect(mapStatus({ status_code: "201", transaction_status: "pending" })).toBe("belum_bayar");
    expect(mapStatus({ status_code: "200", transaction_status: "settlement" })).toBe("lunas");
    expect(mapStatus({ status_code: "200", transaction_status: "capture", fraud_status: "accept" })).toBe("lunas");
    expect(mapStatus({ status_code: "200", transaction_status: "capture", fraud_status: "challenge" })).toBe("belum_bayar");
    expect(mapStatus({ status_code: "407", transaction_status: "expire" })).toBe("kedaluwarsa");
    expect(mapStatus({ status_code: "202", transaction_status: "deny" })).toBe("gagal");
    expect(mapStatus({ status_code: "200", transaction_status: "cancel" })).toBe("gagal");
  });
});

describe("verifyNotificationSignature", () => {
  it("accepts a correct signature and rejects a tampered one", () => {
    process.env.MIDTRANS_SERVER_KEY = "SB-Mid-server-test";
    const n = { order_id: "abc", status_code: "200", gross_amount: "36000.00" };
    const signature_key = createHash("sha512").update(`abc20036000.00SB-Mid-server-test`).digest("hex");
    expect(verifyNotificationSignature({ ...n, signature_key })).toBe(true);
    expect(verifyNotificationSignature({ ...n, gross_amount: "1.00", signature_key })).toBe(false);
    expect(verifyNotificationSignature({ ...n, signature_key: "00" })).toBe(false);
  });
});
