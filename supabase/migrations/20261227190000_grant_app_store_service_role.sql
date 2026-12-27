-- Ensure the server-side service_role can read and write public.app_store
-- while keeping direct anon/authenticated access revoked.
revoke all on table public.app_store from anon, authenticated;
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.app_store to service_role;
