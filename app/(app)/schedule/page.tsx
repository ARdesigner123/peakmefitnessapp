"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronIcon, PlusIcon, TrashIcon } from "@/components/Icons";
import { Empty, ErrorNote, Sheet } from "@/components/ui";
import { api, parseDay, prettyDay, prettyTime, toDay } from "@/lib/client";
import { ACTIVITIES } from "@/lib/fitness";
import type { Session } from "@/lib/types";

type Group = { id: number; name: string };
const ACTIVITY_EMOJI: Record<string, string> = { Gym: "🏋️", Strength: "💪", Cardio: "❤️", Run: "🏃", Yoga: "🧘", Swim: "🏊", Cycling: "🚴", Class: "🤸", Other: "⭐" };
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const blank = (day: string) => ({ id: 0, title: "Gym session", activity: "Gym", location: "", day, start_time: "18:00", duration_min: "60", notes: "", group_id: "" });

export default function SchedulePage() {
  const today = toDay();
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [selected, setSelected] = useState(today);
  const [items, setItems] = useState<Session[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank(today));
  const [error, setError] = useState("");

  // Calendar grid (weeks start on Monday)
  const cells = useMemo(() => {
    const first = new Date(month);
    const offset = (first.getDay() + 6) % 7;
    const start = new Date(first);
    start.setDate(1 - offset);
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return { day: toDay(d), inMonth: d.getMonth() === month.getMonth(), date: d.getDate() };
    });
  }, [month]);

  const load = useCallback(() => {
    api<{ items: Session[] }>(`/api/schedules?from=${cells[0].day}&to=${cells[41].day}`).then((r) => setItems(r.items)).catch((e) => setError(e.message));
  }, [cells]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { api<{ groups: Group[] }>("/api/groups").then((r) => setGroups(r.groups)).catch(() => {}); }, []);

  const byDay = useMemo(() => {
    const m = new Map<string, Session[]>();
    items.forEach((s) => m.set(s.day, [...(m.get(s.day) ?? []), s]));
    return m;
  }, [items]);
  const dayItems = byDay.get(selected) ?? [];

  function openNew() {
    setForm(blank(selected < today ? today : selected));
    setError("");
    setOpen(true);
  }
  function openEdit(s: Session) {
    setForm({ id: s.id, title: s.title, activity: s.activity ?? "Gym", location: s.location ?? "", day: s.day, start_time: s.start_time, duration_min: String(s.duration_min), notes: s.notes ?? "", group_id: s.group_id ? String(s.group_id) : "" });
    setError("");
    setOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const payload = { ...form, group_id: form.group_id || null };
      if (form.id) await api("/api/schedules", { method: "PATCH", body: payload });
      else await api("/api/schedules", { body: payload });
      setOpen(false);
      setSelected(form.day);
      const d = parseDay(form.day);
      if (d.getMonth() !== month.getMonth() || d.getFullYear() !== month.getFullYear()) setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
      else load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function toggleDone(s: Session) {
    await api("/api/schedules", { method: "PATCH", body: { id: s.id, done: !s.done } });
    load();
  }
  async function remove(s: Session) {
    if (!confirm(`Delete "${s.title}"?`)) return;
    await api(`/api/schedules?id=${s.id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="pb-4">
      <div className="flex items-center justify-between">
        <h1 className="font-heavy text-3xl">Workout planner</h1>
        <button className="btn-primary py-2" onClick={openNew}><PlusIcon /> Plan</button>
      </div>

      <div className="card mt-4">
        <div className="mb-3 flex items-center justify-between">
          <button className="btn-ghost p-2" aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronIcon dir="left" /></button>
          <p className="font-display font-normal tracking-wide">{month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</p>
          <button className="btn-ghost p-2" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronIcon /></button>
        </div>
        <div className="grid grid-cols-7 text-center text-[10px] font-bold uppercase text-white/40">
          {WEEKDAYS.map((w) => <div key={w} className="pb-1">{w}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((c) => {
            const sessions = byDay.get(c.day) ?? [];
            const isSel = c.day === selected;
            return (
              <button
                key={c.day}
                onClick={() => setSelected(c.day)}
                className={`relative flex aspect-square flex-col items-center justify-center rounded-xl text-sm font-bold transition ${
                  isSel ? "bg-peak-500 text-white" : c.day === today ? "bg-peak-500/20 text-peak-300" : c.inMonth ? "hover:bg-white/5" : "text-white/25"
                }`}
              >
                {c.date}
                {sessions.length > 0 && (
                  <span className="absolute bottom-1 flex gap-0.5">
                    {sessions.slice(0, 3).map((s) => (
                      <span key={s.id} className={`h-1.5 w-1.5 rounded-full ${isSel ? "bg-coal-800" : s.done ? "bg-emerald-500" : "bg-peak-500"}`} />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <button className="mt-2 w-full text-center text-xs font-bold text-peak-400" onClick={() => { setSelected(today); const d = new Date(); setMonth(new Date(d.getFullYear(), d.getMonth(), 1)); }}>Jump to today</button>
      </div>

      <h2 className="section-title">{selected === today ? "Today" : prettyDay(selected, { weekday: "long", day: "numeric", month: "long" })}</h2>
      {dayItems.length === 0 && <Empty emoji="🗓️" text="No sessions planned for this day." />}
      <div className="space-y-2">
        {dayItems.map((s) => (
          <div key={s.id} className={`card flex items-center gap-3 p-3 ${s.done ? "opacity-60" : ""}`}>
            <button
              aria-label={s.done ? "Mark not done" : "Mark done"}
              onClick={() => toggleDone(s)}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-xl ${s.done ? "bg-emerald-500 text-white" : "bg-peak-500/10"}`}
            >
              {s.done ? "✓" : ACTIVITY_EMOJI[s.activity ?? "Other"] ?? "⭐"}
            </button>
            <button className="min-w-0 flex-1 text-left" onClick={() => openEdit(s)}>
              <p className={`truncate font-extrabold ${s.done ? "line-through" : ""}`}>{s.title}</p>
              <p className="truncate text-xs text-white/60">
                {prettyTime(s.start_time)} · {s.duration_min} min{s.location ? ` · 📍 ${s.location}` : ""}
              </p>
              {s.group_name && <p className="mt-0.5 text-xs font-bold text-volt">👥 Shared with {s.group_name}</p>}
            </button>
            <button aria-label="Delete" className="text-white/30 hover:text-red-500" onClick={() => remove(s)}><TrashIcon /></button>
          </div>
        ))}
      </div>

      <Sheet open={open} onClose={() => setOpen(false)} title={form.id ? "Edit session" : "Plan a session"}>
        <form className="space-y-3" onSubmit={save}>
          <div className="flex flex-wrap gap-1.5">
            {ACTIVITIES.map((a) => (
              <button
                type="button"
                key={a}
                className={`chip ${form.activity === a ? "chip-on" : ""}`}
                onClick={() => setForm({ ...form, activity: a, title: !form.id && (form.title === "" || form.title.endsWith(" session")) ? `${a} session` : form.title })}
              >
                {ACTIVITY_EMOJI[a]} {a}
              </button>
            ))}
          </div>
          <div>
            <label className="label">Title</label>
            <input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="label">Day</label>
              <input className="input px-3" type="date" required value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })} />
            </div>
            <div>
              <label className="label">Time</label>
              <input className="input px-3" type="time" required value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="label">Minutes</label>
              <input className="input px-3" type="number" min={5} value={form.duration_min} onChange={(e) => setForm({ ...form, duration_min: e.target.value })} />
            </div>
            <div>
              <label className="label">Location</label>
              <input className="input px-3" placeholder="e.g. Anytime Fitness" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label">Share with group</label>
            <select className="input" value={form.group_id} onChange={(e) => setForm({ ...form, group_id: e.target.value })}>
              <option value="">Just me (private)</option>
              {groups.map((g) => <option key={g.id} value={g.id}>👥 {g.name}</option>)}
            </select>
            {form.group_id && <p className="mt-1 text-xs text-white/50">Members of this group will see when you plan to train.</p>}
          </div>
          <input className="input" placeholder="Notes (optional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <ErrorNote error={error} />
          <button className="btn-primary w-full">{form.id ? "Save changes" : "Add to calendar"}</button>
        </form>
      </Sheet>
    </div>
  );
}
