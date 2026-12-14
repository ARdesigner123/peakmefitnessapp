import bcrypt from "bcryptjs";
import { sql } from "@/lib/db";
import { body, clearSession, handler, HttpError, num, requireUserId, str } from "@/lib/auth";
import { ACTIVITY_LEVELS } from "@/lib/fitness";
import { levelFromXp } from "@/lib/rewards";
import { refreshPremium } from "@/lib/premium";
import { getCharacter } from "@/lib/characters";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function loadUser(id: number): Promise<Record<string, any>> {
  const rows = await sql`SELECT id, name, email, avatar, height_cm, weight_kg, age, sex, activity_level,
    water_goal_ml, calorie_goal, onboarded, theme, points, xp, character_id,
    premium_until, premium_source, stripe_subscription_id FROM users WHERE id = ${id}`;
  if (!rows.length) throw new HttpError(401, "Please log in.");
  const u = rows[0];
  const premium = await refreshPremium(u);
  const { stripe_subscription_id, ...rest } = u;
  void stripe_subscription_id;
  // Premium-only characters can't be worn once Premium has ended
  const character_id = !premium && getCharacter(u.character_id).premium ? "classic" : u.character_id || "classic";
  return { ...rest, character_id, premium, level: levelFromXp(u.xp ?? 0) };
}

export const GET = handler(async () => {
  const id = await requireUserId();
  return { user: await loadUser(id) };
});

export const PATCH = handler(async (req: Request) => {
  const id = await requireUserId();
  const b = await body(req);
  const u = await loadUser(id);

  // Merge only the fields that were sent, validating each one
  if ("name" in b) {
    const name = str(b.name, 60);
    if (!name) throw new HttpError(400, "Name can't be empty.");
    u.name = name;
  }
  if ("avatar" in b) {
    if (b.avatar === null) u.avatar = null;
    else if (typeof b.avatar === "string" && b.avatar.startsWith("data:image/") && b.avatar.length < 400_000) u.avatar = b.avatar;
    else throw new HttpError(400, "That image is too large or not supported.");
  }
  const ranges: Record<string, [number, number, boolean]> = {
    height_cm: [50, 260, false],
    weight_kg: [20, 400, false],
    age: [5, 120, true],
    water_goal_ml: [250, 10000, true],
    calorie_goal: [500, 10000, true],
  };
  for (const [k, [min, max, int]] of Object.entries(ranges)) {
    if (!(k in b)) continue;
    const n = num(b[k]);
    if (n !== null && (n < min || n > max)) throw new HttpError(400, `${k.replace("_", " ")} should be between ${min} and ${max}.`);
    u[k] = n === null ? null : int ? Math.round(n) : n;
  }
  if ("sex" in b) u.sex = ["male", "female", "other"].includes(String(b.sex)) ? b.sex : null;
  if ("activity_level" in b) u.activity_level = String(b.activity_level) in ACTIVITY_LEVELS ? b.activity_level : "moderate";
  if ("onboarded" in b) u.onboarded = !!b.onboarded;
  if ("theme" in b) u.theme = b.theme === "dark" ? "dark" : "light";

  await sql`UPDATE users SET
      name = ${u.name}, avatar = ${u.avatar}, height_cm = ${u.height_cm}, weight_kg = ${u.weight_kg},
      age = ${u.age}, sex = ${u.sex}, activity_level = ${u.activity_level},
      water_goal_ml = ${u.water_goal_ml}, calorie_goal = ${u.calorie_goal}, onboarded = ${u.onboarded},
      theme = ${u.theme}
    WHERE id = ${id}`;
  return { user: await loadUser(id) };
});

// Permanently delete the account (requires the password)
export const DELETE = handler(async (req: Request) => {
  const id = await requireUserId();
  const b = await body(req);
  const [u] = await sql`SELECT password_hash FROM users WHERE id = ${id}`;
  if (!u || typeof b.password !== "string" || !(await bcrypt.compare(b.password, u.password_hash))) {
    throw new HttpError(403, "Password is incorrect.");
  }
  await sql`DELETE FROM groups WHERE owner_id = ${id}`;
  await sql`DELETE FROM users WHERE id = ${id}`;
  await clearSession();
  return { ok: true };
});
