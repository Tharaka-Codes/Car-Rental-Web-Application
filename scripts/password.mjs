import { randomBytes, scryptSync } from "node:crypto";
import { existsSync, readFileSync, writeFileSync, chmodSync } from "node:fs";
const password = randomBytes(18).toString("base64url");
const salt = randomBytes(16).toString("hex");
const hash = scryptSync(password, salt, 64, {
  N: 32768,
  p: 3,
  maxmem: 67108864,
}).toString("hex");
const encoded = salt + ":" + hash + ":v2";
if (process.argv.includes("--reset")) {
  if (!process.env.MONGODB_URI)
    throw Error("Set MONGODB_URI for the admin account to reset.");
  const { MongoClient } = await import("mongodb");
  const client = new MongoClient(process.env.MONGODB_URI);
  try {
    const result = await client
      .db()
      .collection("adminCredentials")
      .updateOne({ _id: "admin" }, { $set: { hash: encoded } });
    if (!result.matchedCount)
      throw Error("No initialized admin account in this database.");
  } finally {
    await client.close();
  }
} else {
  const file = ".env.local";
  const original = existsSync(file) ? readFileSync(file, "utf8") : "";
  const updated = original
    .split("\n")
    .filter((line) => !line.startsWith("ADMIN_HASH="))
    .join("\n");
  writeFileSync(file, updated.trimEnd() + "\nADMIN_HASH=" + encoded + "\n", {
    mode: 0o600,
  });
  chmodSync(file, 0o600);
}
console.log(password);
