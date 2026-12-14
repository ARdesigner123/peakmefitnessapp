"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useUser } from "@/components/AppShell";
import { Avatar } from "@/components/Avatar";
import { ErrorNote } from "@/components/ui";
import { api, resizeImage } from "@/lib/client";
import { ACTIVITY_LEVELS, bmi, bmiCategory, dailyCalories } from "@/lib/fitness";
import type { User } from "@/components/AppShell";

export default function ProfilePage() {
  const { user, setUser } = useUser();
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    name: user.name,
    height_cm: user.height_cm?.toString() ?? "",
    weight_kg: user.weight_kg?.toString() ?? "",
    age: user.age?.toString() ?? "",
    sex: user.sex ?? "",
    activity_level: user.activity_level ?? "moderate",
    calorie_goal: user.calorie_goal?.toString() ?? "",
    water_goal_ml: user.water_goal_ml?.toString() ?? "2500",
  });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  // Live preview while typing
  const preview = { height_cm: Number(form.height_cm) || null, weight_kg: Number(form.weight_kg) || null, age: Number(form.age) || null, sex: form.sex, activity_level: form.activity_level };
  const b = bmi(preview.height_cm, preview.weight_kg);
  const cat = bmiCategory(b);
  const need = dailyCalories(preview);

  async function patch(body: Record<string, unknown>) {
    setError("");
    const r = await api<{ user: User }>("/api/me", { method: "PATCH", body });
    setUser(r.user);
  }

  async function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const dataUrl = await resizeImage(file, 256);
      await patch({ avatar: dataUrl });
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await patch(form);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await api("/api/auth/logout", { method: "POST" });
    window.location.href = "/welcome";
  }

  // Position of the marker on the BMI scale (15 -> 40)
  const pct = b ? Math.min(100, Math.max(0, ((b - 15) / 25) * 100)) : null;

  return (
    <div className="pb-4">
      <div className="flex flex-col items-center pt-2 text-center">
        <div className="relative">
          <Avatar src={user.avatar} name={user.name} size={128} className="shadow-xl ring-4" />
          <button
            onClick={() => fileRef.current?.click()}
            className="absolute bottom-0 right-0 flex h-10 w-10 items-center justify-center rounded-full bg-peak-500 text-lg text-white shadow-lg ring-4 ring-coal-950"
            aria-label="Upload photo"
          >
            📷
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPhoto} />
        </div>
        <h1 className="mt-3 font-heavy text-3xl">{user.name}</h1>
        <p className="text-sm text-white/50">{user.email}</p>
        {user.avatar && <button className="mt-1 text-xs font-bold text-white/50 underline" onClick={() => patch({ avatar: null })}>Use the cute default avatar</button>}
      </div>

      {/* BMI */}
      <div className="card mt-5">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs font-bold uppercase text-white/50">BMI Index</p>
            <p className="text-4xl font-display font-normal tracking-wide" style={{ color: cat.color }}>{b ?? "--"}</p>
          </div>
          <span className="rounded-full px-3 py-1 text-sm font-bold text-white" style={{ background: cat.color }}>{cat.label}</span>
        </div>
        <div className="relative mt-3">
          <div className="flex h-3 overflow-hidden rounded-full">
            <div className="bg-sky-400" style={{ width: "14%" }} />
            <div className="bg-green-500" style={{ width: "26%" }} />
            <div className="bg-amber-500" style={{ width: "20%" }} />
            <div className="flex-1 bg-red-500" />
          </div>
          {pct !== null && <div className="absolute -top-1 h-5 w-5 -translate-x-1/2 rounded-full border-4 border-white bg-coal-700 shadow" style={{ left: `${pct}%` }} />}
          <div className="mt-1 flex justify-between text-[10px] font-bold text-white/40"><span>15</span><span>18.5</span><span>25</span><span>30</span><span>40</span></div>
        </div>
        <p className="mt-2 text-sm text-white/60">{cat.tip}</p>
        {need && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-peak-500/10 p-3"><p className="text-[10px] font-bold uppercase text-peak-300">At rest (BMR)</p><p className="text-xl font-display font-normal tracking-wide">{need.bmr} <span className="text-xs">kcal</span></p></div>
            <div className="rounded-2xl bg-peak-500/10 p-3"><p className="text-[10px] font-bold uppercase text-peak-300">Daily need</p><p className="text-xl font-display font-normal tracking-wide">{need.tdee} <span className="text-xs">kcal</span></p></div>
          </div>
        )}
      </div>

      <form onSubmit={save} className="card mt-4 space-y-3">
        <h2 className="font-extrabold">Body stats & goals</h2>
        <div>
          <label className="label">Name</label>
          <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Field label="Height cm" value={form.height_cm} onChange={(v) => setForm({ ...form, height_cm: v })} />
          <Field label="Weight kg" value={form.weight_kg} onChange={(v) => setForm({ ...form, weight_kg: v })} step="0.1" />
          <Field label="Age" value={form.age} onChange={(v) => setForm({ ...form, age: v })} />
        </div>
        <div>
          <label className="label">Sex (for calorie maths)</label>
          <div className="flex gap-2">
            {["male", "female", "other"].map((s) => (
              <button type="button" key={s} onClick={() => setForm({ ...form, sex: s })} className={`chip flex-1 capitalize ${form.sex === s ? "chip-on" : ""}`}>{s}</button>
            ))}
          </div>
        </div>
        <div>
          <label className="label">Activity level</label>
          <select className="input" value={form.activity_level} onChange={(e) => setForm({ ...form, activity_level: e.target.value })}>
            {Object.entries(ACTIVITY_LEVELS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Calorie goal" value={form.calorie_goal} placeholder={need ? String(need.tdee) : "auto"} onChange={(v) => setForm({ ...form, calorie_goal: v })} />
          <Field label="Water goal ml" value={form.water_goal_ml} onChange={(v) => setForm({ ...form, water_goal_ml: v })} />
        </div>
        <ErrorNote error={error} />
        <button className="btn-primary w-full" disabled={busy}>{saved ? "✓ Saved!" : busy ? "Saving..." : "Save profile"}</button>
      </form>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Link href="/welcome?tour=1" className="btn-ghost">🎓 Replay tour</Link>
        <button className="btn bg-red-500/10 text-red-400" onClick={logout}>Log out</button>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, step = "1", placeholder }: { label: string; value: string; onChange: (v: string) => void; step?: string; placeholder?: string }) {
  return (
    <div>
      <label className="label">{label}</label>
      <input className="input px-3" type="number" inputMode="decimal" min={0} step={step} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
