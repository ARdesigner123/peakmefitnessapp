"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Buddy } from "@/components/Avatar";
import { useCelebrate } from "@/components/Celebrate";
import { Logo } from "@/components/Logo";
import { api } from "@/lib/client";

type Step = "loading" | "intro" | "name" | "account" | "tour";

const TOUR = [
  { emoji: "💪", color: "from-peak-400 to-peak-700", title: "Your Profile", text: "Upload a photo or rock a buddy character. Add your height & weight and PeakMe works out your BMI and daily calorie needs." },
  { emoji: "🔥", color: "from-red-500 to-rose-800", title: "Calories In & Out", text: "Log meals to track calories eaten. Every workout and run adds to calories burned, so you always know your daily balance." },
  { emoji: "💧", color: "from-sky-500 to-blue-800", title: "Water & Supplements", text: "Tap to add glasses towards your water goal and tick off protein powder, creatine and vitamins every day." },
  { emoji: "🏋️", color: "from-slate-600 to-slate-900", title: "Workout Log", text: "Bench Press, Push Ups, Shoulder Press, Lat Pulldowns, Chest Press and more - sets, reps and weight. Watch your PBs climb." },
  { emoji: "🏃", color: "from-emerald-500 to-teal-800", title: "Run Tracker", text: "Hit start and PeakMe follows you on a live GPS map: kilometres, pace, time and calories - like a running watch." },
  { emoji: "📅", color: "from-amber-500 to-orange-700", title: "Workout Calendar", text: "Plan which day and time you'll hit the gym. Share sessions with your group so everyone knows when you train." },
  { emoji: "👥", color: "from-lime-500 to-green-800", title: "Groups", text: "Join your gym or running club with an invite code. Admins can follow members' progress and plans." },
  { emoji: "🏆", color: "from-yellow-400 to-amber-700", title: "Quests & Rewards", text: "Complete daily and weekly quests, unlock badges, level up and spend points on new characters." },
  { emoji: "👑", color: "from-fuchsia-500 to-purple-800", title: "Go Premium", text: "For $3/month: double points, exclusive characters, 4-week insights and unlimited groups." },
];

/** Floating glows, rising embers and stripes behind the onboarding screens. */
function Backdrop() {
  const embers = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        size: 3 + Math.random() * 5,
        delay: Math.random() * 8,
        duration: 6 + Math.random() * 7,
        drift: (Math.random() - 0.5) * 120,
        color: i % 3 === 0 ? "#d7ff3c" : i % 3 === 1 ? "#ffa36b" : "#ff5a1f",
      })),
    [],
  );
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden>
      <div className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-peak-500/30 blur-3xl animate-[float-blob_12s_ease-in-out_infinite]" />
      <div className="absolute -right-20 top-1/3 h-80 w-80 rounded-full bg-red-600/20 blur-3xl animate-[float-blob_15s_ease-in-out_infinite_2s]" />
      <div className="absolute bottom-0 left-1/4 h-64 w-64 rounded-full bg-lime-400/15 blur-3xl animate-[float-blob_18s_ease-in-out_infinite_4s]" />
      <div className="stripes absolute inset-0 opacity-30" />
      {embers.map((e) => (
        <span
          key={e.id}
          className="absolute bottom-[-10px] rounded-full"
          style={{
            left: `${e.left}%`,
            width: e.size,
            height: e.size,
            background: e.color,
            boxShadow: `0 0 ${e.size * 3}px ${e.color}`,
            animation: `ember ${e.duration}s linear ${e.delay}s infinite`,
            ["--drift" as string]: `${e.drift}px`,
          }}
        />
      ))}
    </div>
  );
}

/** Fade/slide in with a stagger delay */
const rise = (delay: number) => ({ animation: `rise-in .6s cubic-bezier(.2,.9,.3,1) ${delay}s both` });

export default function WelcomePage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("loading");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [slide, setSlide] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const touchX = useRef<number | null>(null);
  const { celebrate, node: celebration } = useCelebrate();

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

  function go(n: number) {
    if (n < 0 || n >= TOUR.length) return;
    setDir(n > slide ? 1 : -1);
    setSlide(n);
  }

  // Arrow keys on the tour
  useEffect(() => {
    if (step !== "tour") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(slide + 1);
      if (e.key === "ArrowLeft") go(slide - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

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
    celebrate({ emoji: "🔥", title: "Let's go!", text: `Welcome to the crew, ${name.split(" ")[0] || "champ"}!` });
    try {
      await api("/api/me", { method: "PATCH", body: { onboarded: true } });
    } finally {
      setTimeout(() => router.replace("/"), 1400);
    }
  }

  if (step === "loading") return <div className="flex min-h-dvh items-center justify-center"><Logo size={40} animate /></div>;

  const firstName = name.trim().split(" ")[0];
  const stepIndex = step === "name" ? 1 : step === "account" ? 2 : 0;

  return (
    <div className="relative isolate mx-auto flex min-h-dvh max-w-md flex-col overflow-x-hidden px-6 pb-8 pt-[max(env(safe-area-inset-top),1.5rem)]">
      <Backdrop />
      {celebration}

      {(step === "name" || step === "account") && (
        <div className="flex items-center justify-between">
          <Logo size={22} />
          <div className="flex gap-1.5">
            {[1, 2].map((i) => (
              <span key={i} className={`h-2 rounded-full transition-all duration-500 ${i <= stepIndex ? "w-8 bg-peak-500" : "w-4 bg-fg/15"}`} />
            ))}
          </div>
        </div>
      )}

      {step === "intro" && (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="relative flex w-full flex-col items-center">
            <div className="absolute inset-x-0 top-1/2 -z-10 h-48 -translate-y-1/2 rounded-full bg-peak-600/30 blur-3xl" />
            <Logo size={58} intro />
            <p className="mt-4 font-heavy text-base tracking-[0.2em] text-lime-600 dark:text-volt" style={rise(1.1)}>
              Train hard. Track everything.
            </p>
          </div>
          <h1 className="mt-10 font-heavy text-5xl leading-[0.95]">
            <span className="block" style={rise(1.3)}>No excuses.</span>
            <span className="block bg-gradient-to-r from-peak-400 to-peak-600 bg-clip-text text-transparent" style={rise(1.45)}>
              Just results.
            </span>
          </h1>
          <p className="mt-4 text-fg/60" style={rise(1.6)}>Lift, run, fuel and recover - with your crew in your corner.</p>
          <div className="mt-6 grid w-full grid-cols-3 gap-2">
            {[["🏋️", "Lift"], ["🏃", "Run"], ["🔥", "Burn"]].map(([e, t], i) => (
              <div key={t} className="group rounded-2xl border border-fg/10 bg-coal-800/80 py-3 backdrop-blur transition hover:-translate-y-1 hover:border-peak-500/50" style={rise(1.75 + i * 0.1)}>
                <div className="text-2xl transition group-hover:scale-125" style={{ animation: `float-y 3s ease-in-out ${i * 0.4}s infinite` }}>{e}</div>
                <div className="font-heavy text-sm tracking-widest text-fg/70">{t}</div>
              </div>
            ))}
          </div>
          <button className="btn-primary relative mt-8 w-full overflow-hidden py-4 text-lg" style={rise(2.1)} onClick={() => setStep("name")}>
            <span className="absolute inset-y-0 left-0 w-1/3 bg-white/30 blur-md" style={{ animation: "shine 2.6s ease-in-out 2.6s infinite" }} />
            <span className="relative">Let&apos;s get started 💪</span>
          </button>
          <Link href="/login" className="mt-4 font-bold text-fg/60 underline-offset-4 hover:underline" style={rise(2.2)}>I already have an account</Link>
        </div>
      )}

      {step === "name" && (
        <form
          key="name"
          className="flex flex-1 flex-col justify-center animate-[slide-in-right_.45s_ease]"
          onSubmit={(e) => { e.preventDefault(); if (name.trim()) setStep("account"); }}
        >
          <div className="relative w-fit">
            <span className="absolute inset-0 rounded-full bg-peak-500/40 animate-[ring-pulse_1.8s_ease-out_infinite]" />
            <div style={{ animation: "float-y 3s ease-in-out infinite" }}>
              <Buddy size={110} mood={name.trim() ? "excited" : "wink"} />
            </div>
          </div>
          <p className="mt-6 text-sm font-bold uppercase tracking-wider text-peak-500">Step 1 of 2</p>
          <h1 className="mt-1 font-heavy text-4xl leading-none">
            {firstName ? (
              <span key={firstName} className="inline-block animate-[pop-in_.35s_ease]">Hey {firstName}! 👊</span>
            ) : (
              "What do we call you, champ?"
            )}
          </h1>
          <p className="mt-2 text-fg/60">This is how your crew will know you.</p>
          <input className="input mt-6 text-lg" placeholder="Your name" autoFocus maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
          <button className="btn-primary mt-6" disabled={!name.trim()}>Continue</button>
        </form>
      )}

      {step === "account" && (
        <form key="account" className="flex flex-1 flex-col justify-center animate-[slide-in-right_.45s_ease]" onSubmit={createAccount}>
          <div style={{ animation: "float-y 3s ease-in-out infinite" }} className="w-fit">
            <Buddy size={110} mood="happy" />
          </div>
          <p className="mt-6 text-sm font-bold uppercase tracking-wider text-peak-500">Step 2 of 2</p>
          <h1 className="mt-1 font-heavy text-4xl leading-none">Nice to meet you, {firstName}! 👋</h1>
          <p className="mt-2 text-fg/60">Create your account so your progress is saved on every device.</p>
          <label className="label mt-6">Email</label>
          <input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <label className="label mt-4">Password</label>
          <input className="input" type="password" autoComplete="new-password" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" />
          {error && <p className="mt-3 animate-[shake_.4s_ease] rounded-xl bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-500">{error}</p>}
          <button className="btn-primary mt-6" disabled={busy}>{busy ? "Creating..." : "Create my account"}</button>
          <button type="button" className="mt-3 text-sm font-bold text-fg/50" onClick={() => setStep("name")}>Back</button>
        </form>
      )}

      {step === "tour" && (
        <div
          className="flex flex-1 flex-col"
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 50) go(dx < 0 ? slide + 1 : slide - 1);
            touchX.current = null;
          }}
        >
          {/* Story-style progress segments */}
          <div className="flex gap-1">
            {TOUR.map((_, i) => (
              <button key={i} aria-label={`Go to feature ${i + 1}`} onClick={() => go(i)} className="h-1.5 flex-1 overflow-hidden rounded-full bg-fg/15">
                <span className={`block h-full rounded-full bg-peak-500 transition-all duration-500 ${i <= slide ? "w-full" : "w-0"}`} />
              </button>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between">
            <p className="font-bold text-fg/60">Training briefing: {firstName || "champ"} 💪</p>
            <button className="text-sm font-bold text-fg/50" onClick={finish}>Skip</button>
          </div>

          <div className="flex flex-1 flex-col justify-center">
            <div key={slide} style={{ animation: `${dir === 1 ? "slide-in-right" : "slide-in-left"} .45s cubic-bezier(.2,.9,.3,1)` }}>
              <div className={`relative mx-auto flex h-52 w-full items-center justify-center overflow-hidden rounded-[2.5rem] border border-fg/10 bg-gradient-to-br ${TOUR[slide].color} shadow-2xl`}>
                <div className="stripes absolute inset-0" />
                <span className="absolute h-32 w-32 rounded-full bg-white/25 animate-[ring-pulse_2s_ease-out_infinite]" />
                <span className="absolute h-32 w-32 rounded-full bg-white/20 animate-[ring-pulse_2s_ease-out_1s_infinite]" />
                <span className="relative text-[6.5rem] drop-shadow-[0_10px_20px_rgba(0,0,0,.45)]" style={{ animation: "pop-in .5s cubic-bezier(.2,1.5,.4,1), float-y 3s ease-in-out .5s infinite" }}>
                  {TOUR[slide].emoji}
                </span>
                <span className="absolute bottom-3 right-5 font-heavy text-5xl text-white/25">{String(slide + 1).padStart(2, "0")}</span>
              </div>
              <p className="mt-8 text-sm font-bold uppercase tracking-wider text-peak-500" style={rise(0.1)}>Feature {slide + 1} of {TOUR.length}</p>
              <h2 className="mt-1 font-heavy text-4xl" style={rise(0.15)}>{TOUR[slide].title}</h2>
              <p className="mt-3 text-lg leading-relaxed text-fg/70" style={rise(0.22)}>{TOUR[slide].text}</p>
            </div>
          </div>

          <p className="my-4 text-center text-xs font-semibold text-fg/40">Swipe or use the buttons</p>
          <div className="flex gap-3">
            {slide > 0 && <button className="btn-ghost flex-1" onClick={() => go(slide - 1)}>Back</button>}
            {slide < TOUR.length - 1 ? (
              <button className="btn-primary flex-[2]" onClick={() => go(slide + 1)}>Next</button>
            ) : (
              <button className="btn-primary relative flex-[2] overflow-hidden" onClick={finish} disabled={busy}>
                <span className="absolute inset-y-0 left-0 w-1/3 bg-white/30 blur-md" style={{ animation: "shine 2s ease-in-out infinite" }} />
                <span className="relative">Let&apos;s go 🔥</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
