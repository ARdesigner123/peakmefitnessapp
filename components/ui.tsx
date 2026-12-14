"use client";

import { useEffect } from "react";

export function Ring({ value, max, size = 120, stroke = 12, color = "#f95316", children }: {
  value: number; max: number; size?: number; stroke?: number; color?: string; children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="currentColor" className="text-fg/10" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} style={{ transition: "stroke-dashoffset .6s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

export function Bar({ value, max, color = "bg-peak-500" }: { value: number; max: number; color?: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="h-3 w-full overflow-hidden rounded-full bg-fg/10">
      <div className={`h-full rounded-full ${color} transition-all duration-500`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Stat({ label, value, unit, emoji, tone = "bg-coal-800" }: { label: string; value: React.ReactNode; unit?: string; emoji?: string; tone?: string }) {
  return (
    <div className={`rounded-3xl p-3.5 ${tone}`}>
      <p className="text-xs font-bold uppercase tracking-wide opacity-60">{emoji} {label}</p>
      <p className="mt-1 text-2xl font-display font-normal tracking-wide leading-none">
        {value}
        {unit && <span className="ml-1 text-sm font-bold opacity-60">{unit}</span>}
      </p>
    </div>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-[2rem] bg-coal-800 p-6 pb-[max(env(safe-area-inset-bottom),1.5rem)] animate-[fadeIn_.25s_ease]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-fg/15" />
        <h2 className="mb-4 font-heavy text-2xl">{title}</h2>
        {children}
      </div>
    </div>
  );
}

export function Empty({ emoji, text }: { emoji: string; text: string }) {
  return (
    <div className="rounded-3xl border-2 border-dashed border-fg/10 p-6 text-center text-fg/50">
      <div className="text-3xl">{emoji}</div>
      <p className="mt-2 text-sm font-semibold">{text}</p>
    </div>
  );
}

export function ErrorNote({ error }: { error: string }) {
  if (!error) return null;
  return <p className="mt-3 rounded-xl bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-400">{error}</p>;
}

/** iOS-style switch */
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-8 w-14 shrink-0 rounded-full transition-colors duration-300 ${checked ? "bg-peak-500" : "bg-fg/20"}`}
    >
      <span
        className={`absolute top-1 flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs shadow-md transition-all duration-300 ${checked ? "left-7" : "left-1"}`}
      />
    </button>
  );
}
