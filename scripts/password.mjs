import { randomBytes, scryptSync } from "node:crypto";
import { existsSync, readFileSync, writeFileSync, chmodSync } from "node:fs";
const password = randomBytes(18).toString("base64url");
const salt = randomBytes(16).toString("hex");
const hash = scryptSync(password, salt, 64, {
  N: 32768,
  maxmem: 67108864,
}).toString("hex");
const file = ".env.local";
const original = existsSync(file) ? readFileSync(file, "utf8") : "";
const updated = original
  .split("\n")
  .filter((line) => !line.startsWith("ADMIN_HASH="))
  .join("\n");
writeFileSync(
  file,
  updated.trimEnd() + "\nADMIN_HASH=" + salt + ":" + hash + "\n",
  { mode: 0o600 },
);
chmodSync(file, 0o600);
console.log(password);
