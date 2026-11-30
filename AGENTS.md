<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture
- Health receipts bind ES256, principal, scope, target, schema, nonce, typed outcome, probe time, kid, source, evaluator build and decision_expiry <= exp. Stored probes stay cache_hit; fresh_probe needs request-time evidence; errors have null evidence/dates; legacy provenance stays unknown. Atomic nonces persist 24h. Why: caching never renews decisions or grants authority; public GETs stay unchanged.
- Repository first-task examples run standalone with Python's standard library, validate a returned provider contract against a recipe-specific HTTPS allowlist, and require a complete downstream response before success. Why: GitHub onboarding must demonstrate real execution without credentials, arbitrary endpoint execution, or fabricated conversion evidence.
- Power Platform response definitions expose discovery call/trust contracts and named status health fields. Why: imported actions must return actionable provider endpoints and health evidence instead of opaque objects.
- Authenticated and anonymous MCP transports share intent-based usage instructions without quota, key, email or auxiliary-link guidance; optional offers stay in tool results and quota notices. Why: review metadata must remain capability-focused and consistent across transports.
- HTTP and MCP capability discovery share whole-word relevance, explicit geographic eligibility and named-service priority in registry-core. Why: incidental text fragments and generic tags must not override a requested service or country.
- Read-only MCP tools share an optional key invitation appended as text without changing structured results or initiating key creation. Why: both authenticated and anonymous transports must offer the same next step without breaking consumers or user consent.

- Public tutorials share their section content with downloadable dev.to Markdown in a browser-safe module. Why: on-site instructions and publication drafts must stay consistent without a second manually maintained article.

- Paid checkout returns explicitly request bounded refreshes of server-confirmed access and key quotas before showing onboarding; return parameters never grant access. Why: payment notifications may arrive after the first cached Free read.

- Pinned publisher data-quality checks run every hourly probe cycle independently of catalog rotation, retry failed or unavailable observations before persisting evidence in schema_detail, and feed confirmed watches with freshness and volume transitions. Why: an HTTP 200 does not establish that the returned data is current or complete, and cold starts must get the confirmation retry.

- Subscription purchase intents persist in same-origin session storage with an expiry and return through public auth after session hydration to a validated pricing plan; checkout revalidates the account and returns to key onboarding. Why: OAuth callbacks can lose query parameters or finish session hydration after the page mounts.

- Schema validation is a third probe layer (liveness → capability → schema) in `src/lib/schema-probe.server.ts`, keyed by entry slug in `SCHEMA_PROFILES`; only pinned entries (AI APIs first) are shape-checked. Why: a 200 that parses but misses a required field is the failure agents hit hardest, and error envelopes are the honest contract verifiable without provider keys.
- The site root accepts MCP JSON-RPC POSTs through the anonymous MCP handler as a compatibility fallback. Why: some directory checkers test the website URL instead of the declared endpoint.
- MCP dispatch validates JSON-RPC envelopes before quota use; retired slugs resolve through entry_aliases and approved-only reads on HTTP, public pages and MCP. Why: malformed probes must not execute tools, and confirmed duplicates must not break callers or expose retired entries.
- Agent-key submissions are limited to 1 per key AND 1 per source address per 24h (src/lib/mcp/agent-submit.server.ts). Why: one operator minted 15 keys in 20h to bypass the per-key limit.
- Reviewer analytics exclude command-injection probes from demand gaps and split MCP traffic by anonymous versus keyed calls; MCP handshakes are not discovery quota usage. Why: repeated scanner traffic must not be mistaken for customer demand or active keys.

- After every code change, mirror the project to GitHub Strategiumfinancepartner/AgentNexus with `python3 scripts/github-sync.py` (needs LOVABLE_API_KEY + GITHUB_API_KEY). Why: M8ven Live re-scores the listing from that repo on each push, and Lovable sync does not target it.
- Per-entry agent health cards live at /api/public/health-card/<slug> (probe, transport, auth shape, schema hash, proof, last failure, retry cost). Why: agents rank servers on live evidence, not READMEs.
- Caller segmentation (publisher > crawler > ai_agent > monitor > developer) lives in src/lib/segments.ts and feeds the Audience 'Segments' tab. Why: monitor recurrence must never be read as user retention.
- Segment searches exclude catalog listing; publisher attribution requires entry ownership, and explicit probe signatures remain monitors. Why: status lookups, handshakes, and tool enumeration are not customer intent.
- Liveness HTTP attempts have independent timeouts and outage confirmation uses GET directly. Why: a timed-out HEAD must not make a working MCP endpoint appear offline.
- Each API key records its minting channel in api_keys.origin, guessed from the user-agent by src/lib/key-origin.ts. Why: to know which distribution channel (SDKs, npm, n8n, AI clients, site) produces keys; it is an unverified signal.
- Publisher reports (src/lib/entry-report.ts) count search appearances from entry_appearances and opens from access_events (HTTP path or MCP `get_entry?slug=`), excluding crawlers/monitors from headline numbers; visible only to the submitter or reviewers. Why: publishers pay for evidence of real agent attention, not robot traffic.
- Alert sends go through `src/lib/alert-delivery.server.ts`: every email/webhook is logged in watch_deliveries, failures stay pending and are retried hourly (max 5), webhooks are HMAC-signed. Why: a failed send must never be silently marked as notified.
- Data-quality results live in entries.data_* (never schema_*), and outages are confirmed only after 2 consecutive failed probes (entries.down_since). Why: data staleness must not masquerade as schema drift, and one flaky probe must not page a publisher.
- Publisher alert settings (entry_alert_settings) fire only for a live Publisher subscription via `publisher-alerts.server.ts`. Why: per-source staleness, thresholds and signed webhooks are the paid Publisher feature.
- Discovery matches carry `current_health` (latest probes) separately from `trust` (history), and down/degraded matches get advisory `alternatives` from `pickAlternatives` in registry-core. Why: agents must not confuse "up now" with "reliable", and fallbacks are never auto-called.
- Monthly publisher reports run from the hourly cycle on the 1st (UTC) via `publisher-monthly.server.ts`, deduped per entry+month in watch_deliveries; non-paying sends require ops_config `monthly_reports_free`=on. Why: no duplicate or unauthorised marketing email, robots excluded from headline numbers.
- Public demos (`src/lib/demos.ts`) run the real discovery engine at page load and label the timestamp; articles live in `src/lib/articles.ts` and export to docs/articles. Why: never present static examples as live tests.
- Declared tool-schema drift compares only within the same (endpoint, negotiated protocol version) subject and needs 2 consecutive matching probes (src/lib/schema-baseline.ts). Why: rolling deploys behind load balancers must not produce phantom drift.
- Schema state keeps 24h of complete shape observations; a subject whose shapes keep alternating for 6h+ is reported as split_fleet, not drift; health cards recompute fleet counts at read time and expose complete_observations_24h plus last_complete_at, preserving observations_24h as an alias; a known empty window yields unobserved_24h while missing legacy history remains unknown. Why: incomplete probes, empty windows and aging cached subjects must not masquerade as fresh fleet evidence.

- Feedback and beta interest go to public.user_feedback through `submitFeedback` (service role only, IP stored as hash, 5/source/24h); the prompt shows once per browser after a copy action. Why: optional, no account, no repeated prompts, no raw personal data.
- Permanent agent instructions live in src/lib/agent-instructions.ts and only cover discover, verify and replace. Why: agents must not call Nexus unnecessarily.
