"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

function safeNextPath(): string {
  const candidate = new URLSearchParams(window.location.search).get("next");
  return candidate && candidate.startsWith("/") && !candidate.startsWith("//")
    ? candidate
    : "/dashboard";
}

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [acceptedPolicy, setAcceptedPolicy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify({ full_name: fullName || null, email, password, accept_privacy_policy: acceptedPolicy, accept_terms: acceptedPolicy }),
      });
      const body = new URLSearchParams({ username: email, password });
      await apiRequest<{ authenticated: boolean }>("/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });
      router.replace(safeNextPath());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Account creation failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-background bg-grid-pattern flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-md rounded-3xl border border-border glass-panel p-8 space-y-7">
        <div className="space-y-2 text-center">
          <p className="text-xs uppercase tracking-[0.25em] text-primary font-bold">NextTake</p>
          <h1 className="text-3xl font-extrabold text-white">Create your account</h1>
          <p className="text-sm text-zinc-400">Your social accounts and analytics will stay private to your account.</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <label className="block space-y-2">
            <span className="text-xs font-bold text-zinc-300">Full name</span>
            <input type="text" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-border bg-zinc-950 px-4 py-3 text-sm text-white outline-none focus:border-primary/60" />
          </label>
          <label className="block space-y-2">
            <span className="text-xs font-bold text-zinc-300">Email</span>
            <input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-border bg-zinc-950 px-4 py-3 text-sm text-white outline-none focus:border-primary/60" />
          </label>
          <label className="block space-y-2">
            <span className="text-xs font-bold text-zinc-300">Password (at least 8 characters)</span>
            <input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-border bg-zinc-950 px-4 py-3 text-sm text-white outline-none focus:border-primary/60" />
          </label>
          <label className="flex items-start gap-3 text-xs leading-5 text-zinc-400">
            <input required type="checkbox" checked={acceptedPolicy} onChange={(event) => setAcceptedPolicy(event.target.checked)} className="mt-1 accent-blue-500" />
            <span>I have read and agree to the <Link href="/privacy" className="font-bold text-primary hover:underline">Privacy Policy</Link> and <Link href="/terms" className="font-bold text-primary hover:underline">Terms of Service</Link>, including the use of YouTube API Services when I connect a channel.</span>
          </label>
          {error && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">{error}</p>}
          <button disabled={busy} className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50">
            {busy ? "Creating account…" : "Create account"}
          </button>
        </form>
        <p className="text-center text-xs text-zinc-400">
          Already registered? <Link className="font-bold text-primary hover:underline" href="/login">Sign in</Link>
        </p>
        <Link href="/" className="block text-center text-xs text-zinc-500 hover:text-white">Back to home</Link>
      </div>
    </main>
  );
}
