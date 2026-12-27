import { test } from "node:test";
import assert from "node:assert/strict";
import { MongoMemoryReplSet } from "mongodb-memory-server-core";
import {
  connect,
  read,
  reserve,
  remove,
  saveCatalog,
  unavailable,
} from "../lib/store";
import { local, requestSchema, editSchema } from "../lib/model";

const data = editSchema.parse({
  packageId: "axio-hire",
  revision: 0,
  version: 0,
  status: "Pending",
  date: local(Date.now() + 86400000 * 2).slice(0, 10),
  time: "09:00",
  name: "Test",
  phone: "0712345678",
  email: "test@example.com",
  pickup: "Hotel",
});
test("guest validation strips admin fields and rejects invalid times and contacts", () => {
  assert.ok(!("status" in requestSchema.parse(data)));
  for (const invalid of [
    { date: "2001-01-01" },
    { time: "25:15" },
    { email: "bad" },
    { phone: "---------" },
    { packageId: { $ne: null } },
  ])
    assert.equal(
      requestSchema.safeParse({ ...data, ...invalid }).success,
      false,
    );
});
test("a pending request holds the entire vehicle, including other packages", async (t) => {
  const mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  process.env.MONGODB_URI = mongo.getUri("test");
  t.after(async () => {
    await (await connect()).client.close();
    await mongo.stop();
  });
  const c = await read();
  const results = await Promise.allSettled(
    Array.from({ length: 6 }, () => reserve(data)),
  );
  const success = results.filter((r) => r.status === "fulfilled");
  assert.equal(success.length, 1);
  const { id } = success[0].value;
  const busy = await unavailable({ ...data, category: "All" });
  assert.deepEqual(busy.busy.sort(), ["axio-hire", "axio-tour"]);
  await assert.rejects(
    reserve({ ...data, packageId: "axio-tour", time: "13:59" }),
    /already reserved/,
  );
  const adjacent = await reserve({ ...data, time: "14:00" });
  await remove(adjacent.id, 1);
  const price = c.packages.find((p) => p.id === "axio-hire")!.price;
  c.packages.find((p) => p.id === "axio-hire")!.price = 999;
  await saveCatalog(c);
  await assert.rejects(saveCatalog(c), /changed/);
  const edit = { ...data, id, version: 1, revision: 1 };
  await reserve({ ...edit, status: "Confirmed" }, true);
  assert.equal(
    (await (await connect()).bookings.findOne({ _id: id }))?.offer.price,
    price,
  );
  await assert.rejects(remove(id, 1), /changed/);
  await reserve({ ...edit, status: "Rejected", version: 2 }, true);
  assert.equal(
    (await unavailable({ ...data, category: "All" })).busy.length,
    0,
  );
  await reserve({ ...data, revision: 1 });
});
