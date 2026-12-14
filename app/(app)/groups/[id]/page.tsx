"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { ChevronIcon } from "@/components/Icons";
import { Empty, ErrorNote } from "@/components/ui";
import { api, prettyDay, prettyTime, toDay } from "@/lib/client";

type Member = { id: number; name: string; avatar: string | null; character_id: string | null; premium: boolean; role: string };
type GroupSession = {
  id: number; title: string; activity: string | null; location: string | null; day: string; start_time: string;
  duration_min: number; done: boolean; user_id: number; user_name: string; user_avatar: string | null; user_character: string | null;
};
type MemberStats = {
  user_id: number; workouts_7d: number; workouts_30d: number; workout_kcal_30d: number; runs_30d: number;
  run_m_30d: number; run_kcal_30d: number; upcoming: number; last_active: string | null; top_exercises: string | null;
};
type Activity = { kind: "workout" | "run"; day: string; user_name: string; label: string; sets: number | null; reps: number | null; weight_kg: number | null; distance_m: number | null; calories: number };
type Data = {
  group: { id: number; name: string; description: string | null; invite_code: string | null; owner_id: number };
  me: { id: number; role: string; isOwner: boolean };
  members: Member[];
  sessions: GroupSession[];
  stats: MemberStats[];
  activity: Activity[];
};

export default function GroupPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [data, setData] = useState<Data | null>(null);
  const [tab, setTab] = useState<"schedule" | "members" | "stats">("schedule");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const load = useCallback(() => api<Data>(`/api/groups/${id}`).then(setData).catch((e) => setError(e.message)), [id]);
  useEffect(() => { load(); }, [load]);

  const isAdmin = data?.me.role === "admin";
  const statsBy = useMemo(() => new Map(data?.stats.map((s) => [s.user_id, s]) ?? []), [data]);
  const sessionsByDay = useMemo(() => {
    const m = new Map<string, GroupSession[]>();
    data?.sessions.filter((s) => s.day >= toDay()).forEach((s) => m.set(s.day, [...(m.get(s.day) ?? []), s]));
    return [...m.entries()];
  }, [data]);

  async function act(fn: () => Promise<unknown>) {
    setError("");
    try { await fn(); await load(); } catch (e) { setError((e as Error).message); }
  }

  if (!data) {
    return error ? (
      <div className="pt-10 text-center"><ErrorNote error={error} /><Link href="/groups" className="btn-ghost mt-4">Back to groups</Link></div>
    ) : <p className="pt-10 text-center text-fg/50">Loading...</p>;
  }

  const { group, me, members } = data;

  return (
    <div className="pb-4">
      <Link href="/groups" className="inline-flex items-center text-sm font-bold text-fg/50"><ChevronIcon dir="left" className="h-4 w-4" /> Groups</Link>
      <div className="relative mt-2 overflow-hidden rounded-[2rem] bg-gradient-to-br from-peak-600 to-red-900 p-5 text-white shadow-2xl shadow-peak-700/30">
        <div className="stripes pointer-events-none absolute inset-0 opacity-50" />
        <h1 className="relative font-heavy text-3xl">{group.name}</h1>
        {group.description && <p className="relative mt-1 text-sm opacity-90">{group.description}</p>}
        <div className="relative mt-3 flex -space-x-2">
          {members.slice(0, 8).map((m) => <Avatar key={m.id} src={m.avatar} character={m.character_id} name={m.name} size={34} />)}
          {members.length > 8 && <span className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-black/40 text-xs font-bold ring-2 ring-coal-800">+{members.length - 8}</span>}
        </div>
        {group.invite_code && (
          <button
            className="relative mt-4 flex w-full items-center justify-between rounded-2xl border border-volt/40 bg-black/30 px-4 py-3 text-left"
            onClick={() => { navigator.clipboard?.writeText(group.invite_code!); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
          >
            <span>
              <span className="block text-[10px] font-bold uppercase text-volt">Invite code (tap to copy)</span>
              <span className="text-2xl font-display font-normal tracking-wide tracking-[0.25em]">{group.invite_code}</span>
            </span>
            <span className="text-sm font-bold">{copied ? "Copied!" : "📋"}</span>
          </button>
        )}
      </div>

      <div className="mt-4 flex rounded-2xl bg-fg/5 p-1">
        {(["schedule", "members", ...(isAdmin ? ["stats"] : [])] as const).map((t) => (
          <button key={t} onClick={() => setTab(t as typeof tab)} className={`flex-1 rounded-xl py-2 text-sm font-bold capitalize transition ${tab === t ? "bg-peak-500 text-white shadow" : "text-fg/50"}`}>
            {t === "stats" ? "⭐ Admin stats" : t}
          </button>
        ))}
      </div>
      <ErrorNote error={error} />

      {tab === "schedule" && (
        <div className="mt-4">
          <p className="mb-3 text-sm text-fg/60">Who&apos;s training when. Add a session in <Link href="/schedule" className="font-bold text-peak-400">Plan</Link> and share it with this group.</p>
          {sessionsByDay.length === 0 && <Empty emoji="📅" text="No upcoming shared sessions yet." />}
          <div className="space-y-4">
            {sessionsByDay.map(([day, list]) => (
              <div key={day}>
                <p className="mb-2 text-sm font-display font-normal tracking-wide text-fg/60">{day === toDay() ? "Today" : prettyDay(day, { weekday: "long", day: "numeric", month: "short" })}</p>
                <div className="space-y-2">
                  {list.map((s) => (
                    <div key={s.id} className="card flex items-center gap-3 p-3">
                      <Avatar src={s.user_avatar} character={s.user_character} name={s.user_name} size={40} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm">
                          <b>{s.user_id === me.id ? "You" : s.user_name}</b> · {s.title}
                        </p>
                        <p className="truncate text-xs text-fg/60">
                          🕒 {prettyTime(s.start_time)} ({s.duration_min} min){s.location ? ` · 📍 ${s.location}` : ""}
                        </p>
                      </div>
                      {s.done && <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-bold text-emerald-400">Done</span>}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "members" && (
        <div className="mt-4 space-y-2">
          {members.map((m) => (
            <div key={m.id} className="card flex items-center gap-3 p-3">
              <Avatar src={m.avatar} character={m.character_id} premium={m.premium} name={m.name} size={44} />
              <div className="flex-1">
                <p className="font-extrabold">{m.name}{m.id === me.id && " (you)"}</p>
                <p className="text-xs text-fg/50">{m.id === group.owner_id ? "👑 Owner" : m.role === "admin" ? "⭐ Admin" : "Member"}</p>
              </div>
              {isAdmin && m.id !== me.id && m.id !== group.owner_id && (
                <div className="flex gap-1">
                  <button className="chip text-xs" onClick={() => act(() => api(`/api/groups/${id}`, { method: "PATCH", body: { member: m.id, role: m.role === "admin" ? "member" : "admin" } }))}>
                    {m.role === "admin" ? "Unadmin" : "Make admin"}
                  </button>
                  <button className="chip text-xs text-red-400" onClick={() => confirm(`Remove ${m.name}?`) && act(() => api(`/api/groups/${id}?member=${m.id}`, { method: "DELETE" }))}>Remove</button>
                </div>
              )}
            </div>
          ))}
          <div className="pt-4">
            {me.isOwner ? (
              <button className="btn w-full bg-red-500/10 text-red-400" onClick={async () => { if (confirm("Delete this group for everyone?")) { await api(`/api/groups/${id}`, { method: "DELETE" }); router.push("/groups"); } }}>Delete group</button>
            ) : (
              <button className="btn w-full bg-red-500/10 text-red-400" onClick={async () => { if (confirm("Leave this group?")) { await api(`/api/groups/${id}?member=${me.id}`, { method: "DELETE" }); router.push("/groups"); } }}>Leave group</button>
            )}
          </div>
        </div>
      )}

      {tab === "stats" && isAdmin && (
        <div className="mt-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            <Total label="members" value={members.length} />
            <Total label="workouts 7d" value={data.stats.reduce((a, s) => a + s.workouts_7d, 0)} />
            <Total label="km run 30d" value={(data.stats.reduce((a, s) => a + s.run_m_30d, 0) / 1000).toFixed(1)} />
          </div>

          <h2 className="section-title">Member activity (30 days)</h2>
          <div className="space-y-2">
            {members.map((m) => {
              const s = statsBy.get(m.id);
              if (!s) return null;
              const inactive = !s.last_active || s.last_active < addDaysStr(-7);
              return (
                <div key={m.id} className="card p-3">
                  <div className="flex items-center gap-3">
                    <Avatar src={m.avatar} character={m.character_id} premium={m.premium} name={m.name} size={40} />
                    <div className="min-w-0 flex-1">
                      <p className="font-extrabold">{m.name}</p>
                      <p className={`text-xs font-bold ${inactive ? "text-amber-400" : "text-emerald-400"}`}>
                        {s.last_active ? `Last active ${prettyDay(s.last_active)}` : "No activity logged yet"}
                      </p>
                    </div>
                    {s.upcoming > 0 && <span className="rounded-full bg-volt/15 px-2 py-0.5 text-xs font-bold text-volt">{s.upcoming} planned</span>}
                  </div>
                  <div className="mt-3 grid grid-cols-4 gap-1 text-center">
                    <Mini label="workouts" value={s.workouts_30d} />
                    <Mini label="this week" value={s.workouts_7d} />
                    <Mini label="km run" value={(s.run_m_30d / 1000).toFixed(1)} />
                    <Mini label="kcal" value={s.workout_kcal_30d + s.run_kcal_30d} />
                  </div>
                  {s.top_exercises && <p className="mt-2 truncate text-xs text-fg/60">💪 Favourites: {s.top_exercises}</p>}
                </div>
              );
            })}
          </div>

          <h2 className="section-title">Recent activity</h2>
          {data.activity.length === 0 && <Empty emoji="📈" text="No workouts or runs from members yet." />}
          <div className="card divide-y divide-fg/5 p-0">
            {data.activity.map((a, i) => (
              <div key={i} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                <span className="text-lg">{a.kind === "run" ? "🏃" : "🏋️"}</span>
                <p className="min-w-0 flex-1 truncate">
                  <b>{a.user_name}</b> · {a.kind === "run" ? `ran ${((a.distance_m ?? 0) / 1000).toFixed(2)} km` : a.label}
                  {a.kind === "workout" && a.sets && a.reps ? ` ${a.sets}×${a.reps}` : ""}
                  {a.weight_kg ? ` @ ${a.weight_kg}kg` : ""}
                </p>
                <span className="shrink-0 text-xs text-fg/40">{prettyDay(a.day, { day: "numeric", month: "short" })}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function addDaysStr(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return toDay(d);
}
function Total({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="card p-3"><p className="text-xl font-display font-normal tracking-wide">{value}</p><p className="text-[10px] font-bold uppercase text-fg/50">{label}</p></div>;
}
function Mini({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="rounded-xl bg-fg/5 py-1.5"><p className="font-display font-normal tracking-wide">{value}</p><p className="text-[9px] font-bold uppercase text-fg/50">{label}</p></div>;
}
