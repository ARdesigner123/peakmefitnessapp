import { sql } from "@/lib/db";
import { body, handler, HttpError, isDay, num, requireUserId, str } from "@/lib/auth";
import { findExercise, workoutCalories } from "@/lib/fitness";

export const GET = handler(async () => {
  const uid = await requireUserId();
  const [history, bests, week] = await Promise.all([
    sql`SELECT id, day::text AS day, exercise, category, sets, reps, weight_kg, duration_min, calories, notes
          FROM workouts WHERE user_id = ${uid} ORDER BY day DESC, created_at DESC LIMIT 100`,
    sql`SELECT exercise, MAX(weight_kg)::float8 AS best_weight, MAX(reps)::int AS best_reps, COUNT(*)::int AS times
          FROM workouts WHERE user_id = ${uid} GROUP BY exercise ORDER BY times DESC LIMIT 12`,
    sql`SELECT day::text AS day, SUM(calories)::int AS calories FROM (
            SELECT day, calories FROM workouts WHERE user_id = ${uid} AND day >= CURRENT_DATE - 13
            UNION ALL
            SELECT day, calories FROM runs WHERE user_id = ${uid} AND day >= CURRENT_DATE - 13
          ) t GROUP BY day ORDER BY day`,
  ]);
  return { history, bests, week };
});

export const POST = handler(async (req: Request) => {
  const uid = await requireUserId();
  const b = await body(req);
  const exercise = str(b.exercise, 80);
  if (!exercise) throw new HttpError(400, "Pick an exercise.");
  if (!isDay(b.day)) throw new HttpError(400, "Invalid day.");

  const sets = num(b.sets);
  const reps = num(b.reps);
  const weight = num(b.weight_kg);
  const duration = num(b.duration_min);
  for (const [label, v, max] of [["Sets", sets, 100], ["Reps", reps, 1000], ["Weight", weight, 1000], ["Duration", duration, 1440]] as const) {
    if (v !== null && (v < 0 || v > max)) throw new HttpError(400, `${label} looks wrong.`);
  }

  const [user] = await sql`SELECT weight_kg FROM users WHERE id = ${uid}`;
  const est = workoutCalories({ exercise, weightKg: user?.weight_kg, durationMin: duration, sets });
  const calories = num(b.calories) ?? est.calories;
  const category = findExercise(exercise)?.category ?? "Custom";

  const [row] = await sql`INSERT INTO workouts (user_id, day, exercise, category, sets, reps, weight_kg, duration_min, calories, notes)
    VALUES (${uid}, ${b.day}, ${exercise}, ${category}, ${sets}, ${reps}, ${weight}, ${duration ?? est.minutes},
            ${Math.round(calories)}, ${str(b.notes, 300)})
    RETURNING id, calories`;
  return row;
});

export const DELETE = handler(async (req: Request) => {
  const uid = await requireUserId();
  const id = Number(new URL(req.url).searchParams.get("id"));
  await sql`DELETE FROM workouts WHERE id = ${id} AND user_id = ${uid}`;
  return { ok: true };
});
