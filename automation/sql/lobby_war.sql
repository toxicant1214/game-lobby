-- ============================================================
-- 遊戲書房：班級領地戰 + 個人寵物（大廳首頁用）。可以重複跑。
-- 需要先跑過 play_log.sql、teacher_dashboard.sql。
-- 規則（2026-12-29 試做版，要改規則多半改大廳 index.html 的 WAR 設定就好）：
--   同年級的班級互比，每個遊戲是一塊地。
--   孩子在這週過了一關 = 幫自己班插 1 面旗（同一人同一關一週只算一次）。
--   旗數 ÷ 班級人數（主任室填的人數），平均高的班佔到那塊地。
--   每週一 00:00（台灣時間）重新開始。
-- 寵物：玩自己年級的遊戲，每過一關 1 顆糖果，重複玩也算，一直累積不歸零。
-- ============================================================

-- 這一週從哪天開始（週一 00:00 台灣時間）
create or replace function public.war_week_start(p_at timestamptz default now())
returns timestamptz language sql stable as $$
  select date_trunc('week', p_at at time zone 'Asia/Taipei') at time zone 'Asia/Taipei'
$$;

-- 全校各班一起比。p_games = {"3":["rhetoric",...],"4":[...]}：每個年級算哪些遊戲（由大廳送來）。
-- 孩子玩「自己班級年級」的遊戲，每過一關 1 面旗，重複玩同一關也算。
-- p_week = 0 這週、1 上週。只回傳遮過的名字和班級，不含代碼。
drop function if exists public.lobby_war(int, int);
create or replace function public.lobby_war(p_games jsonb, p_week int default 0)
returns jsonb language sql stable security definer set search_path = public as $$
  with ws as (select war_week_start(now()) - make_interval(days => 7 * greatest(0, least(coalesce(p_week, 0), 10))) as s),
  cls as (
    select c.name, c.sort,
           coalesce(nullif(c.size, 0), (select count(*) from student_codes s where s.klass = c.name and s.active))::int as size
    from class_list c where c.name ~ '^G[1-6]'
  ),
  pass as (
    select l.code, s.label, s.klass, l.game, l.played_at
    from play_log l join student_codes s on s.code = l.code, ws
    where l.passed and l.played_at >= ws.s and l.played_at < ws.s + interval '7 days'
      and s.klass in (select name from cls)
      and coalesce(p_games -> substr(s.klass, 2, 1), '[]'::jsonb) ? l.game
  ),
  flags as (select klass, count(*)::int as n from pass group by klass),
  feed as (
    select mask_name(label) as name, klass, game, count(*)::int as n, max(played_at) as at
    from pass where label <> '' group by code, label, klass, game
    order by max(played_at) desc limit 10
  )
  select jsonb_build_object(
    'week_start', (select s from ws),
    'week_end',   (select s + interval '7 days' from ws),
    'classes', coalesce((select jsonb_agg(jsonb_build_object('name', c.name, 'size', c.size, 'flags', coalesce(f.n, 0)) order by c.sort)
                         from cls c left join flags f on f.klass = c.name), '[]'),
    'feed',    coalesce((select jsonb_agg(jsonb_build_object('name', name, 'klass', klass, 'game', game, 'n', n, 'at', at) order by at desc) from feed), '[]')
  )
$$;
grant execute on function public.lobby_war(jsonb, int) to anon, authenticated;

-- 我的寵物：糖果 = 玩「自己班級年級」的遊戲，每過一關 1 顆，重複玩也算（2026-12-30 pi：不能限定單元、年級不同）
-- 2026-12-30 pi：寵物系統全新開始，不回溯 → 只算 war_config.pet_since 之後的過關（上線時設成上線當下）。
alter table public.war_config add column if not exists pet_since timestamptz not null default now();
-- 沒有班級的代碼（老師）：所有遊戲都算。games 留給佔領戰以外的用途。
-- p_fresh=true（新版寵物）才套用起算時間；舊版網頁呼叫 lobby_me(p_code) 不受影響。
drop function if exists public.lobby_me(text);
create or replace function public.lobby_me(p_code text, p_fresh boolean default false)
returns jsonb language sql stable security definer set search_path = public as $$
  with me as (select code, klass, case when klass ~ '^G[1-6]' then substr(klass, 2, 1)::int end as gr
              from student_codes where code = upper(trim(coalesce(p_code, ''))) and active),
  g as (
    select l.game, count(distinct l.world)::int as n, count(*)::int as plays, max(gl.grade) as grade, max(gl.also_grades) as also
    from play_log l join me on me.code = l.code left join game_levels gl on gl.game = l.game
    where l.passed and (not p_fresh or l.played_at >= (select pet_since from war_config where id = 1)) group by l.game
  ),
  -- 遊戲卡片用：全部紀錄（不受寵物起算時間影響）
  a as (
    select l.game, count(distinct l.world) filter (where l.passed)::int as n, max(l.played_at) as last, max(gl.levels) as lv
    from play_log l join me on me.code = l.code left join game_levels gl on gl.game = l.game group by l.game
  )
  select case when not exists (select 1 from me) then null else jsonb_build_object(
    'klass', (select klass from me),
    'candy', coalesce((select sum(plays) from g, me where me.gr is null or g.grade = me.gr or me.gr = any(g.also)), 0),
    'games', coalesce((select jsonb_object_agg(game, jsonb_build_object('n', n, 'plays', plays)) from g, me where me.gr is null or g.grade = me.gr or me.gr = any(g.also)), '{}'),
    'cards', coalesce((select jsonb_object_agg(game, jsonb_build_object('n', n, 'lv', lv)) from a), '{}'),
    'last', (select game from a order by last desc limit 1)
  ) end
$$;
grant execute on function public.lobby_me(text, boolean) to anon, authenticated;
