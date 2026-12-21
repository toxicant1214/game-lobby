-- ============================================================
-- 老師查看 2.0：班級、上線天數、錯題紀錄、班級／遊戲／關卡統計
-- 需要先跑過 play_log.sql。可以重複跑。
-- ============================================================

-- ---------- 班級 ----------
alter table public.student_codes add column if not exists klass text not null default '';

-- 主任室設定的班級清單（孩子登入時從這裡選）
create table if not exists public.class_list (
  name text primary key,
  sort int  not null default 0
);
alter table public.class_list enable row level security;
drop policy if exists "anyone can read class_list" on public.class_list;
create policy "anyone can read class_list" on public.class_list for select using (true);
grant select on public.class_list to anon, authenticated;

-- ---------- 每天有沒有上線（看上線比例用） ----------
create table if not exists public.code_days (
  code text not null,
  day  date not null,
  primary key (code, day)
);
alter table public.code_days enable row level security;   -- 只能透過函式讀

create or replace function public.trg_code_day()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.last_seen is not null and new.last_seen is distinct from old.last_seen then
    insert into code_days(code, day) values (new.code, (new.last_seen at time zone 'Asia/Taipei')::date)
    on conflict do nothing;
  end if;
  return new;
end $$;
drop trigger if exists code_day on public.student_codes;
create trigger code_day after update of last_seen on public.student_codes
  for each row execute function public.trg_code_day();

-- 舊資料補進來：玩過的日子 + 最後上線那天
insert into public.code_days(code, day)
  select distinct code, (played_at at time zone 'Asia/Taipei')::date from public.play_log
  union
  select code, (last_seen at time zone 'Asia/Taipei')::date from public.student_codes where last_seen is not null
on conflict do nothing;

-- ---------- 錯題紀錄：每答一題記一筆 ----------
create table if not exists public.answer_log (
  id     bigserial primary key,
  code   text not null,
  game   text not null,
  world  text not null,
  q      text not null,              -- 題目（遊戲裡看到的字）
  ok     boolean not null,
  pick   text not null default '',   -- 孩子選的答案
  at     timestamptz not null default now()
);
create index if not exists answer_log_game on public.answer_log(game, at);
alter table public.answer_log enable row level security;

-- 遊戲一次送一批（每玩完一關或離開頁面時）。p_items = [{"q":"題目","ok":true,"a":"選的答案"}, ...]
create or replace function public.log_answers(p_code text, p_game text, p_world text, p_items jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare c text := upper(trim(coalesce(p_code, ''))); n int;
begin
  if not exists (select 1 from student_codes where code = c and active) then return 0; end if;
  if not exists (select 1 from game_levels where game = p_game) then return 0; end if;
  if coalesce(p_world, '') !~ '^[A-Za-z0-9_-]{1,20}$' then return 0; end if;
  if jsonb_typeof(p_items) <> 'array' then return 0; end if;
  -- 防止灌資料：同一個孩子一分鐘內最多 300 筆
  if (select count(*) from answer_log where code = c and at > now() - interval '1 minute') > 300 then return 0; end if;
  insert into answer_log(code, game, world, q, ok, pick)
  select c, p_game, p_world, left(trim(x->>'q'), 200), coalesce((x->>'ok')::boolean, false), left(coalesce(x->>'a', ''), 80)
  from (select x from jsonb_array_elements(p_items) as e(x) limit 80) t
  where coalesce(trim(x->>'q'), '') <> '';
  get diagnostics n = row_count;
  return n;
end $$;
grant execute on function public.log_answers(text, text, text, jsonb) to anon, authenticated;

-- ---------- 孩子登入時自己選班級（只能選一次，之後由主任室改） ----------
create or replace function public.set_code_class(p_code text, p_class text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from class_list where name = p_class) then return false; end if;
  update student_codes set klass = p_class where code = upper(trim(p_code)) and active and klass = '';
  return found;
end $$;
grant execute on function public.set_code_class(text, text) to anon, authenticated;

-- 大廳登入時問：這個代碼有沒有班級了
create or replace function public.code_class(p_code text)
returns text language sql stable security definer set search_path = public as $$
  select klass from student_codes where code = upper(trim(p_code)) and active
$$;
grant execute on function public.code_class(text) to anon, authenticated;

-- ---------- 主任室：代碼清單多一欄班級、批次設定班級、管理班級清單 ----------
drop function if exists public.admin_list_codes(text);
create or replace function public.admin_list_codes(p_pass text)
returns table(code text, label text, active boolean, created_at timestamptz, last_seen timestamptz, klass text)
language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin(p_pass);
  return query select s.code, s.label, s.active, s.created_at, s.last_seen, s.klass
                 from student_codes s order by s.created_at, s.code;
end $$;
grant execute on function public.admin_list_codes(text) to anon;

create or replace function public.admin_set_class(p_pass text, p_codes text[], p_class text)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  perform assert_admin(p_pass);
  update student_codes set klass = left(trim(coalesce(p_class, '')), 20) where code = any(p_codes);
  get diagnostics n = row_count;
  return n;
end $$;
grant execute on function public.admin_set_class(text, text[], text) to anon;

create or replace function public.admin_save_classes(p_pass text, p_names text[])
returns int language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin(p_pass);
  delete from class_list where true;
  insert into class_list(name, sort)
    select left(trim(n), 20), min(i)::int from unnest(p_names) with ordinality as u(n, i)
    where trim(coalesce(n, '')) <> '' group by left(trim(n), 20);
  return (select count(*) from class_list);
end $$;
grant execute on function public.admin_save_classes(text, text[]) to anon;

-- ---------- 老師查看：孩子名單（含班級、上線天數） ----------
create or replace function public.teacher_kids(p_pass text)
returns table(code text, name text, klass text, last_seen timestamptz, days7 int, days30 int, days_all int)
language plpgsql security definer set search_path = public as $$
declare today date := (now() at time zone 'Asia/Taipei')::date;
begin
  perform assert_teacher(p_pass);
  return query
  select s.code, coalesce(nullif(s.label, ''), '（還沒填名字）'), s.klass, s.last_seen,
         (count(d.day) filter (where d.day > today - 7))::int,
         (count(d.day) filter (where d.day > today - 30))::int,
         count(d.day)::int
  from student_codes s
  left join code_days d on d.code = s.code
  where s.active and (s.label <> '' or s.last_seen is not null)
  group by s.code, s.label, s.klass, s.last_seen;
end $$;
grant execute on function public.teacher_kids(text) to anon, authenticated;

-- ---------- 老師查看：每個孩子每一關（期間內） ----------
create or replace function public.teacher_levels(p_pass text, p_since timestamptz)
returns table(game text, code text, world text, tries int, passed boolean, best int, first_score int, last_at timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  perform assert_teacher(p_pass);
  return query
  select l.game, l.code, l.world, count(*)::int, bool_or(l.passed), max(l.score),
         (array_agg(l.score order by l.played_at))[1], max(l.played_at)
  from play_log l
  where p_since is null or l.played_at >= p_since
  group by l.game, l.code, l.world;
end $$;
grant execute on function public.teacher_levels(text, timestamptz) to anon, authenticated;

-- ---------- 老師查看：錯題（每個孩子每一題答對／答錯幾次） ----------
create or replace function public.teacher_answers(p_pass text, p_since timestamptz)
returns table(game text, world text, q text, code text, wrong int, right_n int, last_ok boolean, picks text[])
language plpgsql security definer set search_path = public as $$
begin
  perform assert_teacher(p_pass);
  return query
  select a.game, min(a.world), a.q, a.code,
         (count(*) filter (where not a.ok))::int,
         (count(*) filter (where a.ok))::int,
         (array_agg(a.ok order by a.at desc))[1],
         (array_agg(distinct a.pick) filter (where not a.ok and a.pick <> ''))[1:5]
  from answer_log a
  where p_since is null or a.at >= p_since
  group by a.game, a.q, a.code;
end $$;
grant execute on function public.teacher_answers(text, timestamptz) to anon, authenticated;

-- 主任室清除某個遊戲的遊玩紀錄時，錯題也一起清（先備份）
create or replace function public.admin_reset_plays(p_pass text, p_game text)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  perform assert_admin(p_pass);
  insert into score_archive(season, source, data)
    select to_char(now() at time zone 'Asia/Taipei', 'YYYY-MM'), 'play_log', to_jsonb(x)
    from play_log x where p_game = 'all' or x.game = p_game;
  delete from play_log where p_game = 'all' or game = p_game;
  get diagnostics n = row_count;
  insert into score_archive(season, source, data)
    select to_char(now() at time zone 'Asia/Taipei', 'YYYY-MM'), 'answer_log', to_jsonb(x)
    from answer_log x where p_game = 'all' or x.game = p_game;
  delete from answer_log where p_game = 'all' or game = p_game;
  return n;
end $$;
grant execute on function public.admin_reset_plays(text, text) to anon;

notify pgrst, 'reload schema';

-- ============================================================
-- 2026-12-21 第二版：每班總人數、自選日期區間
-- ============================================================
alter table public.class_list add column if not exists size int;   -- 這班一共幾個人（老師填；空白就用有代碼的人數）

-- 主任室一次存整份班級清單：[{"name":"G3A","size":28}, ...]
create or replace function public.admin_save_class_list(p_pass text, p_items jsonb)
returns int language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin(p_pass);
  delete from class_list where true;
  insert into class_list(name, sort, size)
    select left(trim(x->>'name'), 20), min(i)::int,
           max(case when (x->>'size') ~ '^\d{1,3}$' then (x->>'size')::int end)
    from jsonb_array_elements(p_items) with ordinality as e(x, i)
    where trim(coalesce(x->>'name', '')) <> ''
    group by left(trim(x->>'name'), 20);
  return (select count(*) from class_list);
end $$;
grant execute on function public.admin_save_class_list(text, jsonb) to anon;

-- 日期區間：p_since（含）～ p_until（不含），都可以是 null
drop function if exists public.teacher_levels(text, timestamptz);
create or replace function public.teacher_levels(p_pass text, p_since timestamptz, p_until timestamptz default null)
returns table(game text, code text, world text, tries int, passed boolean, best int, first_score int, last_at timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  perform assert_teacher(p_pass);
  return query
  select l.game, l.code, l.world, count(*)::int, bool_or(l.passed), max(l.score),
         (array_agg(l.score order by l.played_at))[1], max(l.played_at)
  from play_log l
  where (p_since is null or l.played_at >= p_since) and (p_until is null or l.played_at < p_until)
  group by l.game, l.code, l.world;
end $$;
grant execute on function public.teacher_levels(text, timestamptz, timestamptz) to anon, authenticated;

drop function if exists public.teacher_answers(text, timestamptz);
create or replace function public.teacher_answers(p_pass text, p_since timestamptz, p_until timestamptz default null)
returns table(game text, world text, q text, code text, wrong int, right_n int, last_ok boolean, picks text[])
language plpgsql security definer set search_path = public as $$
begin
  perform assert_teacher(p_pass);
  return query
  select a.game, min(a.world), a.q, a.code,
         (count(*) filter (where not a.ok))::int,
         (count(*) filter (where a.ok))::int,
         (array_agg(a.ok order by a.at desc))[1],
         (array_agg(distinct a.pick) filter (where not a.ok and a.pick <> ''))[1:5]
  from answer_log a
  where (p_since is null or a.at >= p_since) and (p_until is null or a.at < p_until)
  group by a.game, a.q, a.code;
end $$;
grant execute on function public.teacher_answers(text, timestamptz, timestamptz) to anon, authenticated;

-- 區間內每個孩子上線幾天（台灣日期，p_from、p_to 都含）
create or replace function public.teacher_online(p_pass text, p_from date, p_to date)
returns table(code text, days int)
language plpgsql security definer set search_path = public as $$
begin
  perform assert_teacher(p_pass);
  return query
  select u.code, count(distinct u.day)::int from (
    select d.code, d.day from code_days d
    union
    select l.code, (l.played_at at time zone 'Asia/Taipei')::date from play_log l   -- 有玩遊戲那天一定有上線
  ) u
  where (p_from is null or u.day >= p_from) and (p_to is null or u.day <= p_to)
  group by u.code;
end $$;
grant execute on function public.teacher_online(text, date, date) to anon, authenticated;

notify pgrst, 'reload schema';
