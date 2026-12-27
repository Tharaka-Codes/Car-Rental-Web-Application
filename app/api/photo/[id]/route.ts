import { ObjectId, Binary } from "mongodb";
import { connect } from "@/lib/store";
export async function GET(_: Request, ctx: RouteContext<"/api/photo/[id]">) {
  const { id } = await ctx.params;
  const row =
    ObjectId.isValid(id) &&
    (await (
      await connect()
    ).db
      .collection<{ photo: Binary }>("photos")
      .findOne({ _id: new ObjectId(id) }));
  return row
    ? new Response(new Uint8Array(row.photo.buffer), {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "public,max-age=31536000,immutable",
        },
      })
    : new Response(null, { status: 404 });
}
