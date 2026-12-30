-- 佔地週期（2026-12-30 pi：想自己設定週期、首頁倒數；冠軍班在首頁留 7 天）
-- 週期 = 從 period_anchor 開始，每 period_len 一期，一直重複。預設：每週一 00:00（台灣），和原本一樣。
alter table public.war_config add column if not exists period_anchor timestamptz not null default '2026-12-28 00:00:00+08';
alter table public.war_config add column if not exists period_len interval not null default '7 days';

create or replace function public.war_period_bounds(p_at timestamptz default now(), out s timestamptz, out e timestamptz)
language plpgsql stable security definer set search_path = public as $$
declare a timestamptz; l interval; n int := 0;
begin
  select period_anchor, period_len into a, l from war_config where id = 1;
  s := a;
  if p_at >= a then
    while s + l <= p_at and n < 20000 loop s := s + l; n := n + 1; end loop;
  else
    while s > p_at and n < 20000 loop s := s - l; n := n + 1; end loop;
  end if;
  e := s + l;
end $$;

-- 舊名字保留：所有地方用 war_week_start 拿「這一期的開始」
create or replace function public.war_week_start(p_at timestamptz default now())
returns timestamptz language sql stable security definer set search_path = public as $$ select s from war_period_bounds(p_at) $$;
create or replace function public.war_period_end(p_ws timestamptz)
returns timestamptz language sql stable security definer set search_path = public as $$ select p_ws + period_len from war_config where id = 1 $$;

-- 加倍時間：每 7 天 boost_count 次，依週期長短等比例；週末用週末時段
create or replace function public.war_boosts(p_ws timestamptz)
returns table(s timestamptz, e timestamptz) language sql stable security definer set search_path = public as $$
  with cfg as (select * from war_config where id = 1),
  nd as (select greatest(1, ceil(extract(epoch from (war_period_end(p_ws) - p_ws)) / 86400))::int as n from cfg),
  days as (
    select d, ('x' || substr(md5(p_ws::text || ':day:' || d), 1, 8))::bit(32)::int as r,
           extract(isodow from ((p_ws + make_interval(days => d)) at time zone 'Asia/Taipei')) >= 6 as we
    from nd, generate_series(0, nd.n - 1) d
  ),
  pick as (select d, we from days order by r limit (select greatest(1, round((select boost_count from cfg) * (select n from nd) / 7.0))::int))
  select p_ws + make_interval(days => d) + make_interval(mins => m), p_ws + make_interval(days => d) + make_interval(mins => m + c.boost_minutes)
  from pick, cfg c,
  lateral (select case when we then c.weekend_from else c.weekday_from end * 60 as lo,
                  case when we then c.weekend_to   else c.weekday_to   end * 60 - c.boost_minutes as hi) b,
  lateral (select b.lo + (abs(('x' || substr(md5(p_ws::text || ':min:' || d), 1, 8))::bit(32)::int) % (greatest(b.hi - b.lo, 0) / 5 + 1)) * 5 as m) mm
  order by 1
$$;
revoke execute on function public.war_boosts(timestamptz) from public, anon, authenticated;

-- 冠軍紀錄：每期結束後存一次，之後改週期也不會變
create table if not exists public.war_champions (
  period_start timestamptz primary key,
  period_end   timestamptz not null,
  klasses      text[] not null,      -- 同分並列
  cells        int not null,
  created_at   timestamptz not null default now()
);
alter table public.war_champions enable row level security;

-- 把已經結束、還沒公布的那一期算出冠軍（沒有任何班佔到地就存空陣列＝不公布）
create or replace function public.war_settle()
returns void language plpgsql volatile security definer set search_path = public as $$
declare cur timestamptz := war_week_start(now()); p record; top int; ks text[];
begin
  for p in select distinct week_start as ws from war_cells where week_start < cur
           and week_start not in (select period_start from war_champions) loop
    select max(n) into top from (select klass, count(*) n from war_cells where week_start = p.ws group by klass) x;
    select coalesce(array_agg(klass order by klass), '{}') into ks from (select klass, count(*) n from war_cells where week_start = p.ws group by klass) x where n = top;
    insert into war_champions(period_start, period_end, klasses, cells)
      values (p.ws, greatest(least(war_period_end(p.ws), cur), p.ws), ks, coalesce(top, 0)) on conflict do nothing;
  end loop;
end $$;
revoke execute on function public.war_settle() from public, anon, authenticated;

-- 主任室：設定週期。p_kind = '7' / '14' / 'month' / 'custom'（custom 要給開始和結束日期，之後每期同樣長度）
-- 已經佔的地會保留到新的這一期。p_dry = true 只回傳會變成怎樣，不存。
create or replace function public.admin_war_period(p_pass text, p_kind text, p_start date default null, p_end date default null, p_dry boolean default true)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare old_s timestamptz; old_e timestamptz; a timestamptz; l interval; new_s timestamptz; new_e timestamptz;
        today timestamptz := date_trunc('day', now() at time zone 'Asia/Taipei') at time zone 'Asia/Taipei';
begin
  perform assert_admin(p_pass);
  select s, e into old_s, old_e from war_period_bounds(now());
  if p_kind = 'custom' then
    if p_start is null or p_end is null or p_end < p_start then raise exception '請選開始和結束日期（結束不能比開始早）'; end if;
    if p_end < (now() at time zone 'Asia/Taipei')::date then raise exception '結束日期已經過了'; end if;
    a := p_start::timestamp at time zone 'Asia/Taipei';
    l := make_interval(days => (p_end - p_start) + 1);
  else
    l := case p_kind when '7' then interval '7 days' when '14' then interval '14 days' when 'month' then interval '1 month' else null end;
    if l is null then raise exception '不認得的週期'; end if;
    a := old_s;                                  -- 這一期從原本的開始算
    if a + l <= now() then a := today; end if;   -- 新長度已經過完，就從今天開始
  end if;
  -- 算出新的這一期
  new_s := a; while new_s + l <= now() loop new_s := new_s + l; end loop;
  while new_s > now() loop new_s := new_s - l; end loop;
  new_e := new_s + l;
  if not p_dry then
    update war_config set period_anchor = a, period_len = l where id = 1;
    if new_s <> old_s then                      -- 已經佔的地、出過的旗跟著搬到新的這一期
      delete from war_cells where week_start = new_s;
      update war_cells set week_start = new_s where week_start = old_s;
      update war_moves set week_start = new_s where week_start = old_s;
    end if;
  end if;
  return jsonb_build_object('old_start', old_s, 'old_end', old_e, 'start', new_s, 'end', new_e, 'len_days', extract(epoch from (new_e - new_s)) / 86400, 'kind', p_kind,
    'month', l = interval '1 month', 'saved', not p_dry);
end $$;
grant execute on function public.admin_war_period(text, text, date, date, boolean) to anon, authenticated;
