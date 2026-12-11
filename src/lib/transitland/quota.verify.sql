-- Zero Transitland calls. Run after quota.sql in the project's SQL Editor.
-- All test rows and increments are rolled back. No pilot allowance is created.
begin;
do $$
declare
  test_id text := 'transitland-check-' || gen_random_uuid()::text;
  actual_attempts bigint;
begin
  if has_function_privilege('anon', 'public.reserve_transitland_attempt(text)', 'EXECUTE')
     or has_function_privilege('authenticated', 'public.reserve_transitland_attempt(text)', 'EXECUTE') then
    raise exception 'FAIL: public client roles can reserve attempts';
  end if;
  if has_table_privilege('anon', 'public.transitland_budgets', 'SELECT,INSERT,UPDATE,DELETE')
     or has_table_privilege('authenticated', 'public.transitland_budgets', 'SELECT,INSERT,UPDATE,DELETE') then
    raise exception 'FAIL: public client roles have budget table access';
  end if;
  if not has_function_privilege('service_role', 'public.reserve_transitland_attempt(text)', 'EXECUTE') then
    raise exception 'FAIL: service_role cannot reserve attempts';
  end if;
  if public.reserve_transitland_attempt(test_id) is distinct from false then
    raise exception 'FAIL: missing budget permitted';
  end if;
  insert into public.transitland_budgets (id, max_attempts, enabled, expires_at)
  values (test_id, 1, false, clock_timestamp() + interval '10 minutes');
  if public.reserve_transitland_attempt(test_id) is distinct from false then
    raise exception 'FAIL: disabled budget permitted';
  end if;
  update public.transitland_budgets set enabled = true, expires_at = clock_timestamp() - interval '1 minute' where id = test_id;
  if public.reserve_transitland_attempt(test_id) is distinct from false then
    raise exception 'FAIL: expired budget permitted';
  end if;
  update public.transitland_budgets set expires_at = clock_timestamp() + interval '10 minutes' where id = test_id;
  if public.reserve_transitland_attempt(test_id) is distinct from true then
    raise exception 'FAIL: valid budget denied';
  end if;
  if public.reserve_transitland_attempt(test_id) is distinct from false then
    raise exception 'FAIL: exhausted budget permitted';
  end if;
  select attempts into actual_attempts from public.transitland_budgets where id = test_id;
  if actual_attempts <> 1 then
    raise exception 'FAIL: attempt count incorrect';
  end if;
  raise notice 'PASS: budget lifecycle and role privileges. Separate-session concurrency verification still required.';
end;
$$;
rollback;
