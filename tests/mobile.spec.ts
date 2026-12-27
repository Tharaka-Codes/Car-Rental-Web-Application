import { test, expect } from "@playwright/test";

test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});

test("touch opens the selected vehicle's packages before and after search", async ({
  page,
}) => {
  const url = process.env.DEV_PREVIEW_URL || "http://localhost:3000";
  if (process.env.DEV_PREVIEW_URL)
    await page.setExtraHTTPHeaders({ "ngrok-skip-browser-warning": "true" });
  test.setTimeout(90000);
  await page.goto(url + "/vehicles", { timeout: 60000 });
  const dialog = page.getByRole("dialog");
  const button = page.getByRole("button", { name: "View packages" }).first();
  await button.tap();
  await expect(dialog.getByLabel("Package", { exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Close" }).tap();
  await page.locator('[name="category"]').selectOption("Tour");
  const date = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  await page.locator('[name="date"]').fill(date);
  await page.locator('[name="time"]').fill("09:30");
  await page.getByRole("button", { name: "Find vehicles" }).tap();
  await expect(page.getByText("Available vehicles")).toBeVisible({
    timeout: 15000,
  });
  await button.tap();
  await expect(dialog.locator('[name="date"]')).toHaveValue(date);
  await expect(dialog.locator('[name="time"]')).toHaveValue("09:30");
  await expect(
    dialog.getByRole("button", { name: "Request reservation" }),
  ).toBeVisible();
});
