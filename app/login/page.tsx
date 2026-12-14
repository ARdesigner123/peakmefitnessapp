"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DefaultBuddy } from "@/components/Avatar";
import { Logo } from "@/components/Logo";
import { api } from "@/lib/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const r = await api<{ onboarded: boolean }>("/api/auth/login", { body: { email, password } });
      router.replace(r.onboarded ? "/" : "/welcome");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pb-8 pt-[max(env(safe-area-inset-top),1.5rem)]">
      <Logo size={24} />
      <form className="flex flex-1 flex-col justify-center" onSubmit={submit}>
        <DefaultBuddy size={110} mood="wink" />
        <h1 className="mt-6 font-heavy text-4xl">Back for more? 💪</h1>
        <p className="mt-2 text-white/60">Log in and keep the streak alive.</p>
        <label className="label mt-6">Email</label>
        <input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <label className="label mt-4">Password</label>
        <input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p className="mt-3 rounded-xl bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-400">{error}</p>}
        <button className="btn-primary mt-6" disabled={busy}>{busy ? "Logging in..." : "Log in"}</button>
        <Link href="/welcome" className="mt-4 text-center font-bold text-white/60">New here? Create an account</Link>
      </form>
    </div>
  );
}
