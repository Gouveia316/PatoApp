-- Patch 001: run once in Supabase → SQL Editor
create or replace function create_couple(p_duck_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare c uuid; code text;
begin
  if my_couple() is not null then raise exception 'Already in a couple'; end if;
  loop
    code := (select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '')
             from generate_series(1, 6));
    exit when not exists (select 1 from couples where invite_code = code);
  end loop;
  insert into couples (invite_code, duck_name, created_by) values (code, p_duck_name, auth.uid()) returning id into c;
  update profiles set couple_id = c where id = auth.uid();
  return c;
end $$;


-- ───────────────────────── Grants ─────────────────────────
-- Newer Supabase projects don't expose new tables automatically.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on shop_items to anon;
grant execute on all functions in schema public to authenticated;
