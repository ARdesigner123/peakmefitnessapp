import "server-only";
import { sql } from "./db";

/** Everything the quest/badge rules look at, computed in one go. */
export type Metrics = {
  // today
  waterToday: number;
  waterGoal: number;
  workoutsToday: number;
  mealsToday: number;
  suppsTotal: number;
  suppsTaken: number;
  burnedToday: number;
  // this week (Mon-Sun)
  workoutDaysWeek: number;
  runMetersWeek: number;
  plannedWeek: number;
  waterDaysWeek: number;
  // lifetime
  workouts: number;
  runs: number;
  runMeters: number;
  maxLift: number;
  longestStreak: number;
  waterDays: number;
  groupsJoined: number;
  groupsCreated: number;
  planned: number;
  questsClaimed: number;
  profileDone: number;
  hasPhoto: number;
};

export type RewardDef = {
  id: string;
  title: string;
  desc: string;
  emoji: string;
  points: number;
  target: number;
  unit?: string;
  metric: (m: Metrics) => number;
};

export const DAILY_QUESTS: RewardDef[] = [
  { id: "d_water", title: "Hydration Hero", desc: "Hit your daily water goal", emoji: "💧", points: 20, target: 1, metric: (m) => (m.waterToday >= m.waterGoal ? 1 : m.waterToday / m.waterGoal) },
  { id: "d_workout", title: "Clock In", desc: "Log at least 1 exercise", emoji: "🏋️", points: 20, target: 1, metric: (m) => m.workoutsToday },
  { id: "d_meals", title: "Fuel Up", desc: "Log 3 meals or snacks", emoji: "🍽️", points: 15, target: 3, metric: (m) => m.mealsToday },
  { id: "d_supps", title: "Stack Attack", desc: "Take all your supplements", emoji: "💊", points: 10, target: 1, metric: (m) => (m.suppsTotal > 0 && m.suppsTaken >= m.suppsTotal ? 1 : m.suppsTotal ? m.suppsTaken / m.suppsTotal : 0) },
  { id: "d_burn", title: "Furnace Mode", desc: "Burn 300 kcal from training", emoji: "🔥", points: 25, target: 300, unit: "kcal", metric: (m) => m.burnedToday },
];

export const WEEKLY_QUESTS: RewardDef[] = [
  { id: "w_days", title: "Three-Peat", desc: "Train on 3 different days this week", emoji: "📆", points: 60, target: 3, unit: "days", metric: (m) => m.workoutDaysWeek },
  { id: "w_run", title: "5K Week", desc: "Run 5 km this week", emoji: "🏃", points: 60, target: 5, unit: "km", metric: (m) => Math.floor(m.runMetersWeek / 100) / 10 },
  { id: "w_plan", title: "Game Plan", desc: "Schedule 2 sessions this week", emoji: "🗓️", points: 30, target: 2, metric: (m) => m.plannedWeek },
  { id: "w_water", title: "Well Watered", desc: "Hit your water goal on 5 days", emoji: "🌊", points: 50, target: 5, unit: "days", metric: (m) => m.waterDaysWeek },
];

export const ACHIEVEMENTS: RewardDef[] = [
  { id: "a_profile", title: "Know Thyself", desc: "Fill in height, weight and age", emoji: "📏", points: 30, target: 1, metric: (m) => m.profileDone },
  { id: "a_photo", title: "Say Cheese", desc: "Upload a profile photo", emoji: "📸", points: 20, target: 1, metric: (m) => m.hasPhoto },
  { id: "a_first_lift", title: "First Rep", desc: "Log your first workout", emoji: "🥉", points: 30, target: 1, metric: (m) => m.workouts },
  { id: "a_lifts_10", title: "Gym Regular", desc: "Log 10 workouts", emoji: "🥈", points: 80, target: 10, metric: (m) => m.workouts },
  { id: "a_lifts_50", title: "Iron Addict", desc: "Log 50 workouts", emoji: "🥇", points: 200, target: 50, metric: (m) => m.workouts },
  { id: "a_triple", title: "Triple Digits", desc: "Lift 100 kg in any exercise", emoji: "🏆", points: 150, target: 100, unit: "kg", metric: (m) => m.maxLift },
  { id: "a_first_run", title: "Off the Line", desc: "Finish your first GPS run", emoji: "👟", points: 30, target: 1, metric: (m) => m.runs },
  { id: "a_run_10", title: "Double Digits", desc: "Run 10 km in total", emoji: "🛣️", points: 80, target: 10, unit: "km", metric: (m) => Math.floor(m.runMeters / 100) / 10 },
  { id: "a_marathon", title: "Marathoner", desc: "Run 42.2 km in total", emoji: "🏅", points: 200, target: 42.2, unit: "km", metric: (m) => Math.floor(m.runMeters / 100) / 10 },
  { id: "a_run_100", title: "Road Warrior", desc: "Run 100 km in total", emoji: "🦅", points: 400, target: 100, unit: "km", metric: (m) => Math.floor(m.runMeters / 100) / 10 },
  { id: "a_streak", title: "On Fire", desc: "Train 7 days in a row", emoji: "⚡", points: 150, target: 7, unit: "days", metric: (m) => m.longestStreak },
  { id: "a_hydrated", title: "Camel Mode", desc: "Hit your water goal on 7 days", emoji: "🐪", points: 80, target: 7, unit: "days", metric: (m) => m.waterDays },
  { id: "a_team", title: "Team Player", desc: "Join or create a group", emoji: "🤝", points: 40, target: 1, metric: (m) => m.groupsJoined },
  { id: "a_leader", title: "Squad Leader", desc: "Create your own group", emoji: "👑", points: 60, target: 1, metric: (m) => m.groupsCreated },
  { id: "a_planner", title: "Master Planner", desc: "Plan 10 sessions", emoji: "🧠", points: 50, target: 10, metric: (m) => m.planned },
  { id: "a_quests", title: "Quest Machine", desc: "Complete 20 quests", emoji: "🎯", points: 150, target: 20, metric: (m) => m.questsClaimed },
];

/** Monday of the week containing `day` (YYYY-MM-DD) */
export function weekStart(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const dow = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - dow);
  return date.toISOString().slice(0, 10);
}
function addDaysUTC(day: string, n: number) {
  const [y, m, d] = day.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + n));
  return date.toISOString().slice(0, 10);
}

/** Accept the client's local "today" only if it is within a day of the server's date. */
export function validClientDay(day: string): boolean {
  const now = Date.now();
  const t = Date.parse(day + "T12:00:00Z");
  return Number.isFinite(t) && Math.abs(t - now) < 1000 * 60 * 60 * 40;
}

export function levelFromXp(xp: number) {
  const level = Math.floor(Math.sqrt(Math.max(0, xp) / 50)) + 1;
  const base = 50 * (level - 1) ** 2;
  const next = 50 * level ** 2;
  return { level, xpIntoLevel: xp - base, xpForLevel: next - base, nextAt: next };
}

function longestStreak(days: string[]): number {
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of days) {
    run = prev && addDaysUTC(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

export async function computeMetrics(uid: number, day: string): Promise<Metrics> {
  const ws = weekStart(day);
  const we = addDaysUTC(ws, 6);
  const [[u]] = await Promise.all([sql`SELECT water_goal_ml, height_cm, weight_kg, age, avatar FROM users WHERE id = ${uid}`]);
  const goal = u?.water_goal_ml || 2500;

  const [[today], [week], [life], activeDays] = await Promise.all([
    sql`SELECT
        (SELECT COALESCE(SUM(amount_ml),0)::int FROM water_logs WHERE user_id = ${uid} AND day = ${day}) AS water,
        (SELECT COUNT(*)::int FROM workouts WHERE user_id = ${uid} AND day = ${day}) AS workouts,
        (SELECT COUNT(*)::int FROM food_logs WHERE user_id = ${uid} AND day = ${day}) AS meals,
        (SELECT COUNT(*)::int FROM supplements WHERE user_id = ${uid}) AS supps,
        (SELECT COUNT(*)::int FROM supplement_logs WHERE user_id = ${uid} AND day = ${day}) AS taken,
        (SELECT COALESCE(SUM(calories),0)::int FROM workouts WHERE user_id = ${uid} AND day = ${day})
          + (SELECT COALESCE(SUM(calories),0)::int FROM runs WHERE user_id = ${uid} AND day = ${day}) AS burned`,
    sql`SELECT
        (SELECT COUNT(DISTINCT day)::int FROM workouts WHERE user_id = ${uid} AND day BETWEEN ${ws} AND ${we}) AS workout_days,
        (SELECT COALESCE(SUM(distance_m),0)::float8 FROM runs WHERE user_id = ${uid} AND day BETWEEN ${ws} AND ${we}) AS run_m,
        (SELECT COUNT(*)::int FROM schedules WHERE user_id = ${uid} AND day BETWEEN ${ws} AND ${we}) AS planned,
        (SELECT COUNT(*)::int FROM (SELECT day FROM water_logs WHERE user_id = ${uid} AND day BETWEEN ${ws} AND ${we}
            GROUP BY day HAVING SUM(amount_ml) >= ${goal}) t) AS water_days`,
    sql`SELECT
        (SELECT COUNT(*)::int FROM workouts WHERE user_id = ${uid}) AS workouts,
        (SELECT COUNT(*)::int FROM runs WHERE user_id = ${uid}) AS runs,
        (SELECT COALESCE(SUM(distance_m),0)::float8 FROM runs WHERE user_id = ${uid}) AS run_m,
        (SELECT COALESCE(MAX(weight_kg),0)::float8 FROM workouts WHERE user_id = ${uid}) AS max_lift,
        (SELECT COUNT(*)::int FROM (SELECT day FROM water_logs WHERE user_id = ${uid}
            GROUP BY day HAVING SUM(amount_ml) >= ${goal}) t) AS water_days,
        (SELECT COUNT(*)::int FROM group_members WHERE user_id = ${uid}) AS groups_joined,
        (SELECT COUNT(*)::int FROM groups WHERE owner_id = ${uid}) AS groups_created,
        (SELECT COUNT(*)::int FROM schedules WHERE user_id = ${uid}) AS planned,
        (SELECT COUNT(*)::int FROM reward_claims WHERE user_id = ${uid} AND kind = 'quest') AS quests`,
    sql`SELECT DISTINCT day::text AS day FROM (
          SELECT day FROM workouts WHERE user_id = ${uid} UNION SELECT day FROM runs WHERE user_id = ${uid}
        ) t ORDER BY day`,
  ]);

  return {
    waterToday: today.water,
    waterGoal: goal,
    workoutsToday: today.workouts,
    mealsToday: today.meals,
    suppsTotal: today.supps,
    suppsTaken: today.taken,
    burnedToday: today.burned,
    workoutDaysWeek: week.workout_days,
    runMetersWeek: week.run_m,
    plannedWeek: week.planned,
    waterDaysWeek: week.water_days,
    workouts: life.workouts,
    runs: life.runs,
    runMeters: life.run_m,
    maxLift: life.max_lift,
    longestStreak: longestStreak(activeDays.map((r) => r.day as string)),
    waterDays: life.water_days,
    groupsJoined: life.groups_joined,
    groupsCreated: life.groups_created,
    planned: life.planned,
    questsClaimed: life.quests,
    profileDone: u?.height_cm && u?.weight_kg && u?.age ? 1 : 0,
    hasPhoto: u?.avatar ? 1 : 0,
  };
}

export function periodKey(kind: "daily" | "weekly" | "once", day: string) {
  return kind === "daily" ? day : kind === "weekly" ? `week-${weekStart(day)}` : "once";
}

export function findReward(id: string): { def: RewardDef; period: "daily" | "weekly" | "once"; kind: "quest" | "achievement" } | null {
  const d = DAILY_QUESTS.find((q) => q.id === id);
  if (d) return { def: d, period: "daily", kind: "quest" };
  const w = WEEKLY_QUESTS.find((q) => q.id === id);
  if (w) return { def: w, period: "weekly", kind: "quest" };
  const a = ACHIEVEMENTS.find((q) => q.id === id);
  if (a) return { def: a, period: "once", kind: "achievement" };
  return null;
}
