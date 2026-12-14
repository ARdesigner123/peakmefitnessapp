import { sql } from "@/lib/db";
import { body, handler, HttpError, isDay, num, requireUserId, str } from "@/lib/auth";

export const GET = handler(async (req: Request) => {
  const uid = await requireUserId();
  const p = new URL(req.url).searchParams;
  const from = p.get("from");
  const to = p.get("to");
  if (!isDay(from) || !isDay(to)) throw new HttpError(400, "Missing ?from=&to= (YYYY-MM-DD)");
  const items = await sql`
    SELECT s.id, s.title, s.activity, s.location, s.day::text AS day, s.start_time, s.duration_min,
           s.notes, s.done, s.group_id, g.name AS group_name
      FROM schedules s LEFT JOIN groups g ON g.id = s.group_id
     WHERE s.user_id = ${uid} AND s.day BETWEEN ${from} AND ${to}
     ORDER BY s.day, s.start_time`;
  return { items };
});

async function validate(uid: number, b: Record<string, unknown>) {
  const title = str(b.title, 100);
  if (!title) throw new HttpError(400, "Give your session a title.");
  if (!isDay(b.day)) throw new HttpError(400, "Pick a day.");
  const time = typeof b.start_time === "string" && /^\d{2}:\d{2}$/.test(b.start_time) ? b.start_time : null;
  if (!time) throw new HttpError(400, "Pick a time.");
  const duration = num(b.duration_min) ?? 60;
  if (duration < 5 || duration > 1440) throw new HttpError(400, "Duration should be 5-1440 minutes.");

  let groupId: number | null = null;
  if (b.group_id) {
    groupId = Number(b.group_id);
    const m = await sql`SELECT 1 FROM group_members WHERE group_id = ${groupId} AND user_id = ${uid}`;
    if (!m.length) throw new HttpError(403, "You're not a member of that group.");
  }
  return {
    title,
    day: b.day as string,
    time,
    duration: Math.round(duration),
    activity: str(b.activity, 40),
    location: str(b.location, 120),
    notes: str(b.notes, 300),
    groupId,
  };
}

export const POST = handler(async (req: Request) => {
  const uid = await requireUserId();
  const v = await validate(uid, await body(req));
  const [row] = await sql`INSERT INTO schedules (user_id, group_id, title, activity, location, day, start_time, duration_min, notes)
    VALUES (${uid}, ${v.groupId}, ${v.title}, ${v.activity}, ${v.location}, ${v.day}, ${v.time}, ${v.duration}, ${v.notes})
    RETURNING id`;
  return row;
});

export const PATCH = handler(async (req: Request) => {
  const uid = await requireUserId();
  const b = await body(req);
  const id = Number(b.id);
  if ("done" in b && Object.keys(b).length <= 2) {
    await sql`UPDATE schedules SET done = ${!!b.done} WHERE id = ${id} AND user_id = ${uid}`;
    return { ok: true };
  }
  const v = await validate(uid, b);
  await sql`UPDATE schedules SET title = ${v.title}, activity = ${v.activity}, location = ${v.location}, day = ${v.day},
      start_time = ${v.time}, duration_min = ${v.duration}, notes = ${v.notes}, group_id = ${v.groupId}
    WHERE id = ${id} AND user_id = ${uid}`;
  return { ok: true };
});

export const DELETE = handler(async (req: Request) => {
  const uid = await requireUserId();
  const id = Number(new URL(req.url).searchParams.get("id"));
  await sql`DELETE FROM schedules WHERE id = ${id} AND user_id = ${uid}`;
  return { ok: true };
});
