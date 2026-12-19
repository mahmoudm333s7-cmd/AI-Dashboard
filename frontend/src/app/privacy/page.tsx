import Link from "next/link";

export const metadata = { title: "NextTake Privacy Policy" };

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#090B10] px-5 py-12 text-[#E5E7EB]">
      <article className="mx-auto max-w-3xl space-y-6">
        <Link href="/" className="text-sm text-blue-400 hover:underline">← NextTake</Link>
        <p className="text-xs font-bold uppercase tracking-[.2em] text-blue-400">NextTake / Legal</p>
        <h1 className="text-3xl font-bold">Privacy Policy</h1>
        <p className="text-sm text-slate-400">Effective date: 20 December 2026 · Version 2026-12-20-v2</p>
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          Operator and privacy contact details must be completed before public launch: [LEGAL OPERATOR NAME / ADDRESS] · [MONITORED PRIVACY EMAIL].
        </div>
        <section className="space-y-2"><h2 className="text-lg font-semibold">1. YouTube API Services</h2>
          <p className="text-sm leading-7 text-slate-300">NextTake uses YouTube API Services, including YouTube Data API v3 and YouTube Analytics API. By using YouTube-connected features, you are also agreeing to the <a className="text-blue-400 underline" href="https://www.youtube.com/t/terms">YouTube Terms of Service</a>. Please review the <a className="text-blue-400 underline" href="https://policies.google.com/privacy">Google Privacy Policy</a>.</p></section>
        <section className="space-y-2"><h2 className="text-lg font-semibold">2. Data we access</h2>
          <p className="text-sm leading-7 text-slate-300">With your authorization, NextTake accesses public channel and video metadata/counters and private owner-authorized YouTube Analytics reports, including daily views, subscribers gained/lost, and video-period metrics. We also process your NextTake account email/name, OAuth connection identifiers, granted scopes, token expiry and encrypted OAuth credentials. We never ask for or store your YouTube password.</p></section>
        <section className="space-y-2"><h2 className="text-lg font-semibold">3. How we use data</h2>
          <p className="text-sm leading-7 text-slate-300">We use data to connect your channel, display the reports you request, maintain synchronization, secure the service, and troubleshoot. Authorized channel data is visible only to you and people you expressly authorize. AI features run only after you request them. Your prompt/content and, only after the required YouTube policy approval, a minimized set of relevant channel report facts may be sent to Google Gemini. OAuth tokens are never sent to the AI provider.</p></section>
        <section className="space-y-2"><h2 className="text-lg font-semibold">4. Storage, cookies and sharing</h2>
          <p className="text-sm leading-7 text-slate-300">OAuth tokens are encrypted on our server. NextTake uses secure session cookies and a CSRF cookie; the browser may store your language preference. Infrastructure providers host the application, database, cache, logs and backups. Gemini receives report facts only when you request an AI feature. We do not sell YouTube API data or use it for advertising profiling.</p></section>
        <section className="space-y-2"><h2 className="text-lg font-semibold">5. Retention, deletion and revocation</h2>
          <p className="text-sm leading-7 text-slate-300">We retain data only as needed to provide the service and comply with provider rules and law. Disconnecting a channel deletes local OAuth credentials and linked imported analytics; we also attempt to revoke the Google token. You can revoke access at <a className="text-blue-400 underline" href="https://security.google.com/settings/security/permissions">Google Account permissions</a>. To request deletion of stored API data or your account, contact [MONITORED PRIVACY EMAIL]. We will complete user-requested deletion as soon as possible and within 7 calendar days. Owner-authorized YouTube Analytics/statistical data is revalidated at least every 30 days; other metadata is refreshed or deleted within 30 days.</p></section>
        <section className="space-y-2"><h2 className="text-lg font-semibold">6. Contact and changes</h2>
          <p className="text-sm leading-7 text-slate-300">Privacy questions or complaints: [MONITORED PRIVACY EMAIL]. We will update this policy when our data practices change and request renewed acceptance for material changes to YouTube API data access or use.</p></section>
        <p className="text-xs text-slate-500">This policy must be reviewed and the placeholders replaced before public launch.</p>
        <Link href="/terms" className="text-sm text-blue-400 underline">Terms of Service</Link>
      </article>
    </main>
  );
}
