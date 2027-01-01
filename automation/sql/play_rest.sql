-- 連續玩 20 分鐘 → 休息 1 小時（遊戲書房合計，跟著代碼走，換遊戲／重新整理／換裝置都一樣）
-- 遊戲頁面裡的 bz-rest.js 每 30 秒呼叫 play_tick(代碼, true)；大廳呼叫 play_tick(代碼, false) 只查狀態不計時。
-- 規則：
--   * 只算「遊戲畫面開著、看得到」的時間（切到別的 App 不算）。大廳不算時間。
--   * 累積到 play_min 分鐘 → 提醒「這一關玩完就休息」，關卡結束（bzLog）時開始休息；
--     最多再多給 grace_min 分鐘，時間到就直接休息（避免一關玩很久）。
--   * 休息 rest_min 分鐘後重新計時。中途自己停下超過 rest_min 分鐘，也算休息過了，重新計時。
--   * 老師代碼不受限制。
create table if not exists public.rest_config (
  id int primary key default 1 check (id = 1),
  enabled boolean not null default true,
  play_min int not null default 20,
  rest_min int not null default 60,
  grace_min int not null default 3
);
insert into public.rest_config(id) values (1) on conflict do nothing;
-- 試玩用：這組代碼改成玩 2 分鐘、休息 3 分鐘、多給 1 分鐘，方便大人測試
alter table public.rest_config add column if not exists test_code text default 'REST1';   -- 試玩代碼 REST1（student_codes 裡設成老師、不分班）

create table if not exists public.play_clock (
  code text primary key,
  used int not null default 0,          -- 這一輪已經玩了幾秒
  last_tick timestamptz,                -- 最後一次在遊戲裡的時間
  over_at timestamptz,                  -- 時間到的那一刻（進入「玩完這關」）
  rest_until timestamptz                -- 休息到什麼時候
);
alter table public.rest_config enable row level security;
alter table public.play_clock enable row level security;

create or replace function public.play_tick(p_code text, p_count boolean default true)
returns json language plpgsql volatile security definer set search_path = public as $$
declare c rest_config; r play_clock; t boolean; a boolean; now_ timestamptz := now(); d numeric; k text := upper(trim(p_code));
begin
  select * into c from rest_config where id = 1;
  if c is null or not c.enabled then return json_build_object('on', false); end if;
  select active, coalesce(is_teacher, false) into a, t from student_codes where code = k;
  if not found or not a then return json_build_object('on', false); end if;
  if k = c.test_code then c.play_min := 2; c.rest_min := 3; c.grace_min := 1;   -- 試玩代碼：設成老師（登入不用選班），但照樣限制
  elsif t then return json_build_object('on', false, 'teacher', true); end if;

  insert into play_clock(code) values (k) on conflict do nothing;
  select * into r from play_clock where code = k for update;

  if r.rest_until is not null and r.rest_until > now_ then
    return json_build_object('on', true, 'rest', true, 'left', ceil(extract(epoch from r.rest_until - now_)), 'until', r.rest_until, 'rest_min', c.rest_min, 'play_min', c.play_min);
  end if;
  if r.rest_until is not null then                       -- 休息完了
    r.used := 0; r.over_at := null; r.rest_until := null; r.last_tick := null;
  end if;
  if r.last_tick is not null and now_ - r.last_tick >= make_interval(mins => c.rest_min) then   -- 自己停很久了
    r.used := 0; r.over_at := null; r.last_tick := null;
  end if;

  if p_count then
    if r.last_tick is not null then
      d := extract(epoch from now_ - r.last_tick);
      if d > 0 and d <= 75 then r.used := r.used + round(d)::int; end if;   -- 超過 75 秒沒回報 = 畫面沒開著，不算
    end if;
    r.last_tick := now_;
  end if;

  if r.used >= c.play_min * 60 and r.over_at is null then r.over_at := now_; end if;
  if r.over_at is not null and now_ - r.over_at >= make_interval(mins => c.grace_min) then
    r.rest_until := now_ + make_interval(mins => c.rest_min);
  end if;

  update play_clock set used = r.used, last_tick = r.last_tick, over_at = r.over_at, rest_until = r.rest_until where code = k;

  if r.rest_until is not null then
    return json_build_object('on', true, 'rest', true, 'left', c.rest_min * 60, 'until', r.rest_until, 'rest_min', c.rest_min, 'play_min', c.play_min);
  end if;
  return json_build_object('on', true, 'rest', false, 'used', r.used, 'limit', c.play_min * 60,
    'left', greatest(0, c.play_min * 60 - r.used), 'over', r.over_at is not null,
    'grace_left', case when r.over_at is null then null else greatest(0, ceil(c.grace_min * 60 - extract(epoch from now_ - r.over_at))) end,
    'rest_min', c.rest_min, 'play_min', c.play_min);
end $$;

-- 關卡結束時呼叫：如果時間已經到了，就開始休息
create or replace function public.play_rest(p_code text)
returns json language plpgsql volatile security definer set search_path = public as $$
declare c rest_config; k text := upper(trim(p_code)); u timestamptz;
begin
  select * into c from rest_config where id = 1;
  if c is null or not c.enabled then return json_build_object('on', false); end if;
  if k = c.test_code then c.rest_min := 3; end if;
  update play_clock set rest_until = now() + make_interval(mins => c.rest_min)
   where code = k and over_at is not null and rest_until is null
   returning rest_until into u;
  if u is null then return play_tick(k, false); end if;
  return json_build_object('on', true, 'rest', true, 'left', c.rest_min * 60, 'until', u, 'rest_min', c.rest_min, 'play_min', case when k = c.test_code then 2 else c.play_min end);
end $$;

-- 主任室：讀／改設定
create or replace function public.admin_rest_config(p_pass text, p_enabled boolean default null, p_play int default null, p_rest int default null)
returns json language plpgsql volatile security definer set search_path = public as $$
declare c rest_config;
begin
  perform assert_admin(p_pass);
  update rest_config set
    enabled  = coalesce(p_enabled, enabled),
    play_min = coalesce(greatest(5, least(180, p_play)), play_min),
    rest_min = coalesce(greatest(5, least(600, p_rest)), rest_min)
   where id = 1 returning * into c;
  return json_build_object('enabled', c.enabled, 'play_min', c.play_min, 'rest_min', c.rest_min,
    'resting', (select count(*) from play_clock where rest_until > now()));
end $$;

-- 主任室：讓某個代碼（或全部）馬上可以再玩
create or replace function public.admin_rest_clear(p_pass text, p_code text default null)
returns int language plpgsql volatile security definer set search_path = public as $$
declare n int;
begin
  perform assert_admin(p_pass);
  if p_code is null or trim(p_code) = '' then
    delete from play_clock; get diagnostics n = row_count;
  else
    delete from play_clock where code = upper(trim(p_code)); get diagnostics n = row_count;
  end if;
  return n;
end $$;

grant execute on function public.play_tick(text, boolean) to anon, authenticated;
grant execute on function public.play_rest(text) to anon, authenticated;
grant execute on function public.admin_rest_config(text, boolean, int, int) to anon, authenticated;
grant execute on function public.admin_rest_clear(text, text) to anon, authenticated;
