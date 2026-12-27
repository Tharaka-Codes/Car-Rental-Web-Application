import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
const url =
  process.env.TEST_PORT === "3107"
    ? "http://localhost:3107"
    : "http://localhost:3000";
test("guest requests a hire and admin approves then removes the test record", async ({
  page,
}) => {
  test.setTimeout(60000);
  page.setDefaultTimeout(8000);
  page.on("pageerror", (e) => console.error(e.message));
  const name = "Test " + Date.now();
  await page.goto(url);
  await page.getByRole("heading", { name: "Explore our vehicles" }).waitFor();
  await page.waitForLoadState("networkidle");
  await page.locator('[name="category"]').selectOption("Hire");
  await page
    .locator('[name="date"]')
    .fill(new Date(Date.now() + 200 * 86400000).toISOString().slice(0, 10));
  await page.locator('[name="time"]').fill("10:00");
  await page.getByText("Find vehicles").click();
  await expect(page.getByText("Available vehicles")).toBeVisible();
  await page.getByText("View packages").first().click();
  const modal = page.getByRole("dialog");
  await modal.locator('[name="name"]').fill(name);
  await modal.locator('[name="phone"]').fill("0770000000");
  await modal.locator('[name="email"]').fill("test@example.com");
  await modal.locator('[name="pickup"]').fill("Test hotel");
  await modal.getByText("Request reservation").click();
  await expect(modal.getByText("Request received")).toBeVisible();
  const refresh = page.waitForResponse((response) =>
    response.url().endsWith("/api/availability"),
  );
  await modal.getByText("Done").click();
  expect((await refresh).status()).toBe(200);
  await page.goto(url + "/admin");
  await page.waitForLoadState("networkidle");
  await page
    .locator('[name="password"]')
    .fill(readFileSync(".env.admin.local", "utf8").trim());
  await page.getByRole("button", { name: "Sign in" }).click();
  const row = page.getByRole("row").filter({ hasText: name });
  await row.getByText("Approve").click();
  await expect(row.getByText("Confirmed")).toBeVisible();
  await row.getByText("View").click();
  await modal.getByText("Delete reservation").click();
  await modal.getByText("Confirm permanent deletion").click();
  await expect(row).toHaveCount(0);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.locator('[name="password"]')).toBeVisible();
});
test("admin adds, edits and deletes a photo", async ({ page }) => {
  page.setDefaultTimeout(8000);
  await page.goto(url + "/admin", { waitUntil: "networkidle" });
  await page
    .locator('[name="password"]')
    .fill(readFileSync(".env.admin.local", "utf8").trim());
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("button", { name: "Gallery" }).click();
  await page.getByText("Add photo").click();
  const modal = page.getByRole("dialog");
  const name = "Gallery " + Date.now();
  await modal.locator('[name="caption"]').fill(name);
  await modal.locator("#photo").setInputFiles("public/images/axio.webp");
  await expect(modal.getByAltText("Preview")).toBeVisible();
  await expect
    .poll(() =>
      modal
        .getByAltText("Preview")
        .evaluate((el) => (el as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  await modal.getByText("Save changes").click();
  const row = page.getByRole("row").filter({ hasText: name });
  await row.getByText("Edit").click();
  await modal.locator('[name="caption"]').fill(name + " updated");
  await modal.getByText("Save changes").click();
  await expect(row).toContainText("updated");
  await row.getByText("Edit").click();
  await modal.getByText("Delete photo").click();
  await modal.getByText("Confirm permanent deletion").click();
  await expect(row).toHaveCount(0);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.locator('[name="password"]')).toBeVisible();
});
test("public pages fit mobile and desktop widths", async ({ page }) => {
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 860 });
    for (const route of [
      "/",
      "/vehicles",
      "/about",
      "/gallery",
      "/faq",
      "/contact",
    ]) {
      const response = await page.goto(url + route);
      expect(response?.status()).toBe(200);
      await page.evaluate(() => document.fonts.ready);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        route + " at " + width,
      ).toBeLessThanOrEqual(width);
    }
  }
});
test("admin actions require a session and same-origin requests", async ({
  request,
}) => {
  const res = await request.post(url + "/api/list", {
    headers: { Origin: url },
    data: { page: 1, status: "All" },
  });
  expect(res.status()).toBe(401);
  const other = await request.post(url + "/api/reserve", {
    headers: { Origin: "https://example.org" },
    data: {},
  });
  expect(other.status()).toBe(403);
  const invalid = await request.post(url + "/api/reserve", {
    headers: { Origin: url },
    data: { price: 1, status: "Confirmed" },
  });
  expect(invalid.status()).toBe(400);
});
