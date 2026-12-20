# NextTake private beta — five creator sessions

## Participant selection
Invite five YouTube creators with different channel sizes and upload patterns. They must be willing to connect their own channel through Google's OAuth consent screen. Do not request passwords or ask them to share private credentials.

## 20-minute observed session
1. Open NextTake without coaching. Ask: "What do you think this product does?"
2. Create an account and read/accept the privacy notice.
3. Open Integrations and connect YouTube through Google OAuth.
4. Return to Overview. Ask what the displayed numbers mean and where they came from.
5. Wait for the automatic first sync queued after OAuth. If it is unavailable (for example, a limited session) or fails, follow the Overview CTA into Analytics and run a manual sync.
6. Return to Overview and refresh. Ask the participant to explain the date range, report timezone, and last-sync time.
7. Open Analytics and compare one displayed report with the participant's YouTube Studio for the same date range. Record known API latency/differences; do not promise real-time parity.
8. If enabled, explicitly request one AI insight and ask whether it is clearly distinguished from source metrics.
9. Disconnect the channel and confirm that local data/credentials are removed and revocation status is reported.

## Record for each participant
- Participant code (not their Google email), device/browser, channel-size band volunteered by participant.
- Task completion and time per step.
- First point of confusion, exact UI wording misunderstood, and any wrong expectation.
- OAuth failures, missing reports, sync duration, error messages.
- Whether the Overview was understood without explanation.
- Severity: P0 data/security blocker, P1 task blocker, P2 usability issue, P3 suggestion.
- Consent to retain session notes; do not record the screen or collect channel identifiers without explicit permission.

## Success criteria
- 5/5 can connect or a provider/configuration blocker is identified precisely.
- 4/5 can explain the Overview and its source without assistance.
- 4/5 can find and run first sync without assistance.
- 0 cross-user data exposure, 0 fabricated metrics, 0 unexplained timezone/date mismatch.
- Every P0/P1 finding has an owner and fix before widening beta.

## Invitation message draft
"Hi! I'm testing NextTake, a small tool that helps YouTube creators understand their channel analytics. Could you spare 15–20 minutes to connect your channel through Google's official read-only permission screen and try the dashboard? You can disconnect at the end. I won't ask for your password, and I only want feedback on what is useful or confusing. No pressure if you're not comfortable connecting your channel."
