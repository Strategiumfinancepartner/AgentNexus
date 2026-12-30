ALTER TABLE public.entry_alert_settings
  ADD COLUMN IF NOT EXISTS email_confirmed_at timestamptz,
  ADD COLUMN IF NOT EXISTS email_confirm_token text;
CREATE UNIQUE INDEX IF NOT EXISTS entry_alert_settings_confirm_token_idx
  ON public.entry_alert_settings (email_confirm_token) WHERE email_confirm_token IS NOT NULL;

ALTER TABLE public.submission_contacts
  ADD COLUMN IF NOT EXISTS confirmed_at timestamptz,
  ADD COLUMN IF NOT EXISTS confirm_token text;
CREATE UNIQUE INDEX IF NOT EXISTS submission_contacts_confirm_token_idx
  ON public.submission_contacts (confirm_token) WHERE confirm_token IS NOT NULL;

-- Contact addresses are read only by server code after an admin check.
DROP POLICY IF EXISTS "Reviewers can read submission contacts" ON public.submission_contacts;
REVOKE ALL ON public.submission_contacts FROM anon, authenticated;

-- Reviewers read only the columns the review screens show.
REVOKE ALL ON public.spam_blocks FROM anon, authenticated;
GRANT SELECT (id, actor, name, category, summary, endpoint, score, reasons, created_at)
  ON public.spam_blocks TO authenticated;
REVOKE ALL ON public.invocation_reports FROM anon, authenticated;
GRANT SELECT (id, entry_id, slug, outcome, status_code, error, latency_ms, source, created_at)
  ON public.invocation_reports TO authenticated;

-- Aggregate vote totals without exposing who voted.
CREATE OR REPLACE FUNCTION public.entry_vote_totals()
RETURNS TABLE(entry_id uuid, slug text, votes integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT e.id, e.slug, count(v.id)::int
  FROM public.entries e
  JOIN public.entry_votes v ON v.entry_id = e.id
  WHERE e.status = 'approved'
  GROUP BY e.id, e.slug;
$$;
REVOKE EXECUTE ON FUNCTION public.entry_vote_totals() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.entry_vote_totals() TO authenticated, service_role;

-- Reputation: totals only, and only for the caller's own account.
CREATE OR REPLACE FUNCTION public.get_reputation(_user_id uuid)
RETURNS TABLE(approved_entries integer, votes_received integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT
    (SELECT count(*)::int FROM public.entries e
      WHERE e.submitted_by = _user_id AND e.status = 'approved'
        AND (auth.uid() IS NULL OR _user_id = auth.uid())),
    (SELECT count(*)::int FROM public.entry_votes v
      JOIN public.entries e ON e.id = v.entry_id
      WHERE e.submitted_by = _user_id AND e.status = 'approved'
        AND (auth.uid() IS NULL OR _user_id = auth.uid()));
$$;
REVOKE EXECUTE ON FUNCTION public.get_reputation(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_reputation(uuid) TO authenticated, service_role;

-- Submission and moderation rules enforced in the database.
CREATE OR REPLACE FUNCTION public.enforce_entry_submission()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  jwt_role text := coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',
    ''
  );
  is_system boolean;
  is_admin boolean;
  is_mod boolean;
BEGIN
  -- Trusted server-side ingest: no end user, or an explicit service-role token.
  is_system := (auth.uid() IS NULL AND (jwt_role = '' OR jwt_role = 'service_role'));
  IF is_system THEN
    NEW.slug := lower(NEW.slug);
    RETURN NEW;
  END IF;

  is_admin := coalesce(public.has_role(auth.uid(), 'admin'), false);
  is_mod := coalesce(public.has_role(auth.uid(), 'moderator'), false);

  IF TG_OP = 'INSERT' THEN
    -- Every account submission starts pending and is dated by the server.
    NEW.status := 'pending';
    NEW.reviewed_by := NULL;
    NEW.reviewed_at := NULL;
    NEW.review_note := NULL;
    NEW.health_ok := NULL;
    NEW.health_status_code := NULL;
    NEW.health_latency_ms := NULL;
    NEW.health_checked_at := NULL;
    NEW.verified := false;
    NEW.verified_at := NULL;
    NEW.verified_by := NULL;
    NEW.featured := false;
    NEW.submitted_by_actor := NULL;
    NEW.created_at := now();
    NEW.updated_at := now();
    NEW.checks_total := 0;
    NEW.checks_ok := 0;
    NEW.avg_latency_ms := NULL;
  ELSE
    NEW.created_at := OLD.created_at;
    NEW.submitted_by := OLD.submitted_by;
    NEW.submitted_by_actor := OLD.submitted_by_actor;
    NEW.checks_total := OLD.checks_total;
    NEW.checks_ok := OLD.checks_ok;
    NEW.avg_latency_ms := OLD.avg_latency_ms;

    IF NOT is_admin THEN
      IF NOT is_mod THEN
        NEW.status := OLD.status;
        NEW.reviewed_by := OLD.reviewed_by;
        NEW.reviewed_at := OLD.reviewed_at;
        NEW.review_note := OLD.review_note;
        NEW.verified := OLD.verified;
        NEW.verified_at := OLD.verified_at;
        NEW.verified_by := OLD.verified_by;
        NEW.featured := OLD.featured;
      ELSIF NEW.status IS DISTINCT FROM OLD.status
         OR NEW.verified IS DISTINCT FROM OLD.verified
         OR NEW.featured IS DISTINCT FROM OLD.featured THEN
        IF OLD.submitted_by = auth.uid() THEN
          RAISE EXCEPTION 'Reviewers cannot decide their own listing';
        END IF;
        IF NEW.status IS DISTINCT FROM OLD.status AND OLD.status <> 'pending' THEN
          RAISE EXCEPTION 'This listing was already decided';
        END IF;
      END IF;
    END IF;
  END IF;

  NEW.slug := lower(NEW.slug);
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS entries_enforce_submission ON public.entries;
CREATE TRIGGER entries_enforce_submission
  BEFORE INSERT OR UPDATE ON public.entries
  FOR EACH ROW EXECUTE FUNCTION public.enforce_entry_submission();