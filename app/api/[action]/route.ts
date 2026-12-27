import { preview } from "@/lib/preview";
import { z } from "zod";
import sharp from "sharp";
import {
  authenticated,
  changePassword,
  body,
  limit,
  logout,
  signIn,
} from "@/lib/security";
import {
  connect,
  Problem,
  read,
  remove,
  reserve,
  saveCatalog,
  unavailable,
} from "@/lib/store";
import {
  catalogSchema,
  changePasswordSchema,
  editSchema,
  id,
  login,
  requestSchema,
  searchSchema,
} from "@/lib/model";

async function handle(req: Request, action: string) {
  const origin = req.headers.get("origin");
  if (
    !origin ||
    (origin !== new URL(process.env.SITE_URL!).origin &&
      origin !== preview?.origin)
  )
    throw new Problem("Invalid origin.", 403);
  if (
    !["login", "availability", "reserve"].includes(action) &&
    !(await authenticated())
  )
    throw new Problem("Sign in again.", 401);
  if (action === "upload") {
    await limit(req, action, 100);
    const data = await body(req, 5000000);
    const image = sharp(data, { limitInputPixels: 24000000 });
    const info = await image.metadata().catch(() => null);
    if (
      !info ||
      !["jpeg", "png", "webp"].includes(info.format) ||
      info.width * info.height > 24000000
    )
      throw new Problem("Use JPG, PNG or WebP up to 24 megapixels.", 400);
    const photo = await image
      .rotate()
      .resize({ width: 2048, withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer()
      .catch(() => null);
    if (!photo) throw new Problem("Use a valid JPG, PNG or WebP photo.", 400);
    const { insertedId } = await (
      await connect()
    ).db
      .collection("photos")
      .insertOne({ photo, expires: new Date(Date.now() + 86400000) });
    return { image: "/api/photo/" + insertedId };
  }
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json")
    throw new Problem("Use JSON.", 415);
  const input = JSON.parse(
    (await body(req, action === "save" ? 1048576 : 4096)).toString(),
  );
  switch (action) {
    case "login":
      await limit(req, action, 10);
      return signIn(login.parse(input).password);
    case "change-password": {
      await limit(req, action, 5);
      const data = changePasswordSchema.parse(input);
      return changePassword(data.currentPassword, data.newPassword);
    }
    case "logout":
      return logout();
    case "availability":
      await limit(req, action, 600);
      return unavailable(searchSchema.parse(input));
    case "reserve":
      await limit(req, action, 30);
      return reserve({
        ...requestSchema.parse(input),
        status: "Pending",
        version: 0,
      });
    case "save":
      return saveCatalog(catalogSchema.parse(input));
    case "catalog":
      return read();
    case "edit":
      return reserve(editSchema.parse(input), true);
    case "delete": {
      const data = z.object({ id, version: z.int() }).parse(input);
      return remove(data.id, data.version);
    }
    case "list": {
      const { page, status } = z
        .object({
          page: z.int().min(1).max(100000),
          status: z.enum(["All", ...editSchema.shape.status.options]),
        })
        .parse(input);
      const { bookings } = await connect();
      const filter = status === "All" ? {} : { status };
      const [rows, total, pending, confirmed] = await Promise.all([
        bookings
          .find(filter, { projection: { _id: 0 } })
          .sort({ created: -1 })
          .skip((page - 1) * 8)
          .limit(8)
          .toArray(),
        bookings.countDocuments(filter),
        bookings.countDocuments({ status: "Pending" }),
        bookings.countDocuments({ status: "Confirmed" }),
      ]);
      return { rows, total, pending, confirmed };
    }
    default:
      throw new Problem("Unknown request.", 404);
  }
}
export async function POST(req: Request, ctx: RouteContext<"/api/[action]">) {
  try {
    return Response.json(await handle(req, (await ctx.params).action), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (e) {
    const error =
      e instanceof Problem
        ? e
        : e instanceof z.ZodError
          ? new Problem(e.issues[0].message, 400)
          : e instanceof SyntaxError
            ? new Problem("Invalid JSON.", 400)
            : new Problem("Service unavailable. Please try again.", 503);
    if (error.status === 503)
      console.error(
        "Rental API error",
        e instanceof Error ? e.name : "unknown",
      );
    return Response.json({ error: error.message }, { status: error.status });
  }
}
