"use client";

import { useCallback, useEffect, useState } from "react";
import { useUser } from "@/components/AppShell";
import { ChevronIcon, TrashIcon } from "@/components/Icons";
import { Bar, Empty, ErrorNote, Ring, Sheet } from "@/components/ui";
import { addDays, api, prettyDay, toDay } from "@/lib/client";
import { dailyCalories, SUPPLEMENT_PRESETS } from "@/lib/fitness";
import type { DayData } from "@/lib/types";

const MEALS = ["breakfast", "lunch", "dinner", "snack"] as const;
const MEAL_EMOJI: Record<string, string> = { breakfast: "🥣", lunch: "🥗", dinner: "🍝", snack: "🍎" };
const QUICK_FOODS = [
  { name: "Chicken breast (150g)", calories: 248 },
  { name: "Rice (1 cup)", calories: 205 },
  { name: "Egg", calories: 78 },
  { name: "Banana", calories: 105 },
  { name: "Oatmeal (1 cup)", calories: 158 },
  { name: "Protein shake", calories: 120 },
  { name: "Salad bowl", calories: 150 },
  { name: "Greek yogurt", calories: 100 },
];

export default function TrackPage() {
  const { user } = useUser();
  const [day, setDay] = useState(toDay());
  const [data, setData] = useState<DayData | null>(null);
  const [foodOpen, setFoodOpen] = useState(false);
  const [suppOpen, setSuppOpen] = useState(false);
  const [food, setFood] = useState({ name: "", calories: "", meal: "breakfast" as string });
  const [supp, setSupp] = useState({ name: "", dose: "" });
  const [customWater, setCustomWater] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(() => api<DayData>(`/api/day?day=${day}`).then(setData).catch((e) => setError(e.message)), [day]);
  useEffect(() => { load(); }, [load]);

  const goal = user.calorie_goal || dailyCalories(user)?.tdee || 2000;
  const waterGoal = user.water_goal_ml || 2500;
  const t = data?.totals ?? { consumed: 0, burned: 0, waterMl: 0 };
  const isToday = day === toDay();

  async function run(fn: () => Promise<unknown>) {
    setError("");
    try { await fn(); await load(); } catch (e) { setError((e as Error).message); }
  }

  async function addFood(e: React.FormEvent) {
    e.preventDefault();
    await run(() => api("/api/food", { body: { ...food, day } }));
    setFood({ name: "", calories: "", meal: food.meal });
    setFoodOpen(false);
  }

  async function addSupp(name: string, dose: string) {
    await run(() => api("/api/supplements", { body: { name, dose } }));
    setSupp({ name: "", dose: "" });
    setSuppOpen(false);
  }

  return (
    <div className="pb-4">
      {/* Day switcher */}
      <div className="flex items-center justify-between">
        <button className="btn-ghost p-2" aria-label="Previous day" onClick={() => setDay(addDays(day, -1))}><ChevronIcon dir="left" /></button>
        <div className="text-center">
          <p className="text-lg font-display font-normal tracking-wide">{isToday ? "Today" : prettyDay(day, { weekday: "long" })}</p>
          <p className="text-xs font-bold text-white/50">{prettyDay(day, { day: "numeric", month: "long", year: "numeric" })}</p>
        </div>
        <button className="btn-ghost p-2" aria-label="Next day" disabled={isToday} onClick={() => setDay(addDays(day, 1))}><ChevronIcon /></button>
      </div>
      <ErrorNote error={error} />

      {/* Calories */}
      <h2 className="section-title">🔥 Calories</h2>
      <div className="card">
        <div className="flex items-center justify-around">
          <Ring value={t.consumed} max={goal} size={100} stroke={10}>
            <span className="text-xl font-display font-normal tracking-wide">{t.consumed}</span>
            <span className="text-[10px] font-bold uppercase text-white/50">eaten</span>
          </Ring>
          <Ring value={t.burned} max={Math.max(500, t.burned)} size={100} stroke={10} color="#22c55e">
            <span className="text-xl font-display font-normal tracking-wide">{t.burned}</span>
            <span className="text-[10px] font-bold uppercase text-white/50">burned</span>
          </Ring>
          <div className="text-center">
            <p className="text-xs font-bold uppercase text-white/50">Left</p>
            <p className="text-2xl font-display font-normal tracking-wide text-peak-400">{Math.max(0, goal - t.consumed + t.burned)}</p>
            <p className="text-[10px] font-bold text-white/40">goal {goal}</p>
          </div>
        </div>
        <p className="mt-3 text-center text-xs text-white/50">Burned = workouts + runs logged this day</p>
      </div>

      {MEALS.map((meal) => {
        const items = data?.food.filter((f) => f.meal === meal) ?? [];
        return (
          <div key={meal} className="card mt-3">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold capitalize">{MEAL_EMOJI[meal]} {meal}</h3>
              <button className="text-sm font-bold text-peak-400" onClick={() => { setFood({ name: "", calories: "", meal }); setFoodOpen(true); }}>+ Add</button>
            </div>
            {items.map((f) => (
              <div key={f.id} className="mt-2 flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-sm">
                <span className="font-semibold">{f.name}</span>
                <span className="flex items-center gap-3">
                  <b>{f.calories} kcal</b>
                  <button aria-label="Delete" className="text-white/40 hover:text-red-500" onClick={() => run(() => api(`/api/food?id=${f.id}`, { method: "DELETE" }))}><TrashIcon /></button>
                </span>
              </div>
            ))}
          </div>
        );
      })}

      {/* Water */}
      <h2 className="section-title">💧 Water intake</h2>
      <div className="card">
        <div className="flex items-end justify-between">
          <p className="text-3xl font-display font-normal tracking-wide text-sky-400">{t.waterMl}<span className="text-base text-white/50"> / {waterGoal} ml</span></p>
          <p className="text-sm font-bold text-white/60">{Math.round((t.waterMl / waterGoal) * 100)}%</p>
        </div>
        <div className="mt-2"><Bar value={t.waterMl} max={waterGoal} color="bg-sky-400" /></div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {Array.from({ length: Math.max(8, Math.ceil(waterGoal / 250)) }).map((_, i) => (
            <span key={i} className={`text-2xl transition ${i < Math.floor(t.waterMl / 250) ? "" : "opacity-20 grayscale"}`}>🥛</span>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[150, 250, 500].map((ml) => (
            <button key={ml} className="btn-ghost py-2 text-sm" onClick={() => run(() => api("/api/water", { body: { day, amount_ml: ml } }))}>+{ml} ml</button>
          ))}
        </div>
        <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (customWater) run(() => api("/api/water", { body: { day, amount_ml: customWater } })).then(() => setCustomWater("")); }}>
          <input className="input py-2" type="number" inputMode="numeric" placeholder="Custom ml" value={customWater} onChange={(e) => setCustomWater(e.target.value)} />
          <button className="btn-dark py-2">Add</button>
        </form>
        {!!data?.water.length && (
          <button
            className="mt-2 text-sm font-bold text-white/50"
            onClick={() => run(() => api(`/api/water?id=${data.water[data.water.length - 1].id}`, { method: "DELETE" }))}
          >
            Undo last ({data.water[data.water.length - 1].amount_ml} ml)
          </button>
        )}
      </div>

      {/* Supplements */}
      <h2 id="supplements" className="section-title scroll-mt-24">💊 Supplements</h2>
      <div className="card">
        {data?.supplements.length ? (
          <ul className="space-y-2">
            {data.supplements.map((s) => (
              <li key={s.id} className="flex items-center gap-3">
                <button
                  aria-label={s.taken ? `Mark ${s.name} not taken` : `Mark ${s.name} taken`}
                  onClick={() => run(() => api("/api/supplements/toggle", { body: { supplement_id: s.id, day, taken: !s.taken } }))}
                  className={`flex h-8 w-8 items-center justify-center rounded-xl border-2 text-white transition ${s.taken ? "border-peak-500 bg-peak-500" : "border-white/15"}`}
                >
                  {s.taken && "✓"}
                </button>
                <div className="flex-1">
                  <p className={`font-bold ${s.taken ? "text-white/40 line-through" : ""}`}>{s.name}</p>
                  {s.dose && <p className="text-xs text-white/50">{s.dose}</p>}
                </div>
                <button aria-label="Remove supplement" className="text-white/30 hover:text-red-500" onClick={() => { if (confirm(`Remove ${s.name}?`)) run(() => api(`/api/supplements?id=${s.id}`, { method: "DELETE" })); }}><TrashIcon /></button>
              </li>
            ))}
          </ul>
        ) : (
          <Empty emoji="💊" text="No supplements yet. Add protein powder, creatine, vitamins..." />
        )}
        <button className="btn-ghost mt-3 w-full py-2 text-sm" onClick={() => setSuppOpen(true)}>+ Add supplement</button>
      </div>

      <Sheet open={foodOpen} onClose={() => setFoodOpen(false)} title={`Add to ${food.meal}`}>
        <div className="mb-4 flex flex-wrap gap-2">
          {QUICK_FOODS.map((q) => (
            <button key={q.name} type="button" className="chip" onClick={() => setFood({ ...food, name: q.name, calories: String(q.calories) })}>
              {q.name} · {q.calories}
            </button>
          ))}
        </div>
        <form onSubmit={addFood} className="space-y-3">
          <div>
            <label className="label">Food</label>
            <input className="input" required value={food.name} onChange={(e) => setFood({ ...food, name: e.target.value })} placeholder="e.g. Chicken rice" />
          </div>
          <div>
            <label className="label">Calories (kcal)</label>
            <input className="input" required type="number" inputMode="numeric" min={0} value={food.calories} onChange={(e) => setFood({ ...food, calories: e.target.value })} />
          </div>
          <div className="flex gap-2">
            {MEALS.map((m) => (
              <button type="button" key={m} onClick={() => setFood({ ...food, meal: m })} className={`chip flex-1 capitalize ${food.meal === m ? "chip-on" : ""}`}>{m}</button>
            ))}
          </div>
          <button className="btn-primary w-full">Save</button>
        </form>
      </Sheet>

      <Sheet open={suppOpen} onClose={() => setSuppOpen(false)} title="Add supplement">
        <p className="label">Popular</p>
        <div className="mb-4 flex flex-wrap gap-2">
          {SUPPLEMENT_PRESETS.map((p) => (
            <button key={p.name} className="chip" onClick={() => addSupp(p.name, p.dose)}>{p.name}</button>
          ))}
        </div>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); addSupp(supp.name, supp.dose); }}>
          <input className="input" required placeholder="Name (e.g. Zinc)" value={supp.name} onChange={(e) => setSupp({ ...supp, name: e.target.value })} />
          <input className="input" placeholder="Dose (e.g. 15mg)" value={supp.dose} onChange={(e) => setSupp({ ...supp, dose: e.target.value })} />
          <button className="btn-primary w-full">Add</button>
        </form>
      </Sheet>
    </div>
  );
}
