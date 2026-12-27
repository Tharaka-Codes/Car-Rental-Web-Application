import { randomBytes, scryptSync } from "node:crypto";
import { appendFileSync } from "node:fs";
const password = randomBytes(18).toString("base64url");
const salt = randomBytes(16).toString("hex");
appendFileSync(
  ".env.local",
  "\nADMIN_HASH=" +
    salt +
    ":" +
    scryptSync(password, salt, 64, { N: 32768, maxmem: 67108864 }).toString(
      "hex",
    ) +
    "\n",
  { mode: 0o600 },
);
console.log(password);
