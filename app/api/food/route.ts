import { sql } from "@/lib/db";
import { body, handler, HttpError, isDay, num, requireUserId, str } from "@/lib/auth";

export const POST = handler(async (req: Request) => {
  const uid = await requireUserId();
  const b = await body(req);
  const name = str(b.name, 100);
  const calories = num(b.calories);
  const meal = ["breakfast", "lunch", "dinner", "snack"].includes(String(b.meal)) ? String(b.meal) : "snack";
  if (!isDay(b.day)) throw new HttpError(400, "Invalid day.");
  if (!name) throw new HttpError(400, "What did you eat?");
  if (calories === null || calories < 0 || calories > 10000) throw new HttpError(400, "Enter calories between 0 and 10000.");
  const [row] = await sql`INSERT INTO food_logs (user_id, day, name, calories, meal)
    VALUES (${uid}, ${b.day}, ${name}, ${Math.round(calories)}, ${meal}) RETURNING id`;
  return row;
});

export const DELETE = handler(async (req: Request) => {
  const uid = await requireUserId();
  const id = Number(new URL(req.url).searchParams.get("id"));
  await sql`DELETE FROM food_logs WHERE id = ${id} AND user_id = ${uid}`;
  return { ok: true };
});
