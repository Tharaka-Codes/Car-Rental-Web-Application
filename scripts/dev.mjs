import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import { parseEnv } from "node:util";
import { readFileSync } from "node:fs";
import { MongoClient } from "mongodb";

const require = createRequire(import.meta.url);
const env = existsSync(".env.local")
  ? parseEnv(readFileSync(".env.local", "utf8"))
  : {};
const uri = process.env.MONGODB_URI ?? env.MONGODB_URI;
let local;
if (uri === "mongodb://127.0.0.1:27027/rentals?replicaSet=testset") {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 800 });
  try {
    await client.db().command({ ping: 1 });
  } catch {
    const { start } = await import("./local-db.mjs");
    local = await start();
  } finally {
    await client.close();
  }
}
const next = spawn(
  process.execPath,
  [require.resolve("next/dist/bin/next"), "dev", ...process.argv.slice(2)],
  { stdio: "inherit" },
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, () => next.kill(signal));
next.on("exit", async (code) => {
  await local?.stop({ doCleanup: false });
  process.exitCode = code ?? 0;
});
