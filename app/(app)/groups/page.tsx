"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ChevronIcon } from "@/components/Icons";
import { Empty, ErrorNote, Sheet } from "@/components/ui";
import { api } from "@/lib/client";

type Group = { id: number; name: string; description: string | null; invite_code: string | null; role: string; member_count: number };

export default function GroupsPage() {
  const router = useRouter();
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [mode, setMode] = useState<"create" | "join" | null>(null);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api<{ groups: Group[] }>("/api/groups").then((r) => setGroups(r.groups)).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const g = mode === "create"
        ? await api<{ id: number }>("/api/groups", { body: { name, description: desc } })
        : await api<{ id: number }>("/api/groups/join", { body: { code } });
      router.push(`/groups/${g.id}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="pb-4">
      <h1 className="font-heavy text-3xl">Groups</h1>
      <p className="mt-1 text-sm text-white/60">Train together with your gym, club or friends. Share when you&apos;re working out and keep each other on track.</p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <button className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-peak-500 to-peak-700 p-4 text-left text-white shadow-lg shadow-peak-700/30" onClick={() => { setMode("create"); setError(""); }}>
          <p className="text-2xl">✨</p>
          <p className="mt-2 font-heavy text-xl leading-none">Create a crew</p>
          <p className="text-xs opacity-80">You&apos;ll be the admin</p>
        </button>
        <button className="relative overflow-hidden rounded-3xl border border-volt/30 bg-coal-800 p-4 text-left text-white shadow-lg" onClick={() => { setMode("join"); setError(""); }}>
          <p className="text-2xl">🔑</p>
          <p className="mt-2 font-heavy text-xl leading-none">Join with code</p>
          <p className="text-xs text-volt">Got an invite?</p>
        </button>
      </div>

      <h2 className="section-title">My groups</h2>
      {groups && groups.length === 0 && <Empty emoji="👥" text="You're not in any groups yet." />}
      <div className="space-y-2">
        {groups?.map((g) => (
          <Link key={g.id} href={`/groups/${g.id}`} className="card flex items-center gap-3 p-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-volt/15 text-xl font-display font-normal tracking-wide text-volt">
              {g.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-extrabold">{g.name}</p>
              <p className="text-xs text-white/60">
                {g.member_count} member{g.member_count === 1 ? "" : "s"} · {g.role === "admin" ? "⭐ Admin" : "Member"}
              </p>
            </div>
            <ChevronIcon />
          </Link>
        ))}
      </div>
      <ErrorNote error={mode ? "" : error} />

      <Sheet open={mode !== null} onClose={() => setMode(null)} title={mode === "create" ? "Create a group" : "Join a group"}>
        <form className="space-y-3" onSubmit={submit}>
          {mode === "create" ? (
            <>
              <input className="input" required placeholder="Group name (e.g. Anytime Fitness Bedok)" value={name} onChange={(e) => setName(e.target.value)} />
              <textarea className="input" rows={2} placeholder="Description (optional)" value={desc} onChange={(e) => setDesc(e.target.value)} />
              <p className="text-xs text-white/50">You&apos;ll get an invite code to share. As admin you can see members&apos; activity stats and planned sessions.</p>
            </>
          ) : (
            <>
              <input className="input text-center text-2xl font-black uppercase tracking-[0.3em]" required maxLength={10} placeholder="CODE" value={code} onChange={(e) => setCode(e.target.value)} />
              <p className="rounded-2xl bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
                Heads up: by joining, the group&apos;s admins can see your workout and run stats, and the sessions you share with the group.
              </p>
            </>
          )}
          <ErrorNote error={error} />
          <button className="btn-primary w-full" disabled={busy}>{busy ? "..." : mode === "create" ? "Create group" : "Join group"}</button>
        </form>
      </Sheet>
    </div>
  );
}
