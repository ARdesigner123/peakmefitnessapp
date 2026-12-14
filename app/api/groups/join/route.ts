import { sql } from "@/lib/db";
import { body, handler, HttpError, requireUserId, str } from "@/lib/auth";

export const POST = handler(async (req: Request) => {
  const uid = await requireUserId();
  const b = await body(req);
  const code = str(b.code, 20)?.toUpperCase().replace(/\s/g, "");
  if (!code) throw new HttpError(400, "Enter an invite code.");
  const [g] = await sql`SELECT id, name FROM groups WHERE invite_code = ${code}`;
  if (!g) throw new HttpError(404, "No group found with that code.");
  await sql`INSERT INTO group_members (group_id, user_id, role) VALUES (${g.id}, ${uid}, 'member')
    ON CONFLICT (group_id, user_id) DO NOTHING`;
  return g;
});
