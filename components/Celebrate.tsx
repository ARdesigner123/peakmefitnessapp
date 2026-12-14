"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const COLORS = ["#ff5a1f", "#ffa36b", "#d7ff3c", "#38bdf8", "#ffd43b", "#ffffff", "#e11d48"];

export function reducedMotion() {
  if (typeof window === "undefined") return false;
  try {
    if (localStorage.getItem("peakme-reduce-motion") === "1") return true;
  } catch {
    /* ignore */
  }
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

/** Full-screen confetti burst. Renders nothing when motion is reduced. */
export function Confetti({ count = 90, burstKey }: { count?: number; burstKey: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: `${burstKey}-${i}`,
        left: Math.random() * 100,
        delay: Math.random() * 0.4,
        duration: 1.8 + Math.random() * 1.6,
        drift: (Math.random() - 0.5) * 160,
        size: 6 + Math.random() * 8,
        color: COLORS[i % COLORS.length],
        round: Math.random() > 0.6,
      })),
    [count, burstKey],
  );
  if (reducedMotion()) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[100] overflow-hidden" aria-hidden>
      {pieces.map((p) => (
        <span
          key={p.id}
          className="absolute top-0 block"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.round ? p.size : p.size * 0.45,
            background: p.color,
            borderRadius: p.round ? "50%" : 2,
            animation: `confetti-fall ${p.duration}s cubic-bezier(.2,.6,.4,1) ${p.delay}s forwards`,
            ["--drift" as string]: `${p.drift}px`,
          }}
        />
      ))}
    </div>
  );
}

type Message = { emoji: string; title: string; text?: string };

/** const { celebrate, node } = useCelebrate(); celebrate({ emoji, title, text }) */
export function useCelebrate() {
  const [msg, setMsg] = useState<Message | null>(null);
  const [burst, setBurst] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const celebrate = useCallback((m: Message) => {
    setMsg(m);
    setBurst((b) => b + 1);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(null), 2600);
  }, []);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const node = msg ? (
    <>
      <Confetti burstKey={burst} />
      <div className="pointer-events-none fixed inset-0 z-[101] flex items-center justify-center px-8" role="status" aria-live="polite">
        <div className="animate-[pop-in_.45s_cubic-bezier(.2,1.4,.4,1)] rounded-[2rem] border border-fg/10 bg-coal-800/95 px-8 py-6 text-center shadow-2xl backdrop-blur">
          <div className="animate-[wiggle_.8s_ease-in-out_2] text-6xl">{msg.emoji}</div>
          <p className="mt-2 font-heavy text-3xl">{msg.title}</p>
          {msg.text && <p className="mt-1 font-semibold text-fg/70">{msg.text}</p>}
        </div>
      </div>
    </>
  ) : null;

  return { celebrate, node };
}
