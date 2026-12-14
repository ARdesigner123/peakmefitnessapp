import { sql } from "@/lib/db";
import { handler, HttpError, isDay, requireUserId } from "@/lib/auth";
import { CHARACTERS } from "@/lib/characters";
import { isPremium } from "@/lib/premium";
import { ACHIEVEMENTS, computeMetrics, DAILY_QUESTS, levelFromXp, periodKey, RewardDef, WEEKLY_QUESTS, type Metrics } from "@/lib/rewards";

function view(def: RewardDef, m: Metrics, claimed: Set<string>, key: string, multiplier: number) {
  const progress = Math.max(0, def.metric(m));
  const pct = Math.min(1, progress / def.target);
  return {
    id: def.id,
    title: def.title,
    desc: def.desc,
    emoji: def.emoji,
    points: def.points * multiplier,
    target: def.target,
    unit: def.unit ?? null,
    progress: def.target === 1 ? Math.min(progress, 1) : Math.min(progress, def.target),
    pct,
    done: pct >= 1,
    claimed: claimed.has(`${def.id}|${key}`),
  };
}

export const GET = handler(async (req: Request) => {
  const uid = await requireUserId();
  const day = new URL(req.url).searchParams.get("day");
  if (!isDay(day)) throw new HttpError(400, "Missing ?day=YYYY-MM-DD");

  const [[u], claims, owned, m] = await Promise.all([
    sql`SELECT points, xp, character_id, premium_until FROM users WHERE id = ${uid}`,
    sql`SELECT reward_id, period_key FROM reward_claims WHERE user_id = ${uid}
          AND (period_key IN (${periodKey("daily", day)}, ${periodKey("weekly", day)}, 'once'))`,
    sql`SELECT character_id FROM user_characters WHERE user_id = ${uid}`,
    computeMetrics(uid, day),
  ]);
  const premium = isPremium(u);
  const mult = premium ? 2 : 1;
  const claimed = new Set(claims.map((c) => `${c.reward_id}|${c.period_key}`));
  const ownedSet = new Set(["classic", ...owned.map((o) => o.character_id as string)]);

  return {
    points: u.points,
    xp: u.xp,
    level: levelFromXp(u.xp),
    premium,
    multiplier: mult,
    daily: DAILY_QUESTS.map((d) => view(d, m, claimed, periodKey("daily", day), mult)),
    weekly: WEEKLY_QUESTS.map((d) => view(d, m, claimed, periodKey("weekly", day), mult)),
    achievements: ACHIEVEMENTS.map((d) => view(d, m, claimed, "once", mult)),
    characters: CHARACTERS.map((c) => ({ ...c, owned: ownedSet.has(c.id), equipped: (u.character_id || "classic") === c.id })),
  };
});
