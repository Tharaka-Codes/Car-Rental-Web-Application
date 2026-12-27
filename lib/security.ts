import { cookies } from "next/headers";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { connect, Problem } from "./store";

const digest = (key: string, secret: string) =>
  createHash("sha256")
    .update(key + secret)
    .digest("hex");

async function credentials() {
  const { db } = await connect();
  const accounts = db.collection<{ _id: string; hash: string }>(
    "adminCredentials",
  );
  const existing = await accounts.findOne({ _id: "admin" });
  if (existing) return { accounts, hash: existing.hash };
  const initial = process.env.ADMIN_HASH;
  if (!initial) throw new Problem("Admin access is not configured.", 503);
  const user = await accounts.findOneAndUpdate(
    { _id: "admin" },
    { $setOnInsert: { hash: initial } },
    { upsert: true, returnDocument: "after" },
  );
  return { accounts, hash: user!.hash };
}

// Bind each session to the password hash used at sign-in. Rotation invalidates
// all outstanding sessions, even if a concurrent sign-in finishes later.
async function sessionId() {
  const key = (await cookies()).get("rental_session")?.value;
  if (!key || !/^[0-9a-f]{64}$/.test(key)) return;
  return digest(key, (await credentials()).hash);
}
export async function authenticated() {
  const id = await sessionId();
  if (!id) return false;
  const { tokens } = await connect();
  return !!(await tokens.findOne({ _id: id, expires: { $gt: new Date() } }));
}
export async function logout() {
  const id = await sessionId();
  if (id) await (await connect()).tokens.deleteOne({ _id: id });
  (await cookies()).delete("rental_session");
  return { ok: true };
}
function derive(password: string, salt: string, p: number) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(
      password,
      salt,
      64,
      { N: 32768, r: 8, p, maxmem: 67108864 },
      (err, key) => (err ? reject(err) : resolve(key)),
    ),
  );
}
async function matches(password: string, stored: string) {
  const [salt, hash, version] = stored.split(":");
  if (!/^[a-f0-9]{32}$/.test(salt) || !/^[a-f0-9]{128}$/.test(hash))
    throw new Problem("Admin access is not configured.", 503);
  const result = await derive(password, salt, version === "v2" ? 3 : 1);
  return timingSafeEqual(result, Buffer.from(hash, "hex"));
}
export async function changePassword(current: string, next: string) {
  const { accounts, hash } = await credentials();
  if (!(await matches(current, hash)))
    throw new Problem("Current password is incorrect.", 400);
  const salt = randomBytes(16).toString("hex");
  const result = await derive(next, salt, 3);
  const update = await accounts.updateOne(
    { _id: "admin", hash },
    { $set: { hash: salt + ":" + result.toString("hex") + ":v2" } },
  );
  if (!update.matchedCount) throw new Problem("Sign in again.", 401);
  const jar = await cookies();
  jar.delete("rental_session");
  return { ok: true };
}
export async function signIn(password: string) {
  const { hash } = await credentials();
  if (!(await matches(password, hash)))
    throw new Problem("Incorrect password.", 401);
  const key = randomBytes(32).toString("hex");
  const { tokens } = await connect();
  await tokens.insertOne({
    _id: digest(key, hash),
    expires: new Date(Date.now() + 28800000),
  });
  const jar = await cookies();
  jar.set("rental_session", key, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 28800,
  });
  return { ok: true };
}
export async function limit(req: Request, action: string, max: number) {
  const ip =
    process.env.TRUST_PROXY === "true"
      ? req.headers.get("x-real-ip")
      : "shared";
  const _id = digest(
    [action, ip, Math.floor(Date.now() / 600000)].join("/"),
    "rate-limit",
  );
  const row = await (
    await connect()
  ).tokens.findOneAndUpdate(
    { _id },
    {
      $inc: { count: 1 },
      $setOnInsert: { expires: new Date(Date.now() + 1200000) },
    },
    { upsert: true, returnDocument: "after" },
  );
  if ((row?.count ?? 0) > max)
    throw new Problem("Too many attempts. Please wait a few minutes.", 429);
}
export async function body(req: Request, max = 1024 * 1024) {
  if (Number(req.headers.get("content-length")) > max)
    throw new Problem("File too large.", 413);
  const reader = req.body?.getReader();
  if (!reader) throw new Problem("Missing data.", 400);
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) {
      await reader.cancel();
      throw new Problem("Request too large.", 413);
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}
