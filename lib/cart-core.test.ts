import { describe, expect, it } from "vitest";
import { cartCount, cartTotal, type Cart } from "./cart-core";

const cart: Cart = {
  restaurant: { id: "r1", slug: "warung-bu-tini", name: "Warung Bu Tini" },
  lines: {
    n: { menuItemId: "n", name: "Nasi Ayam Penyet", price: 28000, qty: 3 },
    t: { menuItemId: "t", name: "Tempe Mendoan", price: 12000, qty: 2 },
    s: { menuItemId: "s", name: "Soto Ayam Lamongan", price: 24000, qty: 2 },
  },
  type: "dine_in",
  tableId: "t12",
  tableNumber: 12,
  note: "",
  pickupAt: null,
};

describe("cart totals", () => {
  it("matches the prototype scenario (3 Nasi + 2 Tempe + 2 Soto)", () => {
    expect(cartTotal(cart)).toBe(156000);
    expect(cartCount(cart)).toBe(7);
  });
  it("is zero for an empty or missing cart", () => {
    expect(cartTotal(null)).toBe(0);
    expect(cartCount({ ...cart, lines: {} })).toBe(0);
  });
});
