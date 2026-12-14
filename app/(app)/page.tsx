"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useUser } from "@/components/AppShell";
import { DefaultBuddy } from "@/components/Avatar";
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

  const load = useCallback(() => api<DayData>(`/api/day?day=${today}`).then(setData).catch(() => {}), [today]);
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

  return (
    <div className="space-y-4 pb-4">
      <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-peak-500 to-peak-700 p-5 text-white shadow-xl shadow-peak-500/30">
        <p className="text-sm font-bold opacity-80">{prettyDay(today, { weekday: "long", day: "numeric", month: "long" })}</p>
        <h1 className="mt-1 text-2xl font-black">{greeting()},<br />{user.name.split(" ")[0]}! 👋</h1>
        <p className="mt-2 max-w-[60%] text-sm opacity-90">
          {t.burned > 0 ? `You've burned ${t.burned} kcal today. Keep climbing!` : "Ready to move? Every step counts."}
        </p>
        <div className="absolute -bottom-3 -right-2"><DefaultBuddy size={120} mood={t.burned > 0 ? "excited" : "happy"} /></div>
      </section>

      {/* Calories */}
      <section className="card flex items-center gap-4">
        <Ring value={t.consumed} max={goal} size={118}>
          <span className="text-2xl font-black">{t.consumed}</span>
          <span className="text-[10px] font-bold uppercase text-ink-900/50">of {goal} kcal</span>
        </Ring>
        <div className="flex-1 space-y-2 text-sm">
          <Row label="🍽️ Eaten" value={`${t.consumed} kcal`} />
          <Row label="🔥 Burned" value={`${t.burned} kcal`} />
          <Row label="⚖️ Net" value={`${net} kcal`} />
          <Link href="/track" className="inline-flex items-center font-bold text-peak-600">Log food <ChevronIcon className="h-4 w-4" /></Link>
        </div>
      </section>

      {/* Water */}
      <section className="card">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-extrabold">💧 Water</h2>
          <span className="text-sm font-bold text-ink-900/60">{(t.waterMl / 1000).toFixed(2)} / {(waterGoal / 1000).toFixed(1)} L</span>
        </div>
        <Bar value={t.waterMl} max={waterGoal} color="bg-sky-400" />
        <button className="btn-ghost mt-3 w-full py-2 text-sm" onClick={addWater}>+ 1 glass (250 ml)</button>
      </section>

      {/* Supplements */}
      <section className="card">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-extrabold">💊 Supplements</h2>
          <Link href="/track#supplements" className="text-sm font-bold text-peak-600">Manage</Link>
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
          <p className="text-sm text-ink-900/50">Add protein powder, vitamins and more in Track.</p>
        )}
      </section>

      {/* Up next */}
      <section className="card">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-extrabold">📅 Up next</h2>
          <Link href="/schedule" className="text-sm font-bold text-peak-600">Calendar</Link>
        </div>
        {data?.upcoming.length ? (
          <ul className="space-y-2">
            {data.upcoming.map((s) => (
              <li key={s.id} className="flex items-center gap-3 rounded-2xl bg-ink-900/5 p-3">
                <div className="w-14 text-center">
                  <p className="text-[10px] font-bold uppercase text-peak-600">{prettyDay(s.day, { weekday: "short" })}</p>
                  <p className="text-xl font-black leading-none">{prettyDay(s.day, { day: "numeric" })}</p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{s.title}</p>
                  <p className="truncate text-xs text-ink-900/60">
                    {prettyTime(s.start_time)}{s.location ? ` · ${s.location}` : ""}{s.group_name ? ` · 👥 ${s.group_name}` : ""}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-900/50">Nothing planned yet - schedule your next gym day!</p>
        )}
      </section>

      {/* Quick actions + BMI */}
      <div className="grid grid-cols-2 gap-3">
        <Link href="/workouts" className="rounded-3xl bg-ink-900 p-4 text-white">
          <p className="text-2xl">🏋️</p>
          <p className="mt-2 font-extrabold">Log workout</p>
          <p className="text-xs opacity-60">{data?.workouts.length ?? 0} today</p>
        </Link>
        <Link href="/run" className="rounded-3xl bg-emerald-500 p-4 text-white">
          <p className="text-2xl">🏃</p>
          <p className="mt-2 font-extrabold">Start a run</p>
          <p className="text-xs opacity-80">{((data?.runs.reduce((a, r) => a + r.distance_m, 0) ?? 0) / 1000).toFixed(2)} km today</p>
        </Link>
      </div>

      <Link href="/profile" className="card flex items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl text-xl font-black text-white" style={{ background: cat.color }}>
          {b ?? "?"}
        </div>
        <div className="flex-1">
          <p className="text-xs font-bold uppercase text-ink-900/50">BMI</p>
          <p className="font-extrabold">{cat.label}</p>
          <p className="text-xs text-ink-900/60">{need ? `Your body needs ~${need.tdee} kcal/day` : "Add your body stats in your profile"}</p>
        </div>
        <ChevronIcon />
      </Link>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-ink-900/60">{label}</span>
      <span className="font-extrabold">{value}</span>
    </div>
  );
}
