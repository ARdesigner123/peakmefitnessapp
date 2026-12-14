import { sql } from "@/lib/db";
import { handler, HttpError, isDay, requireUserId } from "@/lib/auth";

// Everything the dashboard / tracker needs for one day
export const GET = handler(async (req: Request) => {
  const uid = await requireUserId();
  const day = new URL(req.url).searchParams.get("day");
  if (!isDay(day)) throw new HttpError(400, "Missing ?day=YYYY-MM-DD");

  const [food, water, supplements, workouts, runs, upcoming] = await Promise.all([
    sql`SELECT id, name, calories, meal FROM food_logs WHERE user_id = ${uid} AND day = ${day} ORDER BY created_at`,
    sql`SELECT id, amount_ml FROM water_logs WHERE user_id = ${uid} AND day = ${day} ORDER BY created_at`,
    sql`SELECT s.id, s.name, s.dose, (l.id IS NOT NULL) AS taken
          FROM supplements s
          LEFT JOIN supplement_logs l ON l.supplement_id = s.id AND l.day = ${day}
         WHERE s.user_id = ${uid} ORDER BY s.created_at`,
    sql`SELECT id, exercise, category, sets, reps, weight_kg, duration_min, calories
          FROM workouts WHERE user_id = ${uid} AND day = ${day} ORDER BY created_at`,
    sql`SELECT id, duration_sec, distance_m, calories FROM runs WHERE user_id = ${uid} AND day = ${day} ORDER BY created_at`,
    sql`SELECT s.id, s.title, s.activity, s.location, s.day::text AS day, s.start_time, s.duration_min, g.name AS group_name
          FROM schedules s LEFT JOIN groups g ON g.id = s.group_id
         WHERE s.user_id = ${uid} AND s.day >= ${day} AND NOT s.done
         ORDER BY s.day, s.start_time LIMIT 3`,
  ]);

  const consumed = food.reduce((t, f) => t + Number(f.calories), 0);
  const burned =
    workouts.reduce((t, w) => t + Number(w.calories || 0), 0) + runs.reduce((t, r) => t + Number(r.calories || 0), 0);
  const waterMl = water.reduce((t, w) => t + Number(w.amount_ml), 0);

  return { day, food, water, supplements, workouts, runs, upcoming, totals: { consumed, burned, waterMl } };
});
