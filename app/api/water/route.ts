import { sql } from "@/lib/db";
import { body, handler, HttpError, isDay, num, requireUserId } from "@/lib/auth";

export const POST = handler(async (req: Request) => {
  const uid = await requireUserId();
  const b = await body(req);
  const amount = num(b.amount_ml);
  if (!isDay(b.day)) throw new HttpError(400, "Invalid day.");
  if (amount === null || amount <= 0 || amount > 5000) throw new HttpError(400, "Enter an amount between 1 and 5000 ml.");
  const [row] = await sql`INSERT INTO water_logs (user_id, day, amount_ml)
    VALUES (${uid}, ${b.day}, ${Math.round(amount)}) RETURNING id`;
  return row;
});

export const DELETE = handler(async (req: Request) => {
  const uid = await requireUserId();
  const id = Number(new URL(req.url).searchParams.get("id"));
  await sql`DELETE FROM water_logs WHERE id = ${id} AND user_id = ${uid}`;
  return { ok: true };
});
