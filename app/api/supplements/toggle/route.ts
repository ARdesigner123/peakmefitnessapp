import { sql } from "@/lib/db";
import { body, handler, HttpError, isDay, requireUserId } from "@/lib/auth";

// Mark a supplement as taken / not taken for a day
export const POST = handler(async (req: Request) => {
  const uid = await requireUserId();
  const b = await body(req);
  const sid = Number(b.supplement_id);
  if (!isDay(b.day)) throw new HttpError(400, "Invalid day.");
  const own = await sql`SELECT id FROM supplements WHERE id = ${sid} AND user_id = ${uid}`;
  if (!own.length) throw new HttpError(404, "Supplement not found.");

  if (b.taken) {
    await sql`INSERT INTO supplement_logs (user_id, supplement_id, day) VALUES (${uid}, ${sid}, ${b.day})
      ON CONFLICT (supplement_id, day) DO NOTHING`;
  } else {
    await sql`DELETE FROM supplement_logs WHERE supplement_id = ${sid} AND day = ${b.day} AND user_id = ${uid}`;
  }
  return { ok: true };
});
