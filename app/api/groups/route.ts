import { randomBytes } from "node:crypto";
import { sql } from "@/lib/db";
import { body, handler, HttpError, requireUserId, str } from "@/lib/auth";
import { isPremium } from "@/lib/premium";

const FREE_GROUP_LIMIT = 2;

function inviteCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no look-alike characters
  const bytes = randomBytes(6);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

export const GET = handler(async () => {
  const uid = await requireUserId();
  const groups = await sql`
    SELECT g.id, g.name, g.description, g.invite_code, m.role,
           (SELECT COUNT(*)::int FROM group_members x WHERE x.group_id = g.id) AS member_count
      FROM groups g JOIN group_members m ON m.group_id = g.id
     WHERE m.user_id = ${uid}
     ORDER BY g.created_at DESC`;
  // Only admins get to see / share the invite code
  return { groups: groups.map((g) => ({ ...g, invite_code: g.role === "admin" ? g.invite_code : null })) };
});

export const POST = handler(async (req: Request) => {
  const uid = await requireUserId();
  const b = await body(req);
  const name = str(b.name, 80);
  if (!name) throw new HttpError(400, "Give your group a name.");
  const description = str(b.description, 300);

  const [u] = await sql`SELECT premium_until, (SELECT COUNT(*)::int FROM groups WHERE owner_id = ${uid}) AS owned FROM users WHERE id = ${uid}`;
  if (!isPremium(u) && u.owned >= FREE_GROUP_LIMIT) {
    throw new HttpError(403, `Free members can create up to ${FREE_GROUP_LIMIT} groups. Go Premium for unlimited groups.`);
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const code = inviteCode();
    const exists = await sql`SELECT 1 FROM groups WHERE invite_code = ${code}`;
    if (exists.length) continue;
    const [g] = await sql`INSERT INTO groups (name, description, invite_code, owner_id)
      VALUES (${name}, ${description}, ${code}, ${uid}) RETURNING id, invite_code`;
    await sql`INSERT INTO group_members (group_id, user_id, role) VALUES (${g.id}, ${uid}, 'admin')`;
    return g;
  }
  throw new HttpError(500, "Could not create an invite code, please try again.");
});
