REVOKE SELECT ON public.entries FROM anon, authenticated;
GRANT SELECT (
  id, slug, name, category, summary, description, auth_mode, endpoint, docs_url, tags, status,
  reviewed_at, health_ok, health_status_code, health_latency_ms, health_checked_at, created_at, updated_at,
  capabilities, auth_params, input_format, output_format, rate_limit, pricing, invocation_example,
  verified, verified_at, featured, checks_total, checks_ok, avg_latency_ms,
  capability_ok, capability_detail, capability_checked_at, discovered_tools, source, probe_url, reports_count,
  schema_ok, schema_detail, schema_checked_at, data_ok, data_detail, data_checked_at,
  consecutive_failures, down_since, mcp_protocol_version, tool_schemas, tool_schema_changes,
  tool_schema_changed_at, tool_schema_state, tool_schema_subject
) ON public.entries TO anon, authenticated;

COMMENT ON COLUMN public.entries.review_note IS 'Private: not granted to browser roles; read through server code after a caller check.';
COMMENT ON COLUMN public.entries.submitted_by IS 'Private: not granted to browser roles; read through server code after a caller check.';

DROP POLICY IF EXISTS "Anyone can read votes on approved entries" ON public.entry_votes;
DROP POLICY IF EXISTS "Signed-in users can read votes" ON public.entry_votes;
CREATE POLICY "Users can read their own votes" ON public.entry_votes
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
REVOKE ALL ON public.entry_votes FROM anon;
REVOKE ALL ON public.entry_vote_counts FROM anon;
COMMENT ON VIEW public.entry_vote_counts IS 'DEPRECATED: replaced by entry_vote_totals()';