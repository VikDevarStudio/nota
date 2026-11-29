import { expect, test } from "@playwright/test";

test("sign-in form: required marks, submit waits for input, switching tabs starts empty", async ({ page }) => {
  await page.goto("/masuk");
  const submit = page.getByRole("button", { name: "Masuk", exact: true });
  await expect(page.getByText("*").first()).toBeVisible();
  await expect(submit).toBeDisabled();

  await page.getByLabel("Email").fill("budi@example.com");
  await page.getByLabel("Kata sandi").fill("rahasia");
  await page.getByRole("tab", { name: "Daftar" }).click();
  await expect(page.getByLabel("Email")).toHaveValue("");
  await expect(page.getByRole("button", { name: "Daftar", exact: true })).toBeDisabled();
});

test("accessibility statement is public and marked as a draft", async ({ page }) => {
  await page.goto("/legal/aksesibilitas");
  await expect(page.getByRole("heading", { name: "Pernyataan Aksesibilitas" })).toBeVisible();
  await expect(page.getByText("WCAG 2.2")).toBeVisible();
  await expect(page.getByText(/^Draf:/)).toBeVisible();
});
