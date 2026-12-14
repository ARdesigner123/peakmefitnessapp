import "server-only";
import { sql } from "./db";

export const PREMIUM_PRICE_CENTS = 300; // $3.00 / month

/** Real payments are on when a Stripe secret key is configured. Otherwise Premium runs in demo mode. */
export function stripeEnabled() {
  return !!process.env.STRIPE_SECRET_KEY;
}

type StripeObj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

async function stripe(path: string, init?: { method?: "GET" | "POST"; form?: Record<string, string> }): Promise<StripeObj> {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: init?.method ?? (init?.form ? "POST" : "GET"),
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      ...(init?.form ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
    },
    body: init?.form ? new URLSearchParams(init.form).toString() : undefined,
    cache: "no-store",
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || "Stripe request failed");
  return data;
}

function periodEnd(sub: StripeObj): Date | null {
  // Newer Stripe API versions put the period on the subscription item
  const ts = sub?.current_period_end ?? sub?.items?.data?.[0]?.current_period_end;
  return typeof ts === "number" ? new Date(ts * 1000) : null;
}

export async function createCheckout(user: { id?: number; email?: string; stripe_customer_id?: string | null }, origin: string) {
  const form: Record<string, string> = {
    mode: "subscription",
    "line_items[0][quantity]": "1",
    success_url: `${origin}/premium?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/premium?canceled=1`,
    client_reference_id: String(user.id),
    allow_promotion_codes: "true",
  };
  if (process.env.STRIPE_PRICE_ID) {
    form["line_items[0][price]"] = process.env.STRIPE_PRICE_ID;
  } else {
    form["line_items[0][price_data][currency]"] = "usd";
    form["line_items[0][price_data][unit_amount]"] = String(PREMIUM_PRICE_CENTS);
    form["line_items[0][price_data][recurring][interval]"] = "month";
    form["line_items[0][price_data][product_data][name]"] = "PeakMe Premium";
  }
  if (user.stripe_customer_id) form.customer = user.stripe_customer_id;
  else if (user.email) form.customer_email = user.email;
  const session = await stripe("checkout/sessions", { form });
  return session.url as string;
}

/** Called when Stripe sends the user back after paying. */
export async function confirmCheckout(uid: number, sessionId: string) {
  const s = await stripe(`checkout/sessions/${encodeURIComponent(sessionId)}?expand[]=subscription`);
  if (String(s.client_reference_id) !== String(uid)) throw new Error("This checkout belongs to another account.");
  if (s.status !== "complete" || !s.subscription) return false;
  const until = periodEnd(s.subscription) ?? new Date(Date.now() + 31 * 864e5);
  await sql`UPDATE users SET premium_until = ${until.toISOString()}, premium_source = 'stripe',
      stripe_customer_id = ${s.customer}, stripe_subscription_id = ${s.subscription.id}
    WHERE id = ${uid}`;
  return true;
}

/** Re-check an expired Stripe subscription (handles renewals and cancellations without webhooks). */
export async function refreshPremium(u: { id?: number; premium_until?: string | Date | null; premium_source?: string | null; stripe_subscription_id?: string | null }) {
  const until = u.premium_until ? new Date(u.premium_until) : null;
  if (until && until > new Date()) return true;
  if (u.premium_source !== "stripe" || !u.stripe_subscription_id || !stripeEnabled()) return false;
  try {
    const sub = await stripe(`subscriptions/${encodeURIComponent(u.stripe_subscription_id)}`);
    const end = periodEnd(sub);
    if (["active", "trialing"].includes(sub.status) && end && end > new Date()) {
      await sql`UPDATE users SET premium_until = ${end.toISOString()} WHERE id = ${u.id}`;
      return true;
    }
  } catch (e) {
    console.error("Premium refresh failed", e);
  }
  return false;
}

export async function billingPortal(customerId: string, origin: string) {
  const s = await stripe("billing_portal/sessions", { form: { customer: customerId, return_url: `${origin}/premium` } });
  return s.url as string;
}

export function isPremium(u: { premium_until?: string | Date | null } | undefined) {
  return !!u?.premium_until && new Date(u.premium_until) > new Date();
}
