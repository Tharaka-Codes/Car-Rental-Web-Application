import { test, expect } from "@playwright/test";
import { randomBytes, scryptSync } from "node:crypto";
import { spawn } from "node:child_process";
import { MongoMemoryReplSet } from "mongodb-memory-server-core";

// Always run password changes against an isolated production build and database.
test("password rotation revokes both sessions and disables the initial password", async ({
  page,
  request,
}) => {
  test.setTimeout(60000);
  const old = randomBytes(18).toString("hex"),
    next = randomBytes(18).toString("hex");
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(old, salt, 64, {
    N: 32768,
    maxmem: 67108864,
  }).toString("hex");
  const mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  const url = "http://127.0.0.1:3197";
  const server = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      "3197",
    ],
    {
      env: {
        ...process.env,
        SITE_URL: url,
        ADMIN_HASH: salt + ":" + hash,
        MONGODB_URI: mongo.getUri("rotation"),
      },
    },
  );
  try {
    await new Promise<void>((resolve, reject) => {
      server.stdout.on("data", (data) => {
        if (data.toString().includes("Ready in")) resolve();
      });
      server.once("exit", () => reject(Error("Test server failed to start")));
    });
    const post = (action: string, data: object) =>
      request.post(url + "/api/" + action, { headers: { Origin: url }, data });
    const values = {
      currentPassword: old,
      newPassword: next,
      confirmPassword: next,
    };
    expect((await post("change-password", values)).status()).toBe(401);
    expect((await post("login", { password: old })).status()).toBe(200);
    expect(
      (
        await post("change-password", { ...values, confirmPassword: old })
      ).status(),
    ).toBe(400);
    expect(
      (
        await post("change-password", { ...values, currentPassword: old + "x" })
      ).status(),
    ).toBe(400);
    await page.goto(url + "/admin", { waitUntil: "networkidle" });
    await page.getByLabel("Password", { exact: true }).fill(old);
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.getByRole("button", { name: "Security" }).click();
    await page.getByLabel("Current password").fill(old);
    await page.getByLabel("New password", { exact: true }).fill(next);
    await page.getByLabel("Confirm new password").fill(next);
    await page.getByRole("button", { name: "Change password" }).click();
    await expect(
      page.getByText("Password changed.", { exact: false }),
    ).toBeVisible();
    expect((await post("catalog", {})).status()).toBe(401);
    expect((await post("login", { password: old })).status()).toBe(401);
    expect((await post("login", { password: next })).status()).toBe(200);
  } finally {
    server.kill();
    await mongo.stop();
  }
});
