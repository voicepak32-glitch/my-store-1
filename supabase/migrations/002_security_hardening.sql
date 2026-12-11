-- Security hardening: keep customer-facing RPCs public, restrict admin mutations.
-- Existing RLS policies still use is_store_admin()/is_store_owner(), so those helpers remain executable.
ALTER FUNCTION public.set_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.normalize_pk_phone(text) SET search_path = public, pg_temp;

-- These are trigger-only functions; PostgREST clients must not invoke them directly.
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;

-- Admin-only mutations: authenticated admins still pass the in-function role checks.
-- Anonymous visitors do not need access to inventory or order-status administration.
REVOKE ALL ON FUNCTION public.adjust_inventory(uuid, uuid, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.adjust_inventory(uuid, uuid, integer, text) TO authenticated;

REVOKE ALL ON FUNCTION public.update_order_status(uuid, text, text, text, text, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_order_status(uuid, text, text, text, text, boolean, text) TO authenticated;

REVOKE ALL ON FUNCTION public.create_manual_whatsapp_order(text, text, text, text, text, text, jsonb, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_manual_whatsapp_order(text, text, text, text, text, text, jsonb, boolean, text) TO authenticated;
