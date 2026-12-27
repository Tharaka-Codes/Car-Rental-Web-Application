import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { MongoMemoryReplSet } from "mongodb-memory-server-core";
export async function start() {
  const dbPath = resolve(".cache/rental-db");
  mkdirSync(dbPath, { recursive: true });
  return MongoMemoryReplSet.create({
    instanceOpts: [{ port: 27027, dbPath }],
    replSet: { count: 1, storageEngine: "wiredTiger" },
  });
}
