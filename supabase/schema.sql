-- PatoApp schema. Run once in Supabase → SQL Editor (safe to re-run for functions/policies).

-- ───────────────────────── Tables ─────────────────────────
create table if not exists couples (
  id uuid primary key default gen_random_uuid(),
  invite_code text unique not null,
  duck_name text not null,
  created_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null,
  color text not null default '#EC8366',
  couple_id uuid references couples on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists goals (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references couples on delete cascade,
  owner_id uuid references profiles on delete cascade, -- null = joint
  title text not null,
  description text not null default '',
  icon text not null default '🎯',
  target_date date,
  completed_at timestamptz,
  archived boolean not null default false,
  created_by uuid not null references profiles on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists habits (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references couples on delete cascade,
  goal_id uuid references goals on delete set null,
  owner_id uuid references profiles on delete cascade, -- null = joint
  title text not null,
  description text not null default '',
  icon text not null default '✨',
  kind text not null default 'check' check (kind in ('check', 'count')),
  target int not null default 1 check (target >= 1),
  unit text not null default '',
  schedule text not null default 'daily' check (schedule in ('daily', 'days', 'weekly')),
  days int[] not null default '{}', -- 0 = Sunday … 6 = Saturday
  times_per_week int not null default 3 check (times_per_week between 1 and 7),
  time_of_day text, -- informative only, "HH:MM"
  archived boolean not null default false,
  created_by uuid not null references profiles on delete cascade,
  created_at timestamptz not null default now()
);

-- How many coins `user_id` receives for completing `habit_id`. Set by the partner of user_id.
create table if not exists habit_values (
  habit_id uuid not null references habits on delete cascade,
  user_id uuid not null references profiles on delete cascade,
  coins int not null check (coins >= 0),
  set_by uuid not null references profiles on delete cascade,
  updated_at timestamptz not null default now(),
  primary key (habit_id, user_id)
);

create table if not exists completions (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references habits on delete cascade,
  user_id uuid not null references profiles on delete cascade,
  day date not null,
  count int not null default 0,
  done boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (habit_id, user_id, day)
);

-- Every coin movement. amount null = earned but waiting for the partner to set the habit's value.
create table if not exists coin_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  amount int,
  reason text not null, -- habit | goal | shop | reward | reward_refund | message
  label text not null default '',
  habit_id uuid references habits on delete cascade,
  day date,
  ref uuid,
  created_at timestamptz not null default now()
);
create unique index if not exists coin_ledger_habit_day on coin_ledger (user_id, habit_id, day) where reason = 'habit';

create table if not exists shop_items (
  id text primary key,
  price int not null,
  category text not null -- hat | glasses | neck | room
);

create table if not exists duck_items (
  couple_id uuid not null references couples on delete cascade,
  item_id text not null references shop_items,
  bought_by uuid not null references profiles on delete cascade,
  equipped boolean not null default true,
  bought_at timestamptz not null default now(),
  primary key (couple_id, item_id)
);

create table if not exists rewards (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references couples on delete cascade,
  title text not null,
  description text not null default '',
  icon text not null default '🎁',
  for_user uuid references profiles on delete cascade, -- null = joint (each pays half)
  price int check (price > 0),                        -- null until the partner sets it
  priced_by uuid references profiles on delete set null,
  archived boolean not null default false,
  created_by uuid not null references profiles on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists reward_purchases (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references couples on delete cascade,
  reward_id uuid not null references rewards on delete cascade,
  buyer_id uuid not null references profiles on delete cascade,
  cost int not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'used')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  used_at timestamptz
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references couples on delete cascade,
  sender_id uuid not null references profiles on delete cascade,
  receiver_id uuid not null references profiles on delete cascade,
  habit_id uuid references habits on delete set null,
  kind text not null check (kind in ('preset', 'custom', 'reaction')),
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Seed shop ─────────────────────────
insert into shop_items (id, price, category) values
  ('hat_party', 40, 'hat'), ('hat_beanie', 60, 'hat'), ('hat_flower', 50, 'hat'),
  ('hat_cowboy', 90, 'hat'), ('hat_top', 120, 'hat'), ('hat_crown', 250, 'hat'),
  ('glasses_round', 50, 'glasses'), ('glasses_sun', 80, 'glasses'), ('glasses_heart', 100, 'glasses'),
  ('neck_bow', 40, 'neck'), ('neck_scarf', 70, 'neck'), ('neck_bandana', 60, 'neck'), ('neck_pearls', 150, 'neck'),
  ('room_rug', 60, 'room'), ('room_plant', 50, 'room'), ('room_lamp', 80, 'room'), ('room_bed', 150, 'room'),
  ('room_frame', 70, 'room'), ('room_shelf', 110, 'room'), ('room_lights', 90, 'room'), ('room_pond', 200, 'room'),
  ('room_wallpaper', 120, 'room'), ('room_ducky', 40, 'room'), ('room_clock', 60, 'room')
on conflict (id) do update set price = excluded.price, category = excluded.category;

-- ───────────────────────── Helpers ─────────────────────────
create or replace function my_couple() returns uuid
language sql stable security definer set search_path = public as $$
  select couple_id from profiles where id = auth.uid()
$$;

create or replace function partner_of(uid uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select p2.id from profiles p1 join profiles p2 on p2.couple_id = p1.couple_id and p2.id <> p1.id
  where p1.id = uid and p1.couple_id is not null limit 1
$$;

create or replace function lisbon_today() returns date
language sql stable as $$ select (now() at time zone 'Europe/Lisbon')::date $$;

create or replace function coin_balance(uid uuid) returns int
language sql stable security definer set search_path = public as $$
  select coalesce(sum(amount), 0)::int from coin_ledger where user_id = uid
$$;

create or replace function require_couple() returns uuid
language plpgsql stable security definer set search_path = public as $$
declare c uuid;
begin
  c := my_couple();
  if c is null then raise exception 'You are not in a couple yet'; end if;
  return c;
end $$;

-- New auth user → profile
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- ───────────────────────── Pairing ─────────────────────────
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

create or replace function join_couple(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare c uuid;
begin
  if my_couple() is not null then raise exception 'Already in a couple'; end if;
  select id into c from couples where invite_code = upper(trim(p_code));
  if c is null then raise exception 'Invalid code'; end if;
  if (select count(*) from profiles where couple_id = c) >= 2 then raise exception 'This couple is already complete'; end if;
  update profiles set couple_id = c, color = '#2A9D8F' where id = auth.uid();
  return c;
end $$;

-- ───────────────────────── Habits & coins ─────────────────────────
-- Recompute the ledger rows a habit/day earns.
create or replace function sync_habit_coins(p_habit uuid, p_day date) returns void
language plpgsql security definer set search_path = public as $$
declare h habits; receivers uuid[]; earned boolean; r uuid; v int;
begin
  select * into h from habits where id = p_habit;
  if h.owner_id is null then
    receivers := array(select id from profiles where couple_id = h.couple_id);
    earned := array_length(receivers, 1) = 2 and (
      select count(*) from completions where habit_id = p_habit and day = p_day and done
    ) = 2;
  else
    receivers := array[h.owner_id];
    earned := exists (select 1 from completions where habit_id = p_habit and day = p_day and done and user_id = h.owner_id);
  end if;

  foreach r in array receivers loop
    if earned then
      select coins into v from habit_values where habit_id = p_habit and user_id = r;
      insert into coin_ledger (user_id, amount, reason, label, habit_id, day)
      values (r, v, 'habit', h.icon || ' ' || h.title, p_habit, p_day)
      on conflict (user_id, habit_id, day) where reason = 'habit' do nothing;
    else
      delete from coin_ledger where user_id = r and habit_id = p_habit and day = p_day and reason = 'habit';
    end if;
  end loop;
end $$;

create or replace function set_completion(p_habit uuid, p_day date, p_count int) returns void
language plpgsql security definer set search_path = public as $$
declare h habits; c uuid;
begin
  c := require_couple();
  select * into h from habits where id = p_habit and couple_id = c;
  if h.id is null then raise exception 'Habit not found'; end if;
  if h.owner_id is not null and h.owner_id <> auth.uid() then raise exception 'Not your habit'; end if;
  if p_day not in (lisbon_today(), lisbon_today() - 1) then raise exception 'You can only mark today or yesterday'; end if;

  insert into completions (habit_id, user_id, day, count, done, updated_at)
  values (p_habit, auth.uid(), p_day, greatest(p_count, 0), greatest(p_count, 0) >= h.target, now())
  on conflict (habit_id, user_id, day) do update
    set count = excluded.count, done = excluded.done, updated_at = now();

  perform sync_habit_coins(p_habit, p_day);
end $$;

-- Partner sets how much a habit is worth for `p_receiver`. Pending earnings get filled in.
create or replace function set_habit_value(p_habit uuid, p_receiver uuid, p_coins int) returns void
language plpgsql security definer set search_path = public as $$
declare h habits;
begin
  select * into h from habits where id = p_habit and couple_id = require_couple();
  if h.id is null then raise exception 'Habit not found'; end if;
  if p_receiver <> partner_of(auth.uid()) then raise exception 'Only your partner can set what your habits are worth'; end if;
  if h.owner_id is not null and h.owner_id <> p_receiver then raise exception 'That person does not earn from this habit'; end if;
  if p_coins < 0 or p_coins > 1000 then raise exception 'Value must be between 0 and 1000'; end if;

  insert into habit_values (habit_id, user_id, coins, set_by, updated_at)
  values (p_habit, p_receiver, p_coins, auth.uid(), now())
  on conflict (habit_id, user_id) do update set coins = excluded.coins, set_by = excluded.set_by, updated_at = now();

  update coin_ledger set amount = p_coins
  where habit_id = p_habit and user_id = p_receiver and reason = 'habit' and amount is null;
end $$;

-- ───────────────────────── Goals ─────────────────────────
create or replace function complete_goal(p_goal uuid) returns void
language plpgsql security definer set search_path = public as $$
declare g goals; r uuid;
begin
  select * into g from goals where id = p_goal and couple_id = require_couple();
  if g.id is null then raise exception 'Goal not found'; end if;
  if g.completed_at is not null then return; end if;
  if g.owner_id is not null and g.owner_id <> auth.uid() then raise exception 'Only the owner can complete this goal'; end if;
  update goals set completed_at = now() where id = p_goal;
  for r in select id from profiles where couple_id = g.couple_id and (g.owner_id is null or id = g.owner_id) loop
    insert into coin_ledger (user_id, amount, reason, label, ref) values (r, 100, 'goal', g.icon || ' ' || g.title, p_goal);
  end loop;
end $$;

create or replace function reopen_goal(p_goal uuid) returns void
language plpgsql security definer set search_path = public as $$
declare g goals;
begin
  select * into g from goals where id = p_goal and couple_id = require_couple();
  if g.id is null then raise exception 'Goal not found'; end if;
  if g.owner_id is not null and g.owner_id <> auth.uid() then raise exception 'Only the owner can reopen this goal'; end if;
  update goals set completed_at = null where id = p_goal;
  delete from coin_ledger where ref = p_goal and reason = 'goal';
end $$;

-- ───────────────────────── Shop ─────────────────────────
create or replace function buy_item(p_item text) returns void
language plpgsql security definer set search_path = public as $$
declare c uuid; it shop_items;
begin
  c := require_couple();
  select * into it from shop_items where id = p_item;
  if it.id is null then raise exception 'Item not found'; end if;
  if exists (select 1 from duck_items where couple_id = c and item_id = p_item) then raise exception 'Already owned'; end if;
  if coin_balance(auth.uid()) < it.price then raise exception 'Not enough coins'; end if;
  insert into coin_ledger (user_id, amount, reason, label) values (auth.uid(), -it.price, 'shop', p_item);
  -- one equipped item per wearable slot
  if it.category <> 'room' then
    update duck_items d set equipped = false from shop_items s
    where d.couple_id = c and s.id = d.item_id and s.category = it.category;
  end if;
  insert into duck_items (couple_id, item_id, bought_by) values (c, p_item, auth.uid());
end $$;

create or replace function toggle_item(p_item text) returns void
language plpgsql security definer set search_path = public as $$
declare c uuid; it shop_items; now_on boolean;
begin
  c := require_couple();
  select * into it from shop_items where id = p_item;
  select not equipped into now_on from duck_items where couple_id = c and item_id = p_item;
  if now_on is null then raise exception 'Not owned'; end if;
  if now_on and it.category <> 'room' then
    update duck_items d set equipped = false from shop_items s
    where d.couple_id = c and s.id = d.item_id and s.category = it.category;
  end if;
  update duck_items set equipped = now_on where couple_id = c and item_id = p_item;
end $$;

-- ───────────────────────── Rewards ─────────────────────────
-- Who sets the price: the partner of for_user; for joint rewards, whoever did not create it.
create or replace function set_reward_price(p_reward uuid, p_price int) returns void
language plpgsql security definer set search_path = public as $$
declare rw rewards;
begin
  select * into rw from rewards where id = p_reward and couple_id = require_couple();
  if rw.id is null then raise exception 'Reward not found'; end if;
  if (rw.for_user is not null and rw.for_user = auth.uid()) or (rw.for_user is null and rw.created_by = auth.uid()) then
    raise exception 'Your partner decides what this reward costs';
  end if;
  if p_price < 1 or p_price > 100000 then raise exception 'Invalid price'; end if;
  update rewards set price = p_price, priced_by = auth.uid() where id = p_reward;
end $$;

create or replace function request_reward(p_reward uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare rw rewards; share int; pid uuid; partner uuid;
begin
  select * into rw from rewards where id = p_reward and couple_id = require_couple() and not archived;
  if rw.id is null then raise exception 'Reward not found'; end if;
  if rw.price is null then raise exception 'Waiting for your partner to set the price'; end if;
  if rw.for_user is not null and rw.for_user <> auth.uid() then raise exception 'This reward is for your partner'; end if;
  partner := partner_of(auth.uid());
  share := case when rw.for_user is null then ceil(rw.price / 2.0)::int else rw.price end;
  if coin_balance(auth.uid()) < share then raise exception 'Not enough coins'; end if;
  if rw.for_user is null and coin_balance(partner) < rw.price - share then
    raise exception 'Your partner does not have enough coins for their half';
  end if;
  insert into reward_purchases (couple_id, reward_id, buyer_id, cost)
  values (rw.couple_id, p_reward, auth.uid(), rw.price) returning id into pid;
  insert into coin_ledger (user_id, amount, reason, label, ref) values (auth.uid(), -share, 'reward', rw.icon || ' ' || rw.title, pid);
  return pid;
end $$;

create or replace function decide_reward(p_purchase uuid, p_approve boolean) returns void
language plpgsql security definer set search_path = public as $$
declare pu reward_purchases; rw rewards; other_half int;
begin
  select * into pu from reward_purchases where id = p_purchase and couple_id = require_couple();
  if pu.id is null or pu.status <> 'pending' then raise exception 'Nothing to decide'; end if;
  if pu.buyer_id = auth.uid() then raise exception 'Your partner has to approve this'; end if;
  select * into rw from rewards where id = pu.reward_id;
  if p_approve then
    if rw.for_user is null then
      other_half := pu.cost - ceil(pu.cost / 2.0)::int;
      if coin_balance(auth.uid()) < other_half then raise exception 'Not enough coins for your half'; end if;
      insert into coin_ledger (user_id, amount, reason, label, ref) values (auth.uid(), -other_half, 'reward', rw.icon || ' ' || rw.title, pu.id);
    end if;
    update reward_purchases set status = 'approved', decided_at = now() where id = pu.id;
  else
    update reward_purchases set status = 'rejected', decided_at = now() where id = pu.id;
    insert into coin_ledger (user_id, amount, reason, label, ref)
    select pu.buyer_id, -amount, 'reward_refund', label, pu.id from coin_ledger where ref = pu.id and reason = 'reward' and user_id = pu.buyer_id;
  end if;
end $$;

create or replace function cancel_reward(p_purchase uuid) returns void
language plpgsql security definer set search_path = public as $$
declare pu reward_purchases;
begin
  select * into pu from reward_purchases where id = p_purchase and couple_id = require_couple();
  if pu.id is null or pu.status <> 'pending' or pu.buyer_id <> auth.uid() then raise exception 'Cannot cancel'; end if;
  update reward_purchases set status = 'rejected', decided_at = now() where id = pu.id;
  insert into coin_ledger (user_id, amount, reason, label, ref)
  select pu.buyer_id, -amount, 'reward_refund', label, pu.id from coin_ledger where ref = pu.id and reason = 'reward' and user_id = pu.buyer_id;
end $$;

create or replace function use_reward(p_purchase uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update reward_purchases set status = 'used', used_at = now()
  where id = p_purchase and couple_id = require_couple() and status = 'approved';
  if not found then raise exception 'Voucher not available'; end if;
end $$;

-- ───────────────────────── Messages ─────────────────────────
create or replace function send_message(p_kind text, p_body text, p_habit uuid default null) returns void
language plpgsql security definer set search_path = public as $$
declare c uuid; partner uuid;
begin
  c := require_couple();
  partner := partner_of(auth.uid());
  if partner is null then raise exception 'No partner yet'; end if;
  if length(trim(p_body)) = 0 or length(p_body) > 280 then raise exception 'Message must be 1–280 characters'; end if;
  if p_kind = 'custom' then
    if coin_balance(auth.uid()) < 5 then raise exception 'Custom messages cost 5 coins'; end if;
    insert into coin_ledger (user_id, amount, reason, label) values (auth.uid(), -5, 'message', 'Custom message');
  elsif p_kind not in ('preset', 'reaction') then
    raise exception 'Invalid kind';
  end if;
  insert into messages (couple_id, sender_id, receiver_id, habit_id, kind, body)
  values (c, auth.uid(), partner, p_habit, p_kind, trim(p_body));
end $$;

-- ───────────────────────── RLS ─────────────────────────
alter table couples enable row level security;
alter table profiles enable row level security;
alter table goals enable row level security;
alter table habits enable row level security;
alter table habit_values enable row level security;
alter table completions enable row level security;
alter table coin_ledger enable row level security;
alter table shop_items enable row level security;
alter table duck_items enable row level security;
alter table rewards enable row level security;
alter table reward_purchases enable row level security;
alter table messages enable row level security;

drop policy if exists couples_rw on couples;
create policy couples_rw on couples for all using (id = my_couple()) with check (id = my_couple());

drop policy if exists profiles_read on profiles;
create policy profiles_read on profiles for select using (id = auth.uid() or couple_id = my_couple());
drop policy if exists profiles_update on profiles;
create policy profiles_update on profiles for update using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists goals_rw on goals;
create policy goals_rw on goals for all using (couple_id = my_couple()) with check (couple_id = my_couple());
drop policy if exists habits_rw on habits;
create policy habits_rw on habits for all using (couple_id = my_couple()) with check (couple_id = my_couple());
drop policy if exists rewards_rw on rewards;
create policy rewards_rw on rewards for all using (couple_id = my_couple()) with check (couple_id = my_couple());

-- read-only from the client (writes go through the functions above)
drop policy if exists habit_values_read on habit_values;
create policy habit_values_read on habit_values for select using (exists (select 1 from habits h where h.id = habit_id and h.couple_id = my_couple()));
drop policy if exists completions_read on completions;
create policy completions_read on completions for select using (exists (select 1 from habits h where h.id = habit_id and h.couple_id = my_couple()));
drop policy if exists ledger_read on coin_ledger;
create policy ledger_read on coin_ledger for select using (exists (select 1 from profiles p where p.id = user_id and p.couple_id = my_couple()));
drop policy if exists shop_read on shop_items;
create policy shop_read on shop_items for select using (true);
drop policy if exists duck_items_read on duck_items;
create policy duck_items_read on duck_items for select using (couple_id = my_couple());
drop policy if exists purchases_read on reward_purchases;
create policy purchases_read on reward_purchases for select using (couple_id = my_couple());
drop policy if exists messages_read on messages;
create policy messages_read on messages for select using (couple_id = my_couple());
drop policy if exists messages_mark_read on messages;
create policy messages_mark_read on messages for update using (receiver_id = auth.uid()) with check (receiver_id = auth.uid());

-- ───────────────────────── Grants ─────────────────────────
-- Newer Supabase projects don't expose new tables automatically.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on shop_items to anon;
grant execute on all functions in schema public to authenticated;

-- ───────────────────────── Realtime ─────────────────────────
do $$
declare t text;
begin
  foreach t in array array['couples','profiles','goals','habits','habit_values','completions','coin_ledger','duck_items','rewards','reward_purchases','messages'] loop
    begin
      execute format('alter publication supabase_realtime add table %I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;
