-- Apply manually to the shared Supabase database before enabling live calls.
-- No budget is created automatically. The default allowance is zero.
begin;
create table if not exists public.transitland_budgets (
  id text primary key,
  max_attempts bigint not null default 0 check (max_attempts >= 0),
  attempts bigint not null default 0 check (attempts >= 0 and attempts <= max_attempts),
  enabled boolean not null default false,
  expires_at timestamptz not null
);
alter table public.transitland_budgets enable row level security;
revoke all on public.transitland_budgets from public, anon, authenticated;

create or replace function public.reserve_transitland_attempt(p_budget_id text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare reserved boolean := false;
begin
  update public.transitland_budgets
  set attempts = attempts + 1
  where id = p_budget_id and enabled and expires_at > clock_timestamp()
    and attempts < max_attempts
  returning true into reserved;
  return coalesce(reserved, false);
end;
$$;
revoke all on function public.reserve_transitland_attempt(text) from public, anon, authenticated;
grant execute on function public.reserve_transitland_attempt(text) to service_role;
commit;
