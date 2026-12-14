import { sql } from "@/lib/db";
import { body, handler, HttpError, isDay, num, requireUserId } from "@/lib/auth";
import { runCalories } from "@/lib/fitness";

export const GET = handler(async () => {
  const uid = await requireUserId();
  const [runs, totals] = await Promise.all([
    sql`SELECT id, day::text AS day, started_at, duration_sec, distance_m, calories, path
          FROM runs WHERE user_id = ${uid} ORDER BY started_at DESC NULLS LAST, id DESC LIMIT 50`,
    sql`SELECT COUNT(*)::int AS count, COALESCE(SUM(distance_m), 0)::float8 AS distance_m,
               COALESCE(SUM(duration_sec), 0)::int AS duration_sec, COALESCE(SUM(calories), 0)::int AS calories
          FROM runs WHERE user_id = ${uid}`,
  ]);
  return { runs, totals: totals[0] };
});

export const POST = handler(async (req: Request) => {
  const uid = await requireUserId();
  const b = await body(req);
  const duration = num(b.duration_sec);
  const distance = num(b.distance_m);
  if (!isDay(b.day)) throw new HttpError(400, "Invalid day.");
  if (duration === null || duration < 1 || duration > 86400) throw new HttpError(400, "Invalid duration.");
  if (distance === null || distance < 0 || distance > 500000) throw new HttpError(400, "Invalid distance.");

  // Keep a valid, bounded path: [[lat, lng], ...]
  let path: [number, number][] = [];
  if (Array.isArray(b.path)) {
    path = (b.path as unknown[])
      .filter((p): p is [number, number] => Array.isArray(p) && p.length >= 2 && p.every((n) => typeof n === "number" && Number.isFinite(n)))
      .map((p) => [Math.round(p[0] * 1e6) / 1e6, Math.round(p[1] * 1e6) / 1e6] as [number, number]);
    if (path.length > 5000) {
      const step = Math.ceil(path.length / 5000);
      path = path.filter((_, i) => i % step === 0);
    }
  }

  const [user] = await sql`SELECT weight_kg FROM users WHERE id = ${uid}`;
  const calories = runCalories(distance, user?.weight_kg);
  const startedAt = typeof b.started_at === "string" && !isNaN(Date.parse(b.started_at)) ? b.started_at : new Date().toISOString();

  const [row] = await sql`INSERT INTO runs (user_id, day, started_at, duration_sec, distance_m, calories, path)
    VALUES (${uid}, ${b.day}, ${startedAt}, ${Math.round(duration)}, ${distance}, ${calories}, ${JSON.stringify(path)}::jsonb)
    RETURNING id, calories`;
  return row;
});

export const DELETE = handler(async (req: Request) => {
  const uid = await requireUserId();
  const id = Number(new URL(req.url).searchParams.get("id"));
  await sql`DELETE FROM runs WHERE id = ${id} AND user_id = ${uid}`;
  return { ok: true };
});
