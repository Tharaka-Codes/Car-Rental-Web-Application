import { MongoClient, ObjectId, type ClientSession } from "mongodb";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { demo } from "./seed";
import {
  type Booking,
  type Catalog,
  editSchema,
  when,
  searchSchema,
  future,
} from "./model";
export class Problem extends Error {
  constructor(
    message: string,
    public status = 409,
  ) {
    super(message);
  }
}
const pool = globalThis as typeof globalThis & {
  rentalClient?: MongoClient;
  rentalInit?: Promise<void>;
};
export async function connect() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Set MONGODB_URI");
  const client = (pool.rentalClient ??= new MongoClient(uri, {
    serverSelectionTimeoutMS: 4000,
  }));
  const db = client.db();
  const catalog = db.collection<{ _id: string; data: Catalog; lock: number }>(
    "catalog",
  );
  const bookings = db.collection<Booking & { _id: string }>("reservations");
  const tokens = db.collection<{ _id: string; expires: Date; count?: number }>(
    "tokens",
  );
  pool.rentalInit ??= Promise.all([
    catalog.updateOne(
      { _id: "site" },
      { $setOnInsert: { data: demo, lock: 0 } },
      { upsert: true },
    ),
    bookings.createIndex({ "offer.vehicle": 1, start: 1, end: 1, status: 1 }),
    bookings.createIndex({ created: -1 }),
    db
      .collection("photos")
      .createIndex({ expires: 1 }, { expireAfterSeconds: 0 }),
    tokens.createIndex({ expires: 1 }, { expireAfterSeconds: 0 }),
  ])
    .then(() => {})
    .catch((e) => {
      delete pool.rentalInit;
      throw e;
    });
  await pool.rentalInit;
  return { client, db, catalog, bookings, tokens };
}
export async function read() {
  const { catalog } = await connect();
  return (await catalog.findOne({ _id: "site" }))!.data;
}
const active = { $in: ["Pending", "Confirmed"] as Booking["status"][] };
export async function unavailable(query: z.infer<typeof searchSchema>) {
  const { bookings } = await connect();
  const c = await read();
  const start = when(query.date, query.time);
  const busy = await bookings
    .find(
      {
        status: active,
        start: { $lt: start + 720 * 3600000 },
        end: { $gt: start },
      },
      { projection: { "offer.vehicle": 1, start: 1 } },
    )
    .toArray();
  return {
    revision: c.revision,
    busy: c.packages
      .filter((p) =>
        busy.some(
          (b) =>
            b.offer.vehicle === p.vehicle &&
            b.start < start + p.hours * 3600000,
        ),
      )
      .map((p) => p.id),
  };
}
// Every schedule or catalog write touches the same document first. Competing
// transactions retry with a fresh snapshot before checking for overlaps.
async function write<T>(
  fn: (
    c: Catalog,
    s: ClientSession,
    store: Awaited<ReturnType<typeof connect>>,
  ) => Promise<T>,
) {
  const store = await connect();
  return store.client.withSession((s) =>
    s.withTransaction(
      async () => {
        const row = await store.catalog.findOneAndUpdate(
          { _id: "site" },
          { $inc: { lock: 1 } },
          { session: s, returnDocument: "after" },
        );
        return fn(row!.data, s, store);
      },
      { readConcern: { level: "snapshot" }, writeConcern: { w: "majority" } },
    ),
  );
}
const stale = () =>
  new Problem("Details have changed. Refresh the page and try again.");
function uploadedPhotos(c: Catalog) {
  return new Set(
    [
      c.settings.hero,
      ...c.gallery.map((v) => v.image),
      ...c.vehicles.map((v) => v.image),
    ]
      .filter((v) => v.startsWith("/api/photo/"))
      .map((v) => v.slice(-24)),
  );
}
export function saveCatalog(data: Catalog) {
  return write(async (c, session, { db, catalog, bookings }) => {
    if (c.revision !== data.revision) throw stale();
    const removed = c.vehicles.filter(
      (v) => !data.vehicles.some((n) => n.id === v.id),
    );
    if (
      removed.length &&
      (await bookings.findOne(
        {
          "offer.vehicle": { $in: removed.map((v) => v.id) },
          status: active,
          end: { $gt: Date.now() },
        },
        { session },
      ))
    )
      throw new Problem(
        "This vehicle has upcoming bookings. Hide it or cancel them first.",
      );
    const before = uploadedPhotos(c),
      after = uploadedPhotos(data);
    const added = [...after]
      .filter((id) => !before.has(id))
      .map((id) => new ObjectId(id));
    const unused = [...before]
      .filter((id) => !after.has(id))
      .map((id) => new ObjectId(id));
    const photos = db.collection("photos");
    if (added.length) {
      const result = await photos.updateMany(
        { _id: { $in: added } },
        { $unset: { expires: "" } },
        { session },
      );
      if (result.matchedCount !== added.length)
        throw new Problem("Photo expired. Upload it again.");
    }
    if (unused.length)
      await photos.deleteMany({ _id: { $in: unused } }, { session });
    await catalog.updateOne(
      { _id: "site" },
      { $set: { data: { ...data, revision: c.revision + 1 } } },
      { session },
    );
    return { ok: true };
  });
}
export function reserve(input: z.infer<typeof editSchema>, admin = false) {
  return write(async (c, session, { bookings }) => {
    if (input.revision !== c.revision) throw stale();
    const old = input.id
      ? await bookings.findOne({ _id: input.id }, { session })
      : null;
    if (input.id && (!old || old.version !== input.version)) throw stale();
    const start = when(input.date, input.time);
    const keep =
      old && old.packageId === input.packageId && old.start === start;
    const offer = keep
      ? old.offer
      : c.packages.find((p) => p.id === input.packageId);
    const vehicle = c.vehicles.find((v) => v.id === offer?.vehicle);
    if (
      !offer ||
      (!keep && (!vehicle || (!admin && vehicle.visibility !== "Listed")))
    )
      throw stale();
    const end = start + offer.hours * 3600000;
    if (active.$in.includes(input.status)) {
      if (!vehicle && (!old || !active.$in.includes(old.status)))
        throw new Problem("Select an existing vehicle.");
      if ((!keep || !active.$in.includes(old.status)) && !future(input))
        throw new Problem("Choose a future date and time.");
      if (
        await bookings.findOne(
          {
            _id: { $ne: input.id ?? "" },
            status: active,
            "offer.vehicle": offer.vehicle,
            start: { $lt: end },
            end: { $gt: start },
          },
          { session },
        )
      )
        throw new Problem(
          "This vehicle is already reserved for that time. Pick another time or vehicle.",
        );
    }
    const id = input.id ?? randomUUID();
    const row = {
      ...input,
      id,
      version: input.version + 1,
      created: old?.created ?? Date.now(),
      start,
      end,
      offer,
      car: keep ? old.car : vehicle!.name,
    };
    await bookings.replaceOne({ _id: id }, row, { session, upsert: true });
    return { id };
  });
}
export function remove(id: string, version: number) {
  return write(async (_, session, { bookings }) => {
    if (
      !(await bookings.deleteOne({ _id: id, version }, { session }))
        .deletedCount
    )
      throw stale();
    return { ok: true };
  });
}
