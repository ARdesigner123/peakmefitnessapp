import { sql } from "@/lib/db";
import { body, handler, HttpError, requireUserId } from "@/lib/auth";
import { CHARACTERS } from "@/lib/characters";
import { isPremium } from "@/lib/premium";

// Body: { id, action: 'unlock' | 'equip' }
export const POST = handler(async (req: Request) => {
  const uid = await requireUserId();
  const b = await body(req);
  const c = CHARACTERS.find((x) => x.id === b.id);
  if (!c) throw new HttpError(404, "Character not found.");
  const [u] = await sql`SELECT points, premium_until FROM users WHERE id = ${uid}`;
  const owned = c.id === "classic" || (await sql`SELECT 1 FROM user_characters WHERE user_id = ${uid} AND character_id = ${c.id}`).length > 0;

  if (b.action === "unlock") {
    if (owned) throw new HttpError(409, "You already own this character.");
    if (c.premium && !isPremium(u)) throw new HttpError(403, "This character is for Premium members.");
    const paid = await sql`UPDATE users SET points = points - ${c.price} WHERE id = ${uid} AND points >= ${c.price} RETURNING points`;
    if (!paid.length) throw new HttpError(400, `You need ${c.price - u.points} more points.`);
    await sql`INSERT INTO user_characters (user_id, character_id) VALUES (${uid}, ${c.id}) ON CONFLICT DO NOTHING`;
    await sql`UPDATE users SET character_id = ${c.id} WHERE id = ${uid}`;
    return { ok: true, points: paid[0].points };
  }

  if (b.action === "equip") {
    if (!owned) throw new HttpError(403, "Unlock this character first.");
    // Premium characters stay unlocked, but can only be worn while Premium is active
    if (c.premium && !isPremium(u)) throw new HttpError(403, "Renew Premium to wear this character.");
    await sql`UPDATE users SET character_id = ${c.id} WHERE id = ${uid}`;
    return { ok: true };
  }
  throw new HttpError(400, "Unknown action.");
});
