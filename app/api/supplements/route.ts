import { sql } from "@/lib/db";
import { body, handler, HttpError, requireUserId, str } from "@/lib/auth";

export const POST = handler(async (req: Request) => {
  const uid = await requireUserId();
  const b = await body(req);
  const name = str(b.name, 80);
  const dose = str(b.dose, 80);
  if (!name) throw new HttpError(400, "Supplement name is required.");
  const [row] = await sql`INSERT INTO supplements (user_id, name, dose) VALUES (${uid}, ${name}, ${dose}) RETURNING id`;
  return row;
});

export const DELETE = handler(async (req: Request) => {
  const uid = await requireUserId();
  const id = Number(new URL(req.url).searchParams.get("id"));
  await sql`DELETE FROM supplements WHERE id = ${id} AND user_id = ${uid}`;
  return { ok: true };
});
