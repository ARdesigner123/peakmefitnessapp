"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { useUser } from "@/components/AppShell";
import { TrashIcon } from "@/components/Icons";
import { RouteThumb } from "@/components/RouteThumb";
import { Empty, ErrorNote } from "@/components/ui";
import { api, formatDuration, formatPace, prettyDay, toDay } from "@/lib/client";
import { haversine, runCalories } from "@/lib/fitness";
import type { Run } from "@/lib/types";

const RunMap = dynamic(() => import("@/components/RunMap"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center bg-emerald-500/10 text-sm font-bold text-emerald-400">Loading map...</div>,
});

type Status = "idle" | "running" | "paused" | "done";
type Saved = { status: Status; path: [number, number][]; distance: number; accMs: number; resumedAt: number | null; startedAt: string };
const STORAGE = "peakme_active_run";

const MAX_ACCURACY_M = 35; // ignore fixes worse than this
const MIN_STEP_M = 4; // ignore GPS jitter smaller than this
const MAX_SPEED = 12; // m/s - ignore impossible jumps

export default function RunPage() {
  const { user } = useUser();
  const [status, setStatus] = useState<Status>("idle");
  const [path, setPath] = useState<[number, number][]>([]);
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [distance, setDistance] = useState(0);
  const [accMs, setAccMs] = useState(0);
  const [resumedAt, setResumedAt] = useState<number | null>(null);
  const [startedAt, setStartedAt] = useState("");
  const [, setTick] = useState(0);
  const [gpsError, setGpsError] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [history, setHistory] = useState<{ runs: Run[]; totals: { count: number; distance_m: number; duration_sec: number; calories: number } } | null>(null);

  const statusRef = useRef<Status>("idle");
  const lastRef = useRef<{ p: [number, number]; t: number } | null>(null);
  const wakeLock = useRef<WakeLockSentinel | null>(null);
  statusRef.current = status;

  const loadHistory = useCallback(() => api<typeof history>("/api/runs").then(setHistory).catch(() => {}), []);
  useEffect(() => { loadHistory(); }, [loadHistory]);

  // Restore a run in progress (e.g. after the page was reloaded)
  useEffect(() => {
    try {
      const s: Saved | null = JSON.parse(localStorage.getItem(STORAGE) || "null");
      if (s && s.status !== "idle") {
        setStatus(s.status);
        setPath(s.path);
        setDistance(s.distance);
        setAccMs(s.accMs);
        setResumedAt(s.resumedAt);
        setStartedAt(s.startedAt);
      }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (status === "idle") localStorage.removeItem(STORAGE);
    else localStorage.setItem(STORAGE, JSON.stringify({ status, path, distance, accMs, resumedAt, startedAt } satisfies Saved));
  }, [status, path, distance, accMs, resumedAt, startedAt]);

  // GPS
  useEffect(() => {
    if (!("geolocation" in navigator)) {
      setGpsError("GPS isn't available on this device/browser.");
      return;
    }
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const p: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setGpsError("");
        setAccuracy(pos.coords.accuracy);
        setPosition(p);
        if (statusRef.current !== "running" || pos.coords.accuracy > MAX_ACCURACY_M) return;

        const last = lastRef.current;
        if (!last) {
          lastRef.current = { p, t: pos.timestamp };
          setPath((prev) => [...prev, p]);
          return;
        }
        const d = haversine(last.p, p);
        const dt = Math.max(1, (pos.timestamp - last.t) / 1000);
        if (d < MIN_STEP_M) return; // GPS jitter while standing still
        lastRef.current = { p, t: pos.timestamp };
        setPath((prev) => [...prev, p]);
        // An impossible jump (signal glitch / gap) moves the marker but doesn't count as distance
        if (d / dt <= MAX_SPEED) setDistance((prev) => prev + d);
      },
      (err) => {
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? "Location permission was denied. Allow location access in your browser settings to track runs."
            : "Searching for GPS signal...",
        );
      },
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, []);

  // Clock
  useEffect(() => {
    if (status !== "running") return;
    const t = setInterval(() => setTick((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [status]);

  // Keep the screen awake while running
  useEffect(() => {
    if (status === "running" && "wakeLock" in navigator) {
      navigator.wakeLock.request("screen").then((l) => (wakeLock.current = l)).catch(() => {});
    }
    return () => {
      wakeLock.current?.release().catch(() => {});
      wakeLock.current = null;
    };
  }, [status]);

  const elapsedMs = accMs + (status === "running" && resumedAt ? Date.now() - resumedAt : 0);
  const elapsedSec = Math.floor(elapsedMs / 1000);
  const kcal = runCalories(distance, user.weight_kg);

  function start() {
    setError("");
    setPath(position ? [position] : []);
    lastRef.current = position ? { p: position, t: Date.now() } : null;
    setDistance(0);
    setAccMs(0);
    setResumedAt(Date.now());
    setStartedAt(new Date().toISOString());
    setStatus("running");
  }
  const freshElapsed = () => accMs + (resumedAt ? Date.now() - resumedAt : 0);

  function pause() {
    setAccMs(freshElapsed());
    setResumedAt(null);
    lastRef.current = null; // don't count distance across the pause
    setStatus("paused");
  }
  function resume() {
    setResumedAt(Date.now());
    setStatus("running");
  }
  function finish() {
    if (status === "running") setAccMs(freshElapsed());
    setResumedAt(null);
    setStatus("done");
  }
  function discard() {
    if (!confirm("Discard this run?")) return;
    reset();
  }
  function reset() {
    setStatus("idle");
    setPath([]);
    setDistance(0);
    setAccMs(0);
    setResumedAt(null);
    lastRef.current = null;
  }
  async function save() {
    setSaving(true);
    setError("");
    try {
      await api("/api/runs", {
        body: {
          day: toDay(new Date(startedAt || Date.now())),
          started_at: startedAt,
          duration_sec: Math.max(1, Math.round(accMs / 1000)),
          distance_m: Math.round(distance),
          path,
        },
      });
      reset();
      loadHistory();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const active = status !== "idle";

  return (
    <div className="pb-4">
      <div className="relative -mx-5 h-[46dvh] overflow-hidden bg-emerald-500/10">
        <RunMap path={path} position={position} follow={status !== "done"} />
        <div className="pointer-events-none absolute left-3 top-3 z-[400] flex gap-2">
          <span className="rounded-full bg-coal-900/90 text-white px-3 py-1 text-xs font-bold shadow">
            {status === "running" ? "🔴 Recording" : status === "paused" ? "⏸ Paused" : status === "done" ? "✅ Finished" : "🛰️ GPS ready"}
          </span>
          {accuracy !== null && (
            <span className={`rounded-full px-3 py-1 text-xs font-bold shadow ${accuracy <= MAX_ACCURACY_M ? "bg-coal-900/90 text-white" : "bg-amber-300"}`}>
              ±{Math.round(accuracy)} m
            </span>
          )}
        </div>
      </div>

      <div className="relative z-10 -mt-8 rounded-[2rem] bg-coal-700 p-5 text-white shadow-2xl">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-white/50">Distance</p>
          <p className="text-6xl font-display font-normal tracking-wide tabular-nums">{(distance / 1000).toFixed(2)}<span className="text-xl text-white/50"> km</span></p>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <Metric label="Time" value={formatDuration(elapsedSec)} />
          <Metric label="Pace /km" value={formatPace(elapsedSec, distance)} />
          <Metric label="Calories" value={`${kcal}`} />
        </div>

        <div className="mt-5 flex gap-3">
          {status === "idle" && (
            <button className="btn flex-1 bg-emerald-500 py-4 text-lg text-white" onClick={start} disabled={!position}>
              {position ? "▶ Start run" : "Waiting for GPS..."}
            </button>
          )}
          {status === "running" && (
            <>
              <button className="btn flex-1 bg-amber-400 py-4 text-white" onClick={pause}>⏸ Pause</button>
              <button className="btn flex-1 bg-red-500 py-4 text-white" onClick={finish}>⏹ Finish</button>
            </>
          )}
          {status === "paused" && (
            <>
              <button className="btn flex-1 bg-emerald-500 py-4 text-white" onClick={resume}>▶ Resume</button>
              <button className="btn flex-1 bg-red-500 py-4 text-white" onClick={finish}>⏹ Finish</button>
            </>
          )}
          {status === "done" && (
            <>
              <button className="btn flex-1 bg-white/10 py-4 text-white" onClick={discard}>Discard</button>
              <button className="btn-primary flex-[2] py-4" onClick={save} disabled={saving}>{saving ? "Saving..." : "💾 Save run"}</button>
            </>
          )}
        </div>
        {gpsError && <p className="mt-3 text-center text-sm font-semibold text-amber-300">{gpsError}</p>}
        <ErrorNote error={error} />
        {active && status !== "done" && <p className="mt-3 text-center text-xs text-white/40">Keep this screen open for the most accurate tracking.</p>}
      </div>

      {history && history.totals.count > 0 && (
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="card p-3"><p className="text-xl font-display font-normal tracking-wide">{(history.totals.distance_m / 1000).toFixed(1)}</p><p className="text-[10px] font-bold uppercase text-white/50">total km</p></div>
          <div className="card p-3"><p className="text-xl font-display font-normal tracking-wide">{history.totals.count}</p><p className="text-[10px] font-bold uppercase text-white/50">runs</p></div>
          <div className="card p-3"><p className="text-xl font-display font-normal tracking-wide">{history.totals.calories}</p><p className="text-[10px] font-bold uppercase text-white/50">kcal</p></div>
        </div>
      )}

      <h2 className="section-title">🏃 My runs</h2>
      {!history?.runs.length && <Empty emoji="👟" text="No runs yet. Lace up and hit Start!" />}
      <div className="space-y-2">
        {history?.runs.map((r) => (
          <div key={r.id} className="card flex items-center gap-3 p-3">
            <RouteThumb path={r.path} />
            <div className="min-w-0 flex-1">
              <p className="font-extrabold">{(r.distance_m / 1000).toFixed(2)} km</p>
              <p className="text-xs text-white/60">
                {r.day && prettyDay(r.day)} · {formatDuration(r.duration_sec)} · {formatPace(r.duration_sec, r.distance_m)}/km · {r.calories} kcal
              </p>
            </div>
            <button
              aria-label="Delete run"
              className="text-white/30 hover:text-red-500"
              onClick={async () => { if (confirm("Delete this run?")) { await api(`/api/runs?id=${r.id}`, { method: "DELETE" }); loadHistory(); } }}
            >
              <TrashIcon />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/5 py-2">
      <p className="text-xl font-display font-normal tracking-wide tabular-nums">{value}</p>
      <p className="text-[10px] font-bold uppercase tracking-wide text-white/50">{label}</p>
    </div>
  );
}
