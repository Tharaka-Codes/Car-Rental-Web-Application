import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { MongoMemoryReplSet } from "mongodb-memory-server-core";
const dbPath = resolve(".cache/rental-db");
mkdirSync(dbPath, { recursive: true });
const db = await MongoMemoryReplSet.create({
  instanceOpts: [{ port: 27027, dbPath }],
  replSet: { count: 1, storageEngine: "wiredTiger" },
});
console.log(db.getUri("rentals"));
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, async () => {
    await db.stop({ doCleanup: false });
    process.exit();
  });
