CREATE TABLE public.user_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  kind text NOT NULL CHECK (kind IN ('beta','feedback')),
  outcome text CHECK (outcome IN ('integrated','found_not_integrated','not_found')),
  comment text CHECK (char_length(comment) <= 2000),
  contact text CHECK (char_length(contact) <= 200),
  context text CHECK (char_length(context) <= 200),
  source_hash text
);
GRANT ALL ON public.user_feedback TO service_role;
ALTER TABLE public.user_feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read feedback" ON public.user_feedback FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
GRANT SELECT ON public.user_feedback TO authenticated;
CREATE INDEX user_feedback_source_idx ON public.user_feedback (source_hash, created_at);