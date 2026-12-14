"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useUser } from "@/components/AppShell";
import { FlexArm } from "@/components/Logo";
import { ChevronIcon } from "@/components/Icons";
import { Bar, Ring } from "@/components/ui";
import { api, prettyDay, prettyTime, toDay } from "@/lib/client";
import { bmi, bmiCategory, dailyCalories } from "@/lib/fitness";
import type { DayData } from "@/lib/types";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default function HomePage() {
  const { user } = useUser();
  const [data, setData] = useState<DayData | null>(null);
  const today = toDay();

  const [quests, setQuests] = useState<Quest[] | null>(null);
  const load = useCallback(() => {
    api<DayData>(`/api/day?day=${today}`).then(setData).catch(() => {});
    api<{ daily: Quest[] }>(`/api/rewards?day=${today}`).then((r) => setQuests(r.daily)).catch(() => {});
  }, [today]);
  useEffect(() => { load(); }, [load]);

  const need = dailyCalories(user);
  const goal = user.calorie_goal || need?.tdee || 2000;
  const waterGoal = user.water_goal_ml || 2500;
  const b = bmi(user.height_cm, user.weight_kg);
  const cat = bmiCategory(b);

  async function addWater() {
    await api("/api/water", { body: { day: today, amount_ml: 250 } });
    load();
  }
  async function toggleSupp(id: number, taken: boolean) {
    setData((d) => d && { ...d, supplements: d.supplements.map((s) => (s.id === id ? { ...s, taken } : s)) });
    await api("/api/supplements/toggle", { body: { supplement_id: id, day: today, taken } });
  }

  const t = data?.totals ?? { consumed: 0, burned: 0, waterMl: 0 };
  const net = t.consumed - t.burned;
  const quote = QUOTES[new Date().getDate() % QUOTES.length];

  return (
    <div className="space-y-4 pb-4">
      <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-peak-500 via-peak-600 to-peak-700 p-5 text-white shadow-2xl shadow-peak-700/40">
        <div className="stripes absolute inset-0 opacity-60" />
        <div className="absolute -right-6 top-2 rotate-[-8deg] drop-shadow-[0_10px_20px_rgba(0,0,0,.35)]">
          <FlexArm size={112} />
        </div>
        <div className="relative">
          <p className="text-xs font-bold uppercase tracking-[0.2em] opacity-80">{prettyDay(today, { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1 className="mt-1 pr-20 font-heavy text-4xl leading-[0.95] drop-shadow">{greeting()},<br />{user.name.split(" ")[0]}!</h1>
          <p className="mt-2 max-w-[62%] text-sm font-semibold opacity-90">&ldquo;{quote}&rdquo;</p>
          <div className="mt-4 grid grid-cols-3 gap-2">
            <HeroStat value={t.burned} label="kcal burned" />
            <HeroStat value={data?.workouts.length ?? 0} label="exercises" />
            <HeroStat value={((data?.runs.reduce((a, r) => a + r.distance_m, 0) ?? 0) / 1000).toFixed(1)} label="km run" />
          </div>
        </div>
      </section>

      {/* Today's quests */}
      {quests && (
        <Link href="/rewards" className="card block">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-extrabold">🎯 Today&apos;s quests</h2>
            <span className="text-sm font-bold text-peak-500">
              {quests.filter((q) => q.done).length}/{quests.length} done <ChevronIcon className="inline h-4 w-4" />
            </span>
          </div>
          <div className="space-y-2">
            {quests.slice(0, 4).map((q) => (
              <div key={q.id} className="flex items-center gap-2 text-sm">
                <span className={`w-6 text-center ${q.done ? "" : "grayscale opacity-60"}`}>{q.emoji}</span>
                <span className={`w-28 truncate font-semibold ${q.claimed ? "text-fg/40 line-through" : ""}`}>{q.title}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-fg/10">
                  <div className={`h-full rounded-full ${q.done ? "bg-gradient-to-r from-peak-500 to-lime-400" : "bg-peak-500"}`} style={{ width: `${q.pct * 100}%` }} />
                </div>
                {q.claimed ? (
                  <span className="w-12 text-right text-emerald-500">✓</span>
                ) : q.done ? (
                  <span className="w-12 animate-pulse rounded-full bg-peak-500 py-0.5 text-center text-[10px] font-bold uppercase text-white">Claim</span>
                ) : (
                  <span className="w-12 text-right text-xs font-bold text-amber-600 dark:text-amber-300">+{q.points}</span>
                )}
              </div>
            ))}
          </div>
        </Link>
      )}

      {/* Calories */}
      <section className="card flex items-center gap-4">
        <Ring value={t.consumed} max={goal} size={118}>
          <span className="text-2xl font-display font-normal tracking-wide">{t.consumed}</span>
          <span className="text-[10px] font-bold uppercase text-fg/50">of {goal} kcal</span>
        </Ring>
        <div className="flex-1 space-y-2 text-sm">
          <Row label="🍽️ Eaten" value={`${t.consumed} kcal`} />
          <Row label="🔥 Burned" value={`${t.burned} kcal`} />
          <Row label="⚖️ Net" value={`${net} kcal`} />
          <Link href="/track" className="inline-flex items-center font-bold text-peak-400">Log food <ChevronIcon className="h-4 w-4" /></Link>
        </div>
      </section>

      {/* Water */}
      <section className="card">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-extrabold">💧 Water</h2>
          <span className="text-sm font-bold text-fg/60">{(t.waterMl / 1000).toFixed(2)} / {(waterGoal / 1000).toFixed(1)} L</span>
        </div>
        <Bar value={t.waterMl} max={waterGoal} color="bg-sky-400" />
        <button className="btn-ghost mt-3 w-full py-2 text-sm" onClick={addWater}>+ 1 glass (250 ml)</button>
      </section>

      {/* Supplements */}
      <section className="card">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-extrabold">💊 Supplements</h2>
          <Link href="/track#supplements" className="text-sm font-bold text-peak-400">Manage</Link>
        </div>
        {data?.supplements.length ? (
          <div className="flex flex-wrap gap-2">
            {data.supplements.map((s) => (
              <button key={s.id} onClick={() => toggleSupp(s.id, !s.taken)} className={`chip ${s.taken ? "chip-on" : ""}`}>
                {s.taken ? "✓ " : ""}{s.name}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-fg/50">Add protein powder, vitamins and more in Track.</p>
        )}
      </section>

      {/* Up next */}
      <section className="card">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-extrabold">📅 Up next</h2>
          <Link href="/schedule" className="text-sm font-bold text-peak-400">Calendar</Link>
        </div>
        {data?.upcoming.length ? (
          <ul className="space-y-2">
            {data.upcoming.map((s) => (
              <li key={s.id} className="flex items-center gap-3 rounded-2xl bg-fg/5 p-3">
                <div className="w-14 text-center">
                  <p className="text-[10px] font-bold uppercase text-peak-400">{prettyDay(s.day, { weekday: "short" })}</p>
                  <p className="text-xl font-display font-normal tracking-wide leading-none">{prettyDay(s.day, { day: "numeric" })}</p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{s.title}</p>
                  <p className="truncate text-xs text-fg/60">
                    {prettyTime(s.start_time)}{s.location ? ` · ${s.location}` : ""}{s.group_name ? ` · 👥 ${s.group_name}` : ""}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-fg/50">Nothing planned yet - schedule your next gym day!</p>
        )}
      </section>

      {/* Quick actions + BMI */}
      <div className="grid grid-cols-2 gap-3">
        <Link href="/workouts" className="relative overflow-hidden rounded-3xl border border-fg/10 bg-gradient-to-br from-coal-600 to-coal-800 p-4 text-fg">
          <div className="stripes absolute inset-0 opacity-50" />
          <p className="relative text-3xl">🏋️</p>
          <p className="relative mt-2 font-heavy text-xl leading-none">Hit the<br />weights</p>
          <p className="relative mt-1 text-xs font-bold text-volt">{data?.workouts.length ?? 0} logged today</p>
        </Link>
        <Link href="/run" className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-700 p-4 text-white">
          <div className="stripes absolute inset-0 opacity-50" />
          <p className="relative text-3xl">🏃</p>
          <p className="relative mt-2 font-heavy text-xl leading-none">Start<br />a run</p>
          <p className="relative mt-1 text-xs font-bold opacity-90">GPS tracking</p>
        </Link>
      </div>

      {!user.premium && (
        <Link href="/premium" className="relative block overflow-hidden rounded-3xl bg-gradient-to-r from-zinc-900 to-zinc-800 p-4 text-white shadow-lg">
          <span className="absolute inset-y-0 left-0 w-1/3 bg-amber-200/15 blur-md" style={{ animation: "shine 3s ease-in-out infinite" }} />
          <div className="relative flex items-center gap-3">
            <span className="text-3xl">👑</span>
            <div className="flex-1">
              <p className="font-heavy text-lg leading-none">
                Go <span className="text-amber-300">Premium</span>
              </p>
              <p className="mt-1 text-xs text-white/70">2× points, exclusive characters & insights</p>
            </div>
            <span className="rounded-full bg-gradient-to-r from-amber-300 to-amber-500 px-3 py-1.5 text-xs font-extrabold text-black">$3/mo</span>
          </div>
        </Link>
      )}

      <Link href="/profile" className="card flex items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl text-xl font-display font-normal tracking-wide text-white" style={{ background: cat.color }}>
          {b ?? "?"}
        </div>
        <div className="flex-1">
          <p className="text-xs font-bold uppercase text-fg/50">BMI</p>
          <p className="font-extrabold">{cat.label}</p>
          <p className="text-xs text-fg/60">{need ? `Your body needs ~${need.tdee} kcal/day` : "Add your body stats in your profile"}</p>
        </div>
        <ChevronIcon />
      </Link>
    </div>
  );
}

const QUOTES = [
  "Sweat now, shine later.",
  "Stronger than yesterday.",
  "The only bad workout is the one you skipped.",
  "Discipline beats motivation.",
  "Earn your rest day.",
  "Your body can stand almost anything. Train your mind.",
  "Lift heavy. Run far. Repeat.",
];

type Quest = { id: string; title: string; emoji: string; points: number; pct: number; done: boolean; claimed: boolean };

function HeroStat({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div className="rounded-2xl bg-black/25 px-2 py-2 text-center backdrop-blur-sm">
      <p className="font-display text-2xl leading-none tracking-wide">{value}</p>
      <p className="mt-1 text-[9px] font-bold uppercase tracking-wider opacity-80">{label}</p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-fg/60">{label}</span>
      <span className="font-extrabold">{value}</span>
    </div>
  );
}
