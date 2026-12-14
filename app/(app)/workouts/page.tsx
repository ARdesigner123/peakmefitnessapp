"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useUser } from "@/components/AppShell";
import { PlusIcon, TrashIcon } from "@/components/Icons";
import { Empty, ErrorNote, Sheet } from "@/components/ui";
import { addDays, api, prettyDay, toDay } from "@/lib/client";
import { EXERCISES, findExercise, workoutCalories } from "@/lib/fitness";
import type { Workout } from "@/lib/types";

type Data = {
  history: Workout[];
  bests: { exercise: string; best_weight: number | null; best_reps: number | null; times: number }[];
  week: { day: string; calories: number }[];
};

const CATEGORIES = ["Strength", "Bodyweight", "Cardio", "Flexibility"] as const;

export default function WorkoutsPage() {
  const { user } = useUser();
  const [data, setData] = useState<Data | null>(null);
  const [open, setOpen] = useState(false);
  const [cat, setCat] = useState<string>("Strength");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ exercise: "", custom: "", sets: "3", reps: "10", weight_kg: "", duration_min: "", notes: "", day: toDay() });

  const load = useCallback(() => api<Data>("/api/workouts").then(setData).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const exerciseName = form.exercise === "__custom" ? form.custom.trim() : form.exercise;
  const isCardio = ["Cardio", "Flexibility"].includes(findExercise(exerciseName)?.category ?? "");
  const estimate = exerciseName
    ? workoutCalories({ exercise: exerciseName, weightKg: user.weight_kg, durationMin: Number(form.duration_min) || null, sets: Number(form.sets) || null })
    : null;

  function startLog(name?: string) {
    const ex = name ? findExercise(name) : undefined;
    setForm({ exercise: name ?? "", custom: "", sets: "3", reps: "10", weight_kg: "", duration_min: ex && ["Cardio", "Flexibility"].includes(ex.category) ? "30" : "", notes: "", day: toDay() });
    if (ex) setCat(ex.category);
    setError("");
    setOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!exerciseName) return setError("Pick an exercise first.");
    setBusy(true);
    setError("");
    try {
      await api("/api/workouts", {
        body: {
          exercise: exerciseName,
          day: form.day,
          sets: isCardio ? null : form.sets,
          reps: isCardio ? null : form.reps,
          weight_kg: isCardio ? null : form.weight_kg,
          duration_min: form.duration_min,
          notes: form.notes,
        },
      });
      setOpen(false);
      load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: number) {
    await api(`/api/workouts?id=${id}`, { method: "DELETE" });
    load();
  }

  // Last 14 days of calories burned (workouts + runs)
  const chart = useMemo(() => {
    const today = toDay();
    const map = new Map(data?.week.map((w) => [w.day, w.calories]) ?? []);
    return Array.from({ length: 14 }, (_, i) => {
      const d = addDays(today, i - 13);
      return { day: d, calories: map.get(d) ?? 0 };
    });
  }, [data]);
  const max = Math.max(100, ...chart.map((c) => c.calories));

  const grouped = useMemo(() => {
    const g = new Map<string, Workout[]>();
    data?.history.forEach((w) => g.set(w.day!, [...(g.get(w.day!) ?? []), w]));
    return [...g.entries()];
  }, [data]);

  return (
    <div className="pb-4">
      <div className="flex items-center justify-between">
        <h1 className="font-heavy text-3xl">Training log</h1>
        <button className="btn-primary py-2" onClick={() => startLog()}><PlusIcon /> Log</button>
      </div>

      <div className="card mt-4">
        <p className="text-xs font-bold uppercase text-white/50">🔥 Calories burned · last 14 days</p>
        <div className="mt-3 flex h-28 items-end gap-1">
          {chart.map((c) => (
            <div key={c.day} className="group relative flex h-full flex-1 flex-col items-center justify-end">
              <div
                className={`w-full rounded-t-md ${c.day === toDay() ? "bg-gradient-to-t from-peak-600 to-volt" : "bg-gradient-to-t from-peak-700 to-peak-400"}`}
                style={{ height: `${Math.max(3, (c.calories / max) * 100)}%` }}
                title={`${prettyDay(c.day)}: ${c.calories} kcal`}
              />
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[10px] font-bold text-white/40">
          <span>{prettyDay(chart[0].day, { day: "numeric", month: "short" })}</span>
          <span>Today</span>
        </div>
      </div>

      <h2 className="section-title">⚡ Quick log</h2>
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {["Bench Press", "Push Ups", "Shoulder Press", "Lat Pulldown", "Chest Press", "Weight Lifting (general)", "Squat", "Deadlift"].map((n) => (
          <button key={n} onClick={() => startLog(n)} className="shrink-0 rounded-2xl bg-coal-800 px-3 py-2 text-sm font-bold shadow-sm">
            {findExercise(n)?.emoji} {n.replace(" (general)", "")}
          </button>
        ))}
      </div>

      {!!data?.bests.length && (
        <>
          <h2 className="section-title">🏆 Personal bests</h2>
          <div className="grid grid-cols-2 gap-2">
            {data.bests.slice(0, 6).map((b) => (
              <div key={b.exercise} className="rounded-2xl bg-coal-700 p-3 text-white">
                <p className="truncate text-xs font-bold opacity-60">{b.exercise}</p>
                <p className="text-lg font-display font-normal tracking-wide">
                  {b.best_weight ? `${b.best_weight} kg` : b.best_reps ? `${b.best_reps} reps` : `${b.times}x`}
                </p>
                <p className="text-[10px] opacity-50">logged {b.times} time{b.times === 1 ? "" : "s"}</p>
              </div>
            ))}
          </div>
        </>
      )}

      <h2 className="section-title">📒 History</h2>
      {grouped.length === 0 && <Empty emoji="🏋️" text="No workouts yet. Tap Log to record your first one!" />}
      <div className="space-y-3">
        {grouped.map(([day, items]) => (
          <div key={day} className="card">
            <div className="mb-2 flex justify-between text-sm">
              <b>{day === toDay() ? "Today" : prettyDay(day)}</b>
              <span className="font-bold text-peak-400">{items.reduce((a, w) => a + w.calories, 0)} kcal</span>
            </div>
            {items.map((w) => (
              <div key={w.id} className="flex items-center gap-3 border-t border-white/5 py-2">
                <span className="text-2xl">{findExercise(w.exercise)?.emoji ?? "💪"}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{w.exercise}</p>
                  <p className="text-xs text-white/60">
                    {[
                      w.sets && w.reps ? `${w.sets} × ${w.reps}` : null,
                      w.weight_kg ? `${w.weight_kg} kg` : null,
                      w.duration_min ? `${Math.round(w.duration_min)} min` : null,
                      `${w.calories} kcal`,
                    ].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <button aria-label="Delete workout" className="text-white/30 hover:text-red-500" onClick={() => remove(w.id)}><TrashIcon /></button>
              </div>
            ))}
          </div>
        ))}
      </div>

      <Sheet open={open} onClose={() => setOpen(false)} title="Log a workout">
        <form onSubmit={save} className="space-y-4">
          <div className="flex gap-1.5 overflow-x-auto">
            {CATEGORIES.map((c) => (
              <button type="button" key={c} onClick={() => setCat(c)} className={`chip shrink-0 ${cat === c ? "chip-on" : ""}`}>{c}</button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {EXERCISES.filter((e) => e.category === cat).map((e) => (
              <button
                type="button"
                key={e.name}
                onClick={() => setForm({ ...form, exercise: e.name, duration_min: ["Cardio", "Flexibility"].includes(e.category) ? form.duration_min || "30" : form.duration_min })}
                className={`rounded-2xl border-2 px-3 py-2 text-left text-sm font-bold transition ${form.exercise === e.name ? "border-peak-500 bg-peak-500/10" : "border-white/10"}`}
              >
                {e.emoji} {e.name}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setForm({ ...form, exercise: "__custom" })}
              className={`rounded-2xl border-2 border-dashed px-3 py-2 text-left text-sm font-bold ${form.exercise === "__custom" ? "border-peak-500 bg-peak-500/10" : "border-white/15"}`}
            >
              ✏️ Other...
            </button>
          </div>
          {form.exercise === "__custom" && (
            <input className="input" placeholder="Exercise name" value={form.custom} onChange={(e) => setForm({ ...form, custom: e.target.value })} />
          )}

          {!isCardio && (
            <div className="grid grid-cols-3 gap-2">
              <Num label="Sets" value={form.sets} onChange={(v) => setForm({ ...form, sets: v })} />
              <Num label="Reps" value={form.reps} onChange={(v) => setForm({ ...form, reps: v })} />
              <Num label="Weight kg" value={form.weight_kg} onChange={(v) => setForm({ ...form, weight_kg: v })} step="0.5" />
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Num label={isCardio ? "Minutes" : "Minutes (optional)"} value={form.duration_min} onChange={(v) => setForm({ ...form, duration_min: v })} />
            <div>
              <label className="label">Date</label>
              <input className="input" type="date" max={toDay()} value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })} />
            </div>
          </div>
          <input className="input" placeholder="Notes (optional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          {estimate && (
            <p className="rounded-2xl bg-peak-500/10 px-4 py-3 text-sm font-bold text-peak-300">
              🔥 About {estimate.calories} kcal ({estimate.minutes} min{user.weight_kg ? "" : ", add your weight in Profile for accuracy"})
            </p>
          )}
          <ErrorNote error={error} />
          <button className="btn-primary w-full" disabled={busy || !exerciseName}>{busy ? "Saving..." : "Save workout"}</button>
        </form>
      </Sheet>
    </div>
  );
}

function Num({ label, value, onChange, step = "1" }: { label: string; value: string; onChange: (v: string) => void; step?: string }) {
  return (
    <div>
      <label className="label">{label}</label>
      <input className="input px-3" type="number" inputMode="decimal" min={0} step={step} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
