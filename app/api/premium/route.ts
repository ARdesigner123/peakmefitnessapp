import { sql } from "@/lib/db";
import { body, handler, HttpError, requireUserId } from "@/lib/auth";
import { billingPortal, confirmCheckout, createCheckout, isPremium, refreshPremium, stripeEnabled } from "@/lib/premium";
import { getCharacter } from "@/lib/characters";

async function loadUser(uid: number) {
  const [u] = await sql`SELECT id, email, premium_until, premium_source, stripe_customer_id, stripe_subscription_id, character_id
    FROM users WHERE id = ${uid}`;
  if (!u) throw new HttpError(401, "Please log in.");
  return u;
}

export const GET = handler(async () => {
  const uid = await requireUserId();
  const u = await loadUser(uid);
  const premium = await refreshPremium(u);

  // Premium perk: 4-week insights
  let insights: unknown[] = [];
  if (premium) {
    insights = await sql`
      WITH weeks AS (
        SELECT generate_series(date_trunc('week', CURRENT_DATE) - interval '3 weeks', date_trunc('week', CURRENT_DATE), interval '1 week')::date AS ws
      )
      SELECT ws::text AS week,
        (SELECT COUNT(*)::int FROM workouts w WHERE w.user_id = ${uid} AND w.day BETWEEN ws AND ws + 6) AS workouts,
        (SELECT COUNT(DISTINCT day)::int FROM workouts w WHERE w.user_id = ${uid} AND w.day BETWEEN ws AND ws + 6) AS active_days,
        (SELECT COALESCE(SUM(distance_m),0)::float8 FROM runs r WHERE r.user_id = ${uid} AND r.day BETWEEN ws AND ws + 6) AS run_m,
        (SELECT COALESCE(SUM(calories),0)::int FROM workouts w WHERE w.user_id = ${uid} AND w.day BETWEEN ws AND ws + 6)
          + (SELECT COALESCE(SUM(calories),0)::int FROM runs r WHERE r.user_id = ${uid} AND r.day BETWEEN ws AND ws + 6) AS burned,
        (SELECT COALESCE(SUM(calories),0)::int FROM food_logs f WHERE f.user_id = ${uid} AND f.day BETWEEN ws AND ws + 6) AS eaten,
        (SELECT COALESCE(SUM(amount_ml),0)::int FROM water_logs l WHERE l.user_id = ${uid} AND l.day BETWEEN ws AND ws + 6) AS water_ml
      FROM weeks ORDER BY ws`;
  }

  return {
    premium,
    until: premium ? u.premium_until : null,
    source: u.premium_source,
    stripe: stripeEnabled(),
    canManage: !!u.stripe_customer_id && stripeEnabled(),
    insights,
  };
});

// Body: { action: 'subscribe' | 'confirm' | 'manage' | 'cancel', session_id? }
export const POST = handler(async (req: Request) => {
  const uid = await requireUserId();
  const b = await body(req);
  const u = await loadUser(uid);
  const origin = new URL(req.url).origin;

  switch (b.action) {
    case "subscribe": {
      if (isPremium(u)) throw new HttpError(409, "You're already Premium!");
      if (stripeEnabled()) return { url: await createCheckout(u, origin) };
      // Demo mode: no payment provider configured yet
      const until = new Date(Date.now() + 30 * 864e5).toISOString();
      await sql`UPDATE users SET premium_until = ${until}, premium_source = 'demo' WHERE id = ${uid}`;
      return { ok: true, demo: true };
    }
    case "confirm": {
      if (!stripeEnabled() || typeof b.session_id !== "string") throw new HttpError(400, "Nothing to confirm.");
      return { ok: await confirmCheckout(uid, b.session_id) };
    }
    case "manage": {
      if (!stripeEnabled() || !u.stripe_customer_id) throw new HttpError(400, "No subscription to manage.");
      return { url: await billingPortal(u.stripe_customer_id, origin) };
    }
    case "cancel": {
      if (u.premium_source !== "demo") throw new HttpError(400, "Manage your subscription in the billing portal.");
      await sql`UPDATE users SET premium_until = NULL, premium_source = NULL WHERE id = ${uid}`;
      // Take off a premium-only character
      if (getCharacter(u.character_id).premium) await sql`UPDATE users SET character_id = 'classic' WHERE id = ${uid}`;
      return { ok: true };
    }
  }
  throw new HttpError(400, "Unknown action.");
});
