CREATE OR REPLACE FUNCTION public.ensure_first_account_key(p_user_id uuid, p_prefix text, p_hash text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF p_user_id IS NULL OR p_prefix !~ '^nx_[0-9a-f]{8}$' OR p_hash !~ '^[0-9a-f]{64}$' THEN RAISE EXCEPTION 'Invalid key parameters'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text, 41));
  IF EXISTS (SELECT 1 FROM public.api_keys WHERE user_id = p_user_id) THEN RETURN false; END IF;
  INSERT INTO public.api_keys(user_id, name, key_prefix, key_hash, origin) VALUES(p_user_id, 'default', p_prefix, p_hash, 'site');
  RETURN true;
END; $$;
REVOKE ALL ON FUNCTION public.ensure_first_account_key(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_first_account_key(uuid, text, text) TO service_role;