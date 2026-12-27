import { start } from "./local-db.mjs";
const db = await start();
console.log(db.getUri("rentals"));
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, async () => {
    await db.stop({ doCleanup: false });
    process.exit();
  });
