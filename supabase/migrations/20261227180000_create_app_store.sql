create table if not exists public.app_store (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.app_store enable row level security;

create or replace function public.touch_app_store_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists app_store_updated_at on public.app_store;
create trigger app_store_updated_at
before update on public.app_store
for each row execute function public.touch_app_store_updated_at();
