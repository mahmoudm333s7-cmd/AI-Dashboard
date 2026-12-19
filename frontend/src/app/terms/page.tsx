import Link from "next/link";

export const metadata = { title: "NextTake Terms of Service" };

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#090B10] px-5 py-12 text-[#E5E7EB]">
      <article className="mx-auto max-w-3xl space-y-6">
        <Link href="/" className="text-sm text-blue-400 hover:underline">← NextTake</Link>
        <p className="text-xs font-bold uppercase tracking-[.2em] text-blue-400">NextTake / Legal</p>
        <h1 className="text-3xl font-bold">Terms of Service</h1>
        <p className="text-sm text-slate-400">Effective date: 20 December 2026 · Version 2026-12-20-v2</p>
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          Operator, contact, and governing-law details must be completed before public launch: [LEGAL OPERATOR] · [SUPPORT EMAIL] · [JURISDICTION].
        </div>
        <section className="space-y-2"><h2 className="text-lg font-semibold">1. Product and acceptance</h2><p className="text-sm leading-7 text-slate-300">NextTake provides read-only YouTube channel analytics and optional AI interpretations. By creating an account or using the service, you agree to these Terms and the <Link className="text-blue-400 underline" href="/privacy">Privacy Policy</Link>.</p></section>
        <section className="space-y-2"><h2 className="text-lg font-semibold">2. YouTube authorization</h2><p className="text-sm leading-7 text-slate-300">You may connect only channels you own or are authorized to manage. Authorization occurs through Google&apos;s official OAuth consent screen. Never provide your YouTube password to NextTake. You may disconnect in the product and revoke access through <a className="text-blue-400 underline" href="https://security.google.com/settings/security/permissions">Google Account permissions</a>. By using YouTube-connected features, you also agree to the <a className="text-blue-400 underline" href="https://www.youtube.com/t/terms">YouTube Terms of Service</a>.</p></section>
        <section className="space-y-2"><h2 className="text-lg font-semibold">3. Data accuracy and AI</h2><p className="text-sm leading-7 text-slate-300">YouTube Analytics data is delayed and may differ from real-time YouTube Studio. Report dates use YouTube&apos;s provider-defined Pacific Time. Missing values are not fabricated. AI insights are informational, may be incomplete, and are not verified causal findings or a substitute for YouTube&apos;s source reports.</p></section>
        <section className="space-y-2"><h2 className="text-lg font-semibold">4. Acceptable use</h2><p className="text-sm leading-7 text-slate-300">You must not access channels or data without authorization, bypass OAuth, scrape YouTube or Google services, interfere with quotas, or use NextTake to violate applicable law or platform terms.</p></section>
        <section className="space-y-2"><h2 className="text-lg font-semibold">5. Beta availability and deletion</h2><p className="text-sm leading-7 text-slate-300">The MVP may be provided as a private beta and may change or be temporarily unavailable. You may disconnect your channel and request deletion using [SUPPORT EMAIL]. Do not rely on NextTake as the sole copy of your business records.</p></section>
        <p className="text-xs text-slate-500">These draft terms require legal review and completion of all placeholders before public launch.</p>
        <Link href="/privacy" className="text-sm text-blue-400 underline">Privacy Policy</Link>
      </article>
    </main>
  );
}
