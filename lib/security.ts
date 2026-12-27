import { cookies } from "next/headers";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { connect, Problem } from "./store";
const digest = (key: string) =>
  createHash("sha256")
    .update(key + (process.env.ADMIN_HASH ?? ""))
    .digest("hex");
export async function authenticated() {
  const key = (await cookies()).get("rental_session")?.value;
  return (
    !!key &&
    /^[0-9a-f]{64}$/.test(key) &&
    !!(await (
      await connect()
    ).tokens.findOne({ _id: digest(key), expires: { $gt: new Date() } }))
  );
}
export async function logout() {
  const jar = await cookies();
  const key = jar.get("rental_session")?.value;
  if (key && /^[0-9a-f]{64}$/.test(key))
    await (await connect()).tokens.deleteOne({ _id: digest(key) });
  jar.delete("rental_session");
  return { ok: true };
}
export async function signIn(password: string) {
  const [salt, hash] = (process.env.ADMIN_HASH ?? "").split(":");
  if (!salt || !hash) throw new Problem("Admin access is not configured.", 503);
  const result = await new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 64, { N: 32768, maxmem: 67108864 }, (err, key) =>
      err ? reject(err) : resolve(key),
    ),
  );
  if (!timingSafeEqual(result, Buffer.from(hash, "hex")))
    throw new Problem("Incorrect password.", 401);
  const key = randomBytes(32).toString("hex");
  await (
    await connect()
  ).tokens.insertOne({
    _id: digest(key),
    expires: new Date(Date.now() + 28800000),
  });
  (await cookies()).set("rental_session", key, {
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
  const _id = digest([action, ip, Math.floor(Date.now() / 600000)].join("/"));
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
