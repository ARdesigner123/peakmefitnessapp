import { sql } from "@/lib/db";
import { body, handler, HttpError, requireUserId } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

async function membership(groupId: number, uid: number) {
  const [m] = await sql<{ role: string; owner_id: number }>`
    SELECT m.role, g.owner_id FROM group_members m JOIN groups g ON g.id = m.group_id
     WHERE m.group_id = ${groupId} AND m.user_id = ${uid}`;
  if (!m) throw new HttpError(404, "Group not found or you're not a member.");
  return m;
}

export const GET = handler(async (_req: Request, ctx: Ctx) => {
  const uid = await requireUserId();
  const gid = Number((await ctx.params).id);
  const me = await membership(gid, uid);
  const isAdmin = me.role === "admin";

  const [[group], members, sessions] = await Promise.all([
    sql`SELECT id, name, description, invite_code, owner_id FROM groups WHERE id = ${gid}`,
    sql`SELECT u.id, u.name, u.avatar, u.character_id, (u.premium_until > NOW()) AS premium, m.role, m.joined_at
          FROM group_members m JOIN users u ON u.id = m.user_id
         WHERE m.group_id = ${gid} ORDER BY (m.role = 'admin') DESC, u.name`,
    // Sessions members shared with this group (e.g. "Bibi - Gym - Tue 6:00 PM")
    sql`SELECT s.id, s.title, s.activity, s.location, s.day::text AS day, s.start_time, s.duration_min, s.done,
               u.id AS user_id, u.name AS user_name, u.avatar AS user_avatar, u.character_id AS user_character
          FROM schedules s JOIN users u ON u.id = s.user_id
          JOIN group_members m ON m.group_id = s.group_id AND m.user_id = s.user_id
         WHERE s.group_id = ${gid} AND s.day >= CURRENT_DATE - 1
         ORDER BY s.day, s.start_time LIMIT 100`,
  ]);

  let stats: unknown[] = [];
  let activity: unknown[] = [];
  if (isAdmin) {
    // Admin dashboard: what each member has been doing over the last 30 days
    [stats, activity] = await Promise.all([
      sql`SELECT u.id AS user_id,
            (SELECT COUNT(*)::int FROM workouts w WHERE w.user_id = u.id AND w.day >= CURRENT_DATE - 6) AS workouts_7d,
            (SELECT COUNT(*)::int FROM workouts w WHERE w.user_id = u.id AND w.day >= CURRENT_DATE - 29) AS workouts_30d,
            (SELECT COALESCE(SUM(w.calories),0)::int FROM workouts w WHERE w.user_id = u.id AND w.day >= CURRENT_DATE - 29) AS workout_kcal_30d,
            (SELECT COUNT(*)::int FROM runs r WHERE r.user_id = u.id AND r.day >= CURRENT_DATE - 29) AS runs_30d,
            (SELECT COALESCE(SUM(r.distance_m),0)::float8 FROM runs r WHERE r.user_id = u.id AND r.day >= CURRENT_DATE - 29) AS run_m_30d,
            (SELECT COALESCE(SUM(r.calories),0)::int FROM runs r WHERE r.user_id = u.id AND r.day >= CURRENT_DATE - 29) AS run_kcal_30d,
            (SELECT COUNT(*)::int FROM schedules s WHERE s.user_id = u.id AND s.group_id = ${gid} AND s.day >= CURRENT_DATE) AS upcoming,
            (SELECT MAX(d)::text FROM (
                SELECT MAX(day) AS d FROM workouts WHERE user_id = u.id
                UNION ALL SELECT MAX(day) FROM runs WHERE user_id = u.id) x) AS last_active,
            (SELECT string_agg(exercise, ', ') FROM (
                SELECT exercise FROM workouts w WHERE w.user_id = u.id AND w.day >= CURRENT_DATE - 29
                GROUP BY exercise ORDER BY COUNT(*) DESC LIMIT 3) t) AS top_exercises
          FROM group_members m JOIN users u ON u.id = m.user_id
         WHERE m.group_id = ${gid}`,
      sql`SELECT * FROM (
            SELECT 'workout' AS kind, w.day::text AS day, w.created_at, u.name AS user_name,
                   w.exercise AS label, w.sets, w.reps, w.weight_kg, NULL::float8 AS distance_m, w.calories
              FROM workouts w JOIN group_members m ON m.user_id = w.user_id AND m.group_id = ${gid}
              JOIN users u ON u.id = w.user_id
            UNION ALL
            SELECT 'run', r.day::text, r.created_at, u.name, 'Run', NULL, NULL, NULL, r.distance_m, r.calories
              FROM runs r JOIN group_members m ON m.user_id = r.user_id AND m.group_id = ${gid}
              JOIN users u ON u.id = r.user_id
          ) feed ORDER BY created_at DESC LIMIT 30`,
    ]);
  }

  return {
    group: { ...group, invite_code: isAdmin ? group.invite_code : null },
    me: { id: uid, role: me.role, isOwner: me.owner_id === uid },
    members,
    sessions,
    stats,
    activity,
  };
});

// Admin: change a member's role. Body: { member: userId, role: 'admin' | 'member' }
export const PATCH = handler(async (req: Request, ctx: Ctx) => {
  const uid = await requireUserId();
  const gid = Number((await ctx.params).id);
  const me = await membership(gid, uid);
  if (me.role !== "admin") throw new HttpError(403, "Only admins can do that.");
  const b = await body(req);
  const member = Number(b.member);
  if (member === me.owner_id) throw new HttpError(400, "The group owner is always an admin.");
  const role = b.role === "admin" ? "admin" : "member";
  await sql`UPDATE group_members SET role = ${role} WHERE group_id = ${gid} AND user_id = ${member}`;
  return { ok: true };
});

// ?member=<id> removes a member (admins) or leaves (yourself). No param: owner deletes the group.
export const DELETE = handler(async (req: Request, ctx: Ctx) => {
  const uid = await requireUserId();
  const gid = Number((await ctx.params).id);
  const me = await membership(gid, uid);
  const memberParam = new URL(req.url).searchParams.get("member");

  if (!memberParam) {
    if (me.owner_id !== uid) throw new HttpError(403, "Only the owner can delete the group.");
    await sql`DELETE FROM groups WHERE id = ${gid}`;
    return { ok: true, deleted: true };
  }
  const member = Number(memberParam);
  if (member !== uid && me.role !== "admin") throw new HttpError(403, "Only admins can remove members.");
  if (member === me.owner_id) throw new HttpError(400, "The owner can't leave - delete the group instead.");
  await sql`DELETE FROM group_members WHERE group_id = ${gid} AND user_id = ${member}`;
  await sql`UPDATE schedules SET group_id = NULL WHERE group_id = ${gid} AND user_id = ${member}`;
  return { ok: true };
});
