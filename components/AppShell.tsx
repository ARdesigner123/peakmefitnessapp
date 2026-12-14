"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/lib/client";
import { Avatar } from "./Avatar";
import { Logo } from "./Logo";
import { CalendarIcon, DumbbellIcon, GroupIcon, HomeIcon, RunIcon, TrackIcon } from "./Icons";

export type User = {
  id: number;
  name: string;
  email: string;
  avatar: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  age: number | null;
  sex: string | null;
  activity_level: string | null;
  water_goal_ml: number | null;
  calorie_goal: number | null;
  onboarded: boolean;
};

type Ctx = { user: User; setUser: (u: User) => void; refresh: () => Promise<void> };
const UserContext = createContext<Ctx | null>(null);

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error("useUser must be used inside AppShell");
  return ctx;
}

const NAV = [
  { href: "/", label: "Home", Icon: HomeIcon },
  { href: "/track", label: "Track", Icon: TrackIcon },
  { href: "/workouts", label: "Train", Icon: DumbbellIcon },
  { href: "/run", label: "Run", Icon: RunIcon },
  { href: "/schedule", label: "Plan", Icon: CalendarIcon },
  { href: "/groups", label: "Groups", Icon: GroupIcon },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const pathname = usePathname();
  const router = useRouter();

  const refresh = useCallback(async () => {
    const { user } = await api<{ user: User }>("/api/me");
    setUser(user);
  }, []);

  useEffect(() => {
    api<{ user: User }>("/api/me")
      .then(({ user }) => {
        if (!user.onboarded) router.replace("/welcome");
        else setUser(user);
      })
      .catch(() => router.replace("/welcome"));
  }, [router]);

  if (!user) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div className="animate-bounce"><Logo /></div>
      </div>
    );
  }

  return (
    <UserContext.Provider value={{ user, setUser, refresh }}>
      <div className="mx-auto min-h-dvh max-w-md pb-28">
        <header className="sticky top-0 z-20 flex items-center justify-between bg-[#f6f4ff]/90 px-5 pb-3 pt-[max(env(safe-area-inset-top),1rem)] backdrop-blur">
          <Link href="/"><Logo /></Link>
          <Link href="/profile" aria-label="Profile" className="transition active:scale-95">
            <Avatar src={user.avatar} name={user.name} size={42} className="ring-peak-200" />
          </Link>
        </header>
        <main className="px-5">{children}</main>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)]">
        <div className="grid grid-cols-6 rounded-3xl bg-ink-900 p-1.5 shadow-2xl shadow-ink-900/40">
          {NAV.map(({ href, label, Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center gap-0.5 rounded-2xl py-2 text-[10px] font-bold transition ${
                  active ? "bg-peak-500 text-white" : "text-white/60 hover:text-white"
                }`}
              >
                <Icon className="h-5 w-5" />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>
    </UserContext.Provider>
  );
}
