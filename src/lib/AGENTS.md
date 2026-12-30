- Installation KPIs (v2, from 2026-11-30) live in src/lib/installations.ts: key/account = confirmed, anonymous IP+specific client = estimated, IP+generic client = uncertain, never joined across IPs; browser views are web, not adoption. Why: an IP is not an installation and retention must not be inflated.

- Feedback and beta interest go to public.user_feedback through `submitFeedback` (service role only, IP stored as hash, 5/source/24h); the prompt shows once per browser after a copy action. Why: optional, no account, no repeated prompts, no raw personal data.
- Permanent agent instructions live in src/lib/agent-instructions.ts and only cover discover, verify and replace. Why: agents must not call Nexus unnecessarily.
- Publisher outreach (src/lib/outreach*.ts, admin-only) only builds mailto drafts; it never sends email. Why: outreach stays manual and individual.
- Operator-requested probe markers live in `src/lib/probe-source.ts` as a per-host allowlist applied only by automated probes. Why: some hosts rewrite our user-agent, and listings or direct client traffic must never carry monitoring markers.
- Private entries columns (review_note, reviewed_by, submitted_by, submitted_by_actor, verified_by) have no browser-role grant: session reads use SAFE_ENTRY_COLUMNS, owner/reviewer reads use the service client after a caller check; new columns need a column GRANT. Why: table grants expose every column.
- Mail goes only to a confirmed address (`account-email.server.ts` or a `/api/public/watch?confirm=` link). Why: no mail to third parties.
- Decisions are pending-only, enforced in `moderateEntry` and the entries trigger. Why: direct writes must not bypass review.
- Report bonus needs a logged listing open by the same caller within 24h. Why: no quota from unverifiable claims.
