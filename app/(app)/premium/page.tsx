"use client";

import { useCallback, useEffect, useState } from "react";
import { useUser } from "@/components/AppShell";
import { Buddy } from "@/components/Avatar";
import { useCelebrate } from "@/components/Celebrate";
import { ErrorNote } from "@/components/ui";
import { api, prettyDay } from "@/lib/client";

type Week = { week: string; workouts: number; active_days: number; run_m: number; burned: number; eaten: number; water_ml: number };
type Status = { premium: boolean; until: string | null; source: string | null; stripe: boolean; canManage: boolean; insights: Week[] };

const PERKS = [
  { emoji: "⚡", title: "2× points", text: "Every quest and badge pays double. Level up faster and unlock characters sooner." },
  { emoji: "🧸", title: "Exclusive characters", text: "Unlock Cyber Peak and the Golden Champ - only for Premium members." },
  { emoji: "📊", title: "4-week insights", text: "See your weekly workouts, active days, km run, calories and water side by side." },
  { emoji: "👥", title: "Unlimited groups", text: "Create as many groups as you like (free members can create 2)." },
  { emoji: "👑", title: "Crown badge", text: "A gold ring and crown on your avatar so your crew knows you mean business." },
];

const COMPARE: [string, string, string][] = [
  ["Workout, run, food & water tracking", "✓", "✓"],
  ["Quests, badges & levels", "✓", "✓"],
  ["Points per quest", "1×", "2×"],
  ["Characters", "6", "All 8"],
  ["Groups you can create", "2", "Unlimited"],
  ["4-week insights report", "-", "✓"],
  ["Crown badge", "-", "✓"],
];

export default function PremiumPage() {
  const { refresh } = useUser();
  const [s, setS] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { celebrate, node } = useCelebrate();

  const load = useCallback(() => api<Status>("/api/premium").then(setS).catch((e) => setError(e.message)), []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("session_id");
    if (params.has("canceled")) setError("Checkout was canceled - no payment was taken.");
    const confirm = sessionId
      ? api<{ ok: boolean }>("/api/premium", { body: { action: "confirm", session_id: sessionId } })
          .then((r) => {
            if (r.ok) {
              celebrate({ emoji: "👑", title: "You're Premium!", text: "Double points are now active." });
              refresh();
            }
          })
          .catch((e) => setError(e.message))
          .finally(() => window.history.replaceState(null, "", "/premium"))
      : Promise.resolve();
    confirm.then(load);
  }, [load, celebrate, refresh]);

  async function act(action: "subscribe" | "manage" | "cancel") {
    setBusy(true);
    setError("");
    try {
      const r = await api<{ url?: string; demo?: boolean }>("/api/premium", { body: { action } });
      if (r.url) {
        window.location.href = r.url; // Stripe Checkout / billing portal
        return;
      }
      if (action === "subscribe") celebrate({ emoji: "👑", title: "You're Premium!", text: "Double points are now active." });
      await Promise.all([load(), refresh()]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="pb-4">
      {node}
      <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-zinc-900 via-zinc-800 to-black p-6 text-center text-white shadow-2xl">
        <div className="stripes absolute inset-0 opacity-40" />
        <div className="absolute -top-10 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-amber-400/30 blur-3xl" />
        <span className="absolute inset-y-0 left-0 w-1/3 bg-white/10 blur-md" style={{ animation: "shine 3.5s ease-in-out infinite" }} />
        <div className="relative">
          <div className="mx-auto flex w-fit items-end gap-1">
            <div className="-rotate-12"><Buddy size={64} character="cyber" mood="excited" /></div>
            <div className="animate-[float-y_3s_ease-in-out_infinite]"><Buddy size={96} character="gold" mood="excited" /></div>
          </div>
          <p className="mt-3 font-heavy text-4xl">
            PeakMe <span className="bg-gradient-to-r from-amber-200 via-amber-400 to-amber-600 bg-clip-text text-transparent">Premium</span>
          </p>
          <p className="mt-1 text-sm text-white/70">Train like a champ. Get rewarded like one.</p>
          <p className="mt-4 font-display text-5xl">
            $3<span className="font-sans text-lg font-bold text-white/60">/month</span>
          </p>
          <p className="text-xs text-white/50">Cancel anytime</p>
        </div>
      </section>

      <ErrorNote error={error} />

      {s?.premium ? (
        <div className="card mt-4 border-amber-400/50 text-center">
          <p className="text-4xl">👑</p>
          <p className="mt-1 font-heavy text-2xl">You&apos;re Premium</p>
          {s.until && <p className="text-sm text-fg/60">Active until {new Date(s.until).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}</p>}
          {s.source === "demo" && <p className="mt-2 rounded-xl bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300">Demo membership - no payment was taken.</p>}
          {s.canManage && <button className="btn-ghost mt-3 w-full" disabled={busy} onClick={() => act("manage")}>Manage subscription</button>}
          {s.source === "demo" && <button className="btn-ghost mt-3 w-full" disabled={busy} onClick={() => confirm("End your Premium demo?") && act("cancel")}>End demo membership</button>}
        </div>
      ) : (
        s && (
          <div className="mt-4">
            <button className="btn relative w-full overflow-hidden bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 py-4 text-lg text-black shadow-lg shadow-amber-500/30" disabled={busy} onClick={() => act("subscribe")}>
              <span className="absolute inset-y-0 left-0 w-1/3 bg-white/50 blur-md" style={{ animation: "shine 2.2s ease-in-out infinite" }} />
              <span className="relative">{busy ? "Loading..." : "👑 Go Premium - $3/month"}</span>
            </button>
            {!s.stripe && (
              <p className="mt-2 rounded-xl bg-amber-500/10 px-3 py-2 text-center text-xs font-semibold text-amber-700 dark:text-amber-300">
                Payments aren&apos;t connected yet, so this starts a free 30-day demo. No card is charged.
              </p>
            )}
            {s.stripe && <p className="mt-2 text-center text-xs text-fg/50">Secure checkout by Stripe.</p>}
          </div>
        )
      )}

      {s?.premium && s.insights.length > 0 && (
        <>
          <h2 className="section-title">📊 Your 4-week insights</h2>
          <div className="card overflow-x-auto p-0">
            <table className="w-full text-center text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-wider text-fg/50">
                  <th className="p-3 text-left">Week of</th>
                  <th>Lifts</th>
                  <th>Days</th>
                  <th>km</th>
                  <th>Burned</th>
                  <th className="pr-3">Water</th>
                </tr>
              </thead>
              <tbody>
                {s.insights.map((w, i) => (
                  <tr key={w.week} className={`border-t border-fg/5 ${i === s.insights.length - 1 ? "font-extrabold text-peak-500" : ""}`}>
                    <td className="p-3 text-left">{i === s.insights.length - 1 ? "This week" : prettyDay(w.week, { day: "numeric", month: "short" })}</td>
                    <td>{w.workouts}</td>
                    <td>{w.active_days}</td>
                    <td>{(w.run_m / 1000).toFixed(1)}</td>
                    <td>{w.burned}</td>
                    <td className="pr-3">{(w.water_ml / 1000).toFixed(1)}L</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <h2 className="section-title">What you get</h2>
      <div className="space-y-2">
        {PERKS.map((p, i) => (
          <div key={p.title} className="card flex items-start gap-3 p-3" style={{ animation: `rise-in .5s ease ${i * 0.07}s both` }}>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 text-xl shadow">{p.emoji}</div>
            <div>
              <p className="font-extrabold">{p.title}</p>
              <p className="text-sm text-fg/60">{p.text}</p>
            </div>
          </div>
        ))}
      </div>

      <h2 className="section-title">Free vs Premium</h2>
      <div className="card overflow-hidden p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[10px] uppercase tracking-wider text-fg/50">
              <th className="p-3 text-left">Feature</th>
              <th className="p-3">Free</th>
              <th className="p-3 text-amber-600 dark:text-amber-300">Premium</th>
            </tr>
          </thead>
          <tbody>
            {COMPARE.map(([f, a, b]) => (
              <tr key={f} className="border-t border-fg/5">
                <td className="p-3">{f}</td>
                <td className="p-3 text-center text-fg/60">{a}</td>
                <td className="p-3 text-center font-extrabold">{b}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
