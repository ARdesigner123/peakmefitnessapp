"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useUser } from "@/components/AppShell";
import { Buddy } from "@/components/Avatar";
import { useCelebrate } from "@/components/Celebrate";
import { ErrorNote } from "@/components/ui";
import { api, toDay } from "@/lib/client";
import type { Character } from "@/lib/characters";

type Reward = {
  id: string; title: string; desc: string; emoji: string; points: number; target: number; unit: string | null;
  progress: number; pct: number; done: boolean; claimed: boolean;
};
type Level = { level: number; xpIntoLevel: number; xpForLevel: number; nextAt: number };
type Data = {
  points: number; xp: number; level: Level; premium: boolean; multiplier: number;
  daily: Reward[]; weekly: Reward[]; achievements: Reward[];
  characters: (Character & { owned: boolean; equipped: boolean })[];
};

function untilMidnight() {
  const now = new Date();
  const end = new Date(now);
  end.setHours(24, 0, 0, 0);
  const mins = Math.round((end.getTime() - now.getTime()) / 60000);
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

export default function RewardsPage() {
  const { user, refresh } = useUser();
  const [data, setData] = useState<Data | null>(null);
  const [tab, setTab] = useState<"quests" | "badges" | "characters">("quests");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const { celebrate, node } = useCelebrate();

  const load = useCallback(() => api<Data>(`/api/rewards?day=${toDay()}`).then(setData).catch((e) => setError(e.message)), []);
  useEffect(() => {
    load();
    const tab = new URLSearchParams(window.location.search).get("tab");
    if (tab === "characters" || tab === "badges") setTab(tab);
  }, [load]);

  async function claim(r: Reward) {
    setBusy(r.id);
    setError("");
    try {
      const res = await api<{ earned: number; levelUp: boolean; level: Level }>("/api/rewards/claim", { body: { id: r.id, day: toDay() } });
      celebrate(
        res.levelUp
          ? { emoji: "🆙", title: `Level ${res.level.level}!`, text: `+${res.earned} points. You're getting stronger!` }
          : { emoji: r.emoji, title: `+${res.earned} pts`, text: `${r.title} complete!` },
      );
      await Promise.all([load(), refresh()]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function character(c: Character, action: "unlock" | "equip") {
    setBusy(c.id);
    setError("");
    try {
      await api("/api/rewards/character", { body: { id: c.id, action } });
      if (action === "unlock") celebrate({ emoji: "🎉", title: "Unlocked!", text: `${c.name} joined your crew.` });
      await Promise.all([load(), refresh()]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  if (!data) return <p className="pt-10 text-center text-fg/50">{error || "Loading rewards..."}</p>;

  const lvlPct = Math.round((data.level.xpIntoLevel / data.level.xpForLevel) * 100);
  const badgesClaimed = data.achievements.filter((a) => a.claimed).length;

  return (
    <div className="pb-4">
      {node}
      {/* Level + points header */}
      <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-amber-400 via-orange-500 to-peak-700 p-5 text-white shadow-2xl shadow-orange-600/30">
        <div className="stripes absolute inset-0 opacity-50" />
        <div className="relative flex items-center gap-4">
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
            <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full drop-shadow-lg">
              <polygon points="50,3 93,27 93,73 50,97 7,73 7,27" fill="#09090c" opacity=".35" stroke="#fff" strokeWidth="4" />
            </svg>
            <div className="relative text-center leading-none">
              <p className="text-[10px] font-bold uppercase tracking-widest opacity-80">Level</p>
              <p className="font-display text-4xl">{data.level.level}</p>
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-heavy text-3xl leading-none">⭐ {data.points} pts</p>
            <p className="mt-1 text-xs font-bold opacity-90">{data.xp} XP total · {data.level.nextAt - data.xp} XP to level {data.level.level + 1}</p>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-black/25">
              <div className="h-full rounded-full bg-gradient-to-r from-lime-300 to-white transition-all duration-700" style={{ width: `${lvlPct}%` }} />
            </div>
          </div>
        </div>
        <div className="relative mt-3 flex items-center justify-between rounded-2xl bg-black/20 px-3 py-2 text-xs font-bold">
          {data.premium ? <span>👑 Premium: earning 2× points</span> : <span>Go Premium to earn 2× points</span>}
          {!data.premium && <Link href="/premium" className="rounded-full bg-white px-3 py-1 text-orange-600">$3/mo</Link>}
        </div>
      </section>

      <div className="mt-4 flex rounded-2xl bg-fg/5 p-1">
        {(["quests", "badges", "characters"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`flex-1 rounded-xl py-2 text-sm font-bold capitalize transition ${tab === t ? "bg-peak-500 text-white shadow" : "text-fg/50"}`}>
            {t === "quests" ? "🎯 Quests" : t === "badges" ? `🏅 Badges ${badgesClaimed}/${data.achievements.length}` : "🧸 Characters"}
          </button>
        ))}
      </div>
      <ErrorNote error={error} />

      {tab === "quests" && (
        <>
          <h2 className="section-title justify-between">
            <span className="flex items-center gap-2">Daily quests</span>
            <span className="font-sans text-xs font-bold not-italic normal-case tracking-normal text-fg/50">resets in {untilMidnight()}</span>
          </h2>
          <div className="space-y-2">{data.daily.map((q) => <QuestRow key={q.id} q={q} busy={busy === q.id} onClaim={() => claim(q)} />)}</div>
          <h2 className="section-title">Weekly quests</h2>
          <div className="space-y-2">{data.weekly.map((q) => <QuestRow key={q.id} q={q} busy={busy === q.id} onClaim={() => claim(q)} />)}</div>
        </>
      )}

      {tab === "badges" && (
        <div className="mt-4 grid grid-cols-3 gap-2">
          {data.achievements.map((a) => (
            <div
              key={a.id}
              className={`relative flex flex-col items-center rounded-3xl border p-3 text-center transition ${
                a.claimed ? "border-amber-400/50 bg-gradient-to-b from-amber-400/20 to-transparent" : a.done ? "border-peak-500 bg-peak-500/10" : "border-fg/10 bg-coal-800"
              }`}
            >
              <div className={`relative flex h-14 w-14 items-center justify-center rounded-full text-3xl ${a.claimed ? "bg-gradient-to-br from-amber-300 to-amber-600 shadow-lg shadow-amber-500/30" : a.done ? "bg-peak-500/20" : "bg-fg/5 grayscale"}`}>
                <span className={a.done || a.claimed ? "" : "opacity-40"}>{a.emoji}</span>
                {a.done && !a.claimed && <span className="absolute inset-0 rounded-full bg-peak-500/40 animate-[ring-pulse_1.6s_ease-out_infinite]" />}
              </div>
              <p className="mt-2 text-xs font-extrabold leading-tight">{a.title}</p>
              <p className="mt-0.5 text-[10px] leading-tight text-fg/50">{a.desc}</p>
              {a.claimed ? (
                <p className="mt-1 text-[10px] font-bold text-amber-600 dark:text-amber-300">✓ +{a.points}</p>
              ) : a.done ? (
                <button className="mt-1 rounded-full bg-peak-500 px-2.5 py-1 text-[10px] font-bold text-white" disabled={busy === a.id} onClick={() => claim(a)}>Claim +{a.points}</button>
              ) : (
                <>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-fg/10"><div className="h-full bg-peak-500" style={{ width: `${a.pct * 100}%` }} /></div>
                  <p className="mt-0.5 text-[10px] font-bold text-fg/40">{fmt(a.progress)}/{fmt(a.target)}{a.unit ? ` ${a.unit}` : ""}</p>
                </>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "characters" && (
        <>
          {user.avatar && (
            <p className="mt-4 rounded-2xl bg-sky-500/10 px-3 py-2 text-xs font-semibold text-sky-700 dark:text-sky-300">
              Your uploaded photo is shown instead of your character. Switch back to a character in <Link href="/profile" className="underline">Profile</Link>.
            </p>
          )}
          <div className="mt-4 grid grid-cols-2 gap-3">
            {data.characters.map((c) => {
              const locked = c.premium && !data.premium;
              const affordable = data.points >= c.price;
              return (
                <div key={c.id} className={`relative overflow-hidden rounded-3xl border p-3 text-center ${c.equipped ? "border-peak-500 bg-peak-500/10" : "border-fg/10 bg-coal-800"}`}>
                  {c.premium && <span className="absolute right-2 top-2 rounded-full bg-gradient-to-r from-amber-300 to-amber-500 px-2 py-0.5 text-[9px] font-extrabold uppercase text-black">👑 Premium</span>}
                  <div className={`mx-auto w-fit transition ${c.owned ? "" : "opacity-80"} ${c.equipped ? "animate-[float-y_3s_ease-in-out_infinite]" : ""}`}>
                    <Buddy size={88} character={c.id} mood={c.equipped ? "excited" : "happy"} />
                  </div>
                  <p className="mt-2 font-heavy text-lg leading-none">{c.name}</p>
                  <p className="mt-1 min-h-[2.2em] text-[11px] leading-tight text-fg/50">{c.tagline}</p>
                  {c.equipped ? (
                    <p className="mt-2 rounded-xl bg-peak-500 py-2 text-xs font-bold uppercase text-white">✓ Equipped</p>
                  ) : c.owned ? (
                    <button className="btn-ghost mt-2 w-full py-2 text-xs" disabled={busy === c.id || locked} onClick={() => character(c, "equip")}>
                      {locked ? "Premium only" : "Equip"}
                    </button>
                  ) : locked ? (
                    <Link href="/premium" className="mt-2 block rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 py-2 text-xs font-bold uppercase text-black">Go Premium</Link>
                  ) : (
                    <button
                      className={`mt-2 w-full rounded-xl py-2 text-xs font-bold uppercase ${affordable ? "bg-gradient-to-r from-peak-500 to-peak-600 text-white" : "bg-fg/5 text-fg/40"}`}
                      disabled={busy === c.id || !affordable}
                      onClick={() => character(c, "unlock")}
                    >
                      ⭐ {c.price} {affordable ? "Unlock" : ""}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

function fmt(n: number) {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function QuestRow({ q, busy, onClaim }: { q: Reward; busy: boolean; onClaim: () => void }) {
  const progressText = q.target === 1 ? `${Math.round(q.pct * 100)}%` : `${fmt(q.progress)}/${fmt(q.target)}${q.unit ? ` ${q.unit}` : ""}`;
  return (
    <div className={`card flex items-center gap-3 p-3 ${q.claimed ? "opacity-60" : ""} ${q.done && !q.claimed ? "border-peak-500/60" : ""}`}>
      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl ${q.done ? "bg-peak-500/20" : "bg-fg/5"}`}>{q.emoji}</div>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <p className="truncate font-extrabold">{q.title}</p>
          <span className="shrink-0 text-xs font-bold text-amber-600 dark:text-amber-300">⭐ {q.points}</span>
        </div>
        <p className="truncate text-xs text-fg/50">{q.desc}</p>
        <div className="mt-1.5 flex items-center gap-2">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-fg/10">
            <div className={`h-full rounded-full transition-all duration-700 ${q.done ? "bg-gradient-to-r from-peak-500 to-lime-400" : "bg-peak-500"}`} style={{ width: `${q.pct * 100}%` }} />
          </div>
          <span className="text-[10px] font-bold text-fg/50">{progressText}</span>
        </div>
      </div>
      {q.claimed ? (
        <span className="text-xl text-emerald-500">✓</span>
      ) : q.done ? (
        <button className="relative overflow-hidden rounded-xl bg-gradient-to-r from-peak-500 to-peak-600 px-3 py-2 text-xs font-bold uppercase text-white shadow-lg shadow-peak-600/40" disabled={busy} onClick={onClaim}>
          <span className="absolute inset-y-0 left-0 w-1/2 bg-white/30 blur-sm" style={{ animation: "shine 1.8s ease-in-out infinite" }} />
          <span className="relative">Claim</span>
        </button>
      ) : null}
    </div>
  );
}
