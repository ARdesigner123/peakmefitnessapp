"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DefaultBuddy } from "@/components/Avatar";
import { Logo } from "@/components/Logo";
import { api } from "@/lib/client";

type Step = "loading" | "intro" | "name" | "account" | "tour";

const TOUR = [
  {
    emoji: "🧍",
    color: "from-peak-400 to-peak-600",
    title: "Your Profile",
    text: "Upload your photo (or keep our cute buddy!) and add your height & weight. Peak Me works out your BMI and how many calories your body needs each day.",
  },
  {
    emoji: "🔥",
    color: "from-orange-400 to-rose-500",
    title: "Calories In & Out",
    text: "Log your meals to track calories consumed. Every workout and run you record adds to calories burned, so you always see your daily balance.",
  },
  {
    emoji: "💧",
    color: "from-sky-400 to-blue-600",
    title: "Water & Supplements",
    text: "Tap to add glasses of water towards your daily goal, and tick off supplements like protein powder, creatine or vitamins every day.",
  },
  {
    emoji: "🏋️",
    color: "from-violet-500 to-ink-700",
    title: "Workout Log",
    text: "Record Bench Press, Push Ups, Shoulder Press, Lat Pulldowns, Chest Press and more - with sets, reps and weight. Watch your personal bests grow!",
  },
  {
    emoji: "🏃",
    color: "from-emerald-400 to-teal-600",
    title: "Run Tracker",
    text: "Hit start and Peak Me follows you on a live GPS map, measuring kilometres, pace, time and calories burned - just like a running watch.",
  },
  {
    emoji: "📅",
    color: "from-amber-400 to-orange-600",
    title: "Workout Calendar",
    text: "Plan which day and time you'll hit the gym, go for a run or join a class. Upcoming sessions show up right on your home screen.",
  },
  {
    emoji: "👥",
    color: "from-pink-400 to-fuchsia-600",
    title: "Groups",
    text: "Create or join a group - like your gym or running club - with an invite code. Share your sessions so everyone knows when you're training, and group admins can follow members' progress.",
  },
];

export default function WelcomePage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("loading");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [slide, setSlide] = useState(0);

  useEffect(() => {
    const replay = new URLSearchParams(window.location.search).has("tour");
    fetch("/api/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d?.user) return setStep("intro");
        setName(d.user.name);
        if (d.user.onboarded && !replay) router.replace("/");
        else setStep("tour");
      })
      .catch(() => setStep("intro"));
  }, [router]);

  async function createAccount(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api("/api/auth/signup", { body: { name, email, password } });
      setStep("tour");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function finish() {
    setBusy(true);
    try {
      await api("/api/me", { method: "PATCH", body: { onboarded: true } });
    } finally {
      router.replace("/");
    }
  }

  if (step === "loading") return <div className="flex min-h-dvh items-center justify-center"><Logo /></div>;

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pb-8 pt-[max(env(safe-area-inset-top),1.5rem)]">
      <Logo />

      {step === "intro" && (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="animate-[bounce_2s_ease-in-out_infinite]"><DefaultBuddy size={180} mood="excited" /></div>
          <h1 className="mt-8 text-4xl font-black leading-tight">
            Reach your <span className="text-peak-500">peak</span>,<br /> one rep at a time.
          </h1>
          <p className="mt-3 text-ink-900/60">Workouts, runs, nutrition, water and your gym crew - all in one happy place.</p>
          <button className="btn-primary mt-10 w-full text-lg" onClick={() => setStep("name")}>Let&apos;s get started</button>
          <Link href="/login" className="mt-4 font-bold text-ink-900/60 underline-offset-4 hover:underline">I already have an account</Link>
        </div>
      )}

      {step === "name" && (
        <form
          className="flex flex-1 flex-col justify-center"
          onSubmit={(e) => { e.preventDefault(); if (name.trim()) setStep("account"); }}
        >
          <DefaultBuddy size={110} mood="wink" />
          <p className="mt-6 text-sm font-bold uppercase tracking-wider text-peak-500">Step 1 of 2</p>
          <h1 className="mt-1 text-3xl font-black">Hi there! What&apos;s your name?</h1>
          <p className="mt-2 text-ink-900/60">This is how your buddy and your group will know you.</p>
          <input
            className="input mt-6 text-lg"
            placeholder="Your name"
            autoFocus
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <button className="btn-primary mt-6" disabled={!name.trim()}>Continue</button>
        </form>
      )}

      {step === "account" && (
        <form className="flex flex-1 flex-col justify-center" onSubmit={createAccount}>
          <DefaultBuddy size={110} mood="happy" />
          <p className="mt-6 text-sm font-bold uppercase tracking-wider text-peak-500">Step 2 of 2</p>
          <h1 className="mt-1 text-3xl font-black">Nice to meet you, {name.trim()}! 👋</h1>
          <p className="mt-2 text-ink-900/60">Create your account so your progress is saved on every device.</p>
          <label className="label mt-6">Email</label>
          <input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <label className="label mt-4">Password</label>
          <input className="input" type="password" autoComplete="new-password" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" />
          {error && <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{error}</p>}
          <button className="btn-primary mt-6" disabled={busy}>{busy ? "Creating..." : "Create my account"}</button>
          <button type="button" className="mt-3 text-sm font-bold text-ink-900/50" onClick={() => setStep("name")}>Back</button>
        </form>
      )}

      {step === "tour" && (
        <div className="flex flex-1 flex-col">
          <div className="mt-4 flex items-center justify-between">
            <p className="font-bold text-ink-900/60">Quick tour for {name.split(" ")[0]} ✨</p>
            <button className="text-sm font-bold text-ink-900/50" onClick={finish}>Skip</button>
          </div>
          <div className="flex flex-1 flex-col justify-center">
            <div key={slide} className="animate-[fadeIn_.35s_ease]">
              <div className={`mx-auto flex h-48 w-full items-center justify-center rounded-[2.5rem] bg-gradient-to-br ${TOUR[slide].color} text-[7rem] shadow-xl`}>
                <span className="drop-shadow-lg">{TOUR[slide].emoji}</span>
              </div>
              <p className="mt-8 text-sm font-bold uppercase tracking-wider text-peak-500">Feature {slide + 1} of {TOUR.length}</p>
              <h2 className="mt-1 text-3xl font-black">{TOUR[slide].title}</h2>
              <p className="mt-3 text-lg leading-relaxed text-ink-900/70">{TOUR[slide].text}</p>
            </div>
          </div>
          <div className="my-6 flex justify-center gap-2">
            {TOUR.map((_, i) => (
              <button
                key={i}
                aria-label={`Go to feature ${i + 1}`}
                onClick={() => setSlide(i)}
                className={`h-2.5 rounded-full transition-all ${i === slide ? "w-8 bg-peak-500" : "w-2.5 bg-ink-900/15"}`}
              />
            ))}
          </div>
          <div className="flex gap-3">
            {slide > 0 && <button className="btn-ghost flex-1" onClick={() => setSlide(slide - 1)}>Back</button>}
            {slide < TOUR.length - 1 ? (
              <button className="btn-primary flex-[2]" onClick={() => setSlide(slide + 1)}>Next</button>
            ) : (
              <button className="btn-primary flex-[2]" onClick={finish} disabled={busy}>Start my journey 🚀</button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
