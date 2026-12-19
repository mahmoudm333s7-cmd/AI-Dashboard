"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

export default function AcceptPolicyPage() {
  const router = useRouter();
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!accepted) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest("/auth/accept-policy", { method: "POST" });
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your acceptance.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#090B10] px-5 py-12 text-[#E5E7EB] grid place-items-center">
      <section className="w-full max-w-xl rounded-2xl border border-[#252B36] bg-[#11151D] p-7 space-y-5">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-blue-400">NextTake / Policy update</p>
        <h1 className="text-2xl font-bold">Please review our updated policies</h1>
        <p className="text-sm leading-6 text-slate-400">Before using NextTake, review how we access, store, and process YouTube API data and the terms that govern the beta.</p>
        <div className="flex gap-4 text-sm">
          <Link className="text-blue-400 underline" href="/privacy">Read Privacy Policy</Link>
          <Link className="text-blue-400 underline" href="/terms">Read Terms of Service</Link>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <label className="flex items-start gap-3 text-sm leading-6 text-slate-300">
            <input required type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} className="mt-1 accent-blue-500" />
            <span>I have read and agree to the current NextTake Privacy Policy and Terms of Service, including the use of YouTube API Services.</span>
          </label>
          {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
          <button disabled={!accepted || busy} className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">
            {busy ? "Saving…" : "Accept and continue"}
          </button>
        </form>
        <button onClick={() => router.push("/login")} className="text-xs text-slate-500 hover:text-white">Sign out</button>
      </section>
    </main>
  );
}
