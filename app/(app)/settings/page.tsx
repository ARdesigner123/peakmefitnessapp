"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useUser, type User } from "@/components/AppShell";
import { ChevronIcon } from "@/components/Icons";
import { ErrorNote, Sheet, Toggle } from "@/components/ui";
import { api } from "@/lib/client";
import { applyReducedMotion, applyTheme, MOTION_KEY } from "@/lib/theme";

export default function SettingsPage() {
  const { user, setUser } = useUser();
  const [dark, setDark] = useState(user.theme === "dark");
  const [reduceMotion, setReduceMotion] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      setReduceMotion(localStorage.getItem(MOTION_KEY) === "1");
    } catch {
      /* ignore */
    }
  }, []);

  async function toggleDark(on: boolean) {
    setDark(on);
    applyTheme(on ? "dark" : "light"); // instant
    try {
      const r = await api<{ user: User }>("/api/me", { method: "PATCH", body: { theme: on ? "dark" : "light" } });
      setUser(r.user);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function toggleMotion(on: boolean) {
    setReduceMotion(on);
    applyReducedMotion(on);
  }

  async function logout() {
    await api("/api/auth/logout", { method: "POST" });
    window.location.href = "/welcome";
  }

  async function deleteAccount(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api("/api/me", { method: "DELETE", body: { password } });
      window.location.href = "/welcome";
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="pb-4">
      <h1 className="font-heavy text-3xl">Settings</h1>

      <h2 className="section-title">Appearance</h2>
      <div className="card divide-y divide-fg/5 p-0">
        <Row emoji={dark ? "🌙" : "☀️"} title="Dark mode" text={dark ? "Night gym vibes" : "Light mode (default)"}>
          <Toggle checked={dark} onChange={toggleDark} label="Dark mode" />
        </Row>
        <Row emoji="✨" title="Reduce animations" text="Turn off confetti and motion effects">
          <Toggle checked={reduceMotion} onChange={toggleMotion} label="Reduce animations" />
        </Row>
      </div>

      <h2 className="section-title">Membership & rewards</h2>
      <div className="card divide-y divide-fg/5 p-0">
        <LinkRow href="/premium" emoji="👑" title={user.premium ? "Premium member" : "Go Premium"} text={user.premium ? "Manage your membership" : "$3/month: 2× points, exclusive characters and more"} />
        <LinkRow href="/rewards" emoji="⭐" title="Quests & rewards" text={`Level ${user.level.level} · ${user.points} points`} />
        <LinkRow href="/rewards?tab=characters" emoji="🧸" title="Characters" text="Change your avatar character" />
      </div>

      <h2 className="section-title">Account</h2>
      <div className="card divide-y divide-fg/5 p-0">
        <LinkRow href="/profile" emoji="🧍" title="Profile & body stats" text={user.email} />
        <LinkRow href="/welcome?tour=1" emoji="🎓" title="Replay the tutorial" text="See the feature tour again" />
        <button onClick={logout} className="flex w-full items-center gap-3 p-4 text-left">
          <span className="text-xl">🚪</span>
          <span className="flex-1 font-bold">Log out</span>
        </button>
      </div>

      <h2 className="section-title">Danger zone</h2>
      <button className="btn w-full bg-red-500/10 text-red-500" onClick={() => { setDeleteOpen(true); setError(""); }}>Delete my account</button>
      <ErrorNote error={deleteOpen ? "" : error} />

      <p className="mt-8 text-center text-xs text-fg/40">PeakMe · Train hard. Track everything.</p>

      <Sheet open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Delete account?">
        <form onSubmit={deleteAccount} className="space-y-3">
          <p className="text-sm text-fg/60">This permanently deletes your workouts, runs, logs, points, characters and any groups you own. It can&apos;t be undone.</p>
          <input className="input" type="password" required placeholder="Enter your password to confirm" value={password} onChange={(e) => setPassword(e.target.value)} />
          <ErrorNote error={error} />
          <button className="btn w-full bg-red-500 text-white">Delete forever</button>
        </form>
      </Sheet>
    </div>
  );
}

function Row({ emoji, title, text, children }: { emoji: string; title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 p-4">
      <span className="text-xl">{emoji}</span>
      <div className="min-w-0 flex-1">
        <p className="font-bold">{title}</p>
        <p className="truncate text-xs text-fg/50">{text}</p>
      </div>
      {children}
    </div>
  );
}

function LinkRow({ href, emoji, title, text }: { href: string; emoji: string; title: string; text: string }) {
  return (
    <Link href={href} className="flex items-center gap-3 p-4">
      <span className="text-xl">{emoji}</span>
      <div className="min-w-0 flex-1">
        <p className="font-bold">{title}</p>
        <p className="truncate text-xs text-fg/50">{text}</p>
      </div>
      <ChevronIcon className="h-4 w-4 text-fg/40" />
    </Link>
  );
}
