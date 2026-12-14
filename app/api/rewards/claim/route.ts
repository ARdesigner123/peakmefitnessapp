import { sql } from "@/lib/db";
import { body, handler, HttpError, isDay, requireUserId } from "@/lib/auth";
import { isPremium } from "@/lib/premium";
import { computeMetrics, findReward, levelFromXp, periodKey, validClientDay } from "@/lib/rewards";

// Claim points for a finished quest or achievement. Completion is re-checked on the server.
export const POST = handler(async (req: Request) => {
  const uid = await requireUserId();
  const b = await body(req);
  const day = b.day;
  if (!isDay(day) || !validClientDay(day)) throw new HttpError(400, "Your device date looks off - check your clock.");
  const found = findReward(String(b.id));
  if (!found) throw new HttpError(404, "Unknown quest.");

  const m = await computeMetrics(uid, day);
  if (found.def.metric(m) < found.def.target) throw new HttpError(400, "Not finished yet - keep going! 💪");

  const [u] = await sql`SELECT premium_until, xp FROM users WHERE id = ${uid}`;
  const points = found.def.points * (isPremium(u) ? 2 : 1);
  const key = periodKey(found.period, day);
  const inserted = await sql`INSERT INTO reward_claims (user_id, kind, reward_id, period_key, points)
    VALUES (${uid}, ${found.kind}, ${found.def.id}, ${key}, ${points})
    ON CONFLICT (user_id, kind, reward_id, period_key) DO NOTHING RETURNING id`;
  if (!inserted.length) throw new HttpError(409, "Already claimed.");

  const [after] = await sql`UPDATE users SET points = points + ${points}, xp = xp + ${points}
    WHERE id = ${uid} RETURNING points, xp`;
  const before = levelFromXp(u.xp ?? 0).level;
  const now = levelFromXp(after.xp);
  return { earned: points, points: after.points, xp: after.xp, level: now, levelUp: now.level > before };
});
