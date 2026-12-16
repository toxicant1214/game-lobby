-- ============================================================
-- 仿生實驗室（六上自然 康軒 第三單元 動物大解密）排行榜（整份貼進 Supabase SQL Editor，按 Run 一次）
-- ============================================================
create table if not exists public.bionic_scores (
  player_id  text not null,
  world      text not null,            -- w1~w5 五個關卡、total 總分（每關滿分 2000，總分滿分 10000）
  name       text not null,
  score      int  not null default 0,
  secs       int  not null default 0,
  stars      int  not null default 0,
  updated_at timestamptz not null default now(),
  primary key (player_id, world)
);
alter table public.bionic_scores enable row level security;
drop policy if exists "anyone can read bionic" on public.bionic_scores;
create policy "anyone can read bionic" on public.bionic_scores for select using (true);

create or replace function public.submit_bionic(p_world text, p_id text, p_name text, p_score int, p_secs int, p_stars int)
returns int language plpgsql security definer set search_path = public as $$
declare r int;
begin
  if p_world !~ '^(w[1-5]|total)$' then return null; end if;
  if p_score < 0 or p_score > 10000 or p_secs < 0 or p_secs > 36000 then return null; end if;
  if length(trim(p_name)) = 0 or length(p_name) > 12 then return null; end if;
  insert into bionic_scores(player_id, world, name, score, secs, stars, updated_at)
  values (p_id, p_world, trim(p_name), p_score, p_secs, p_stars, now())
  on conflict (player_id, world) do update
    set score = excluded.score, secs = excluded.secs, name = excluded.name, updated_at = now()
    where excluded.score > bionic_scores.score
       or (excluded.score = bionic_scores.score and excluded.secs < bionic_scores.secs);
  update bionic_scores set stars = greatest(stars, p_stars), name = trim(p_name)
    where player_id = p_id and world = p_world;
  select count(*) + 1 into r from bionic_scores m, bionic_scores me
    where me.player_id = p_id and me.world = p_world and m.world = p_world
      and (m.score > me.score or (m.score = me.score and m.secs < me.secs));
  return r;
end $$;
grant execute on function public.submit_bionic(text, text, text, int, int, int) to anon, authenticated;
grant select on public.bionic_scores to anon, authenticated;

-- ============================================================
-- 地質探險隊（上）（六上自然 翰林 第三單元 發現大地的奧秘）排行榜（整份貼進 Supabase SQL Editor，按 Run 一次）
-- ============================================================
create table if not exists public.geo1_scores (
  player_id  text not null,
  world      text not null,            -- w1~w5 五個關卡、total 總分（每關滿分 2000，總分滿分 10000）
  name       text not null,
  score      int  not null default 0,
  secs       int  not null default 0,
  stars      int  not null default 0,
  updated_at timestamptz not null default now(),
  primary key (player_id, world)
);
alter table public.geo1_scores enable row level security;
drop policy if exists "anyone can read geo1" on public.geo1_scores;
create policy "anyone can read geo1" on public.geo1_scores for select using (true);

create or replace function public.submit_geo1(p_world text, p_id text, p_name text, p_score int, p_secs int, p_stars int)
returns int language plpgsql security definer set search_path = public as $$
declare r int;
begin
  if p_world !~ '^(w[1-5]|total)$' then return null; end if;
  if p_score < 0 or p_score > 10000 or p_secs < 0 or p_secs > 36000 then return null; end if;
  if length(trim(p_name)) = 0 or length(p_name) > 12 then return null; end if;
  insert into geo1_scores(player_id, world, name, score, secs, stars, updated_at)
  values (p_id, p_world, trim(p_name), p_score, p_secs, p_stars, now())
  on conflict (player_id, world) do update
    set score = excluded.score, secs = excluded.secs, name = excluded.name, updated_at = now()
    where excluded.score > geo1_scores.score
       or (excluded.score = geo1_scores.score and excluded.secs < geo1_scores.secs);
  update geo1_scores set stars = greatest(stars, p_stars), name = trim(p_name)
    where player_id = p_id and world = p_world;
  select count(*) + 1 into r from geo1_scores m, geo1_scores me
    where me.player_id = p_id and me.world = p_world and m.world = p_world
      and (m.score > me.score or (m.score = me.score and m.secs < me.secs));
  return r;
end $$;
grant execute on function public.submit_geo1(text, text, text, int, int, int) to anon, authenticated;
grant select on public.geo1_scores to anon, authenticated;

-- 加進「每兩個月清除」和主任一鍵清除的名單
create or replace function public.reset_leaderboards()
returns int language plpgsql security definer set search_path = public as $$
declare
  t text; n int; total int := 0;
  tbls text[] := array['play_log','scores','force_scores','air_water_scores','yb_scores','family_quest_scores','moon_scores','laojia_scores','traffic_scores','divking_scores','idiom_k4_scores','idiom_n4_scores','idiom_h4_scores','idiom_n3b_scores','festival_scores','animal_scores','shield_scores','dissolve_scores','wordplanet_scores','soundlight_scores','sky_scores','burnrust_scores','rhetoric_scores','econ_scores','civic_scores','idiom_k6b_scores','idiom_n6b_scores','idiom_h6b_scores','bionic_scores','geo1_scores'];  -- 新遊戲的表加在這裡
begin
  foreach t in array tbls loop
    if to_regclass('public.'||t) is not null then
      execute format(
        'insert into score_archive(season, source, data)
         select to_char(now() at time zone ''Asia/Taipei'',''YYYY-MM''), %L, to_jsonb(x) from %I x', t, t);
      execute format('delete from %I where true', t);
      get diagnostics n = row_count; total := total + n;
    end if;
  end loop;
  return total;
end $$;
revoke execute on function public.reset_leaderboards() from public, anon, authenticated;

-- 主任室：單獨清除某個遊戲的排行榜（含所有新遊戲）
create or replace function public.admin_reset_game(p_pass text, p_game text)
returns int language plpgsql security definer set search_path = public as $$
declare t text; w text := 'true'; n int;
begin
  perform assert_admin(p_pass);
  case p_game
    when 'plants'  then t := 'scores'; w := 'game = ''plants-unit1''';
    when 'aquatic' then t := 'scores'; w := 'game = ''aquatic-plants''';
    when 'force'   then t := 'force_scores';
    when 'air'     then t := 'air_water_scores';
    when 'yb'      then t := 'yb_scores';
    when 'family'  then t := 'family_quest_scores';
    when 'moon'    then t := 'moon_scores';
    when 'laojia'  then t := 'laojia_scores';
    when 'traffic' then t := 'traffic_scores';
    when 'divking' then t := 'divking_scores';
    when 'idiom4'  then t := 'idiom_k4_scores';
    when 'idiomn4' then t := 'idiom_n4_scores';
    when 'idiomh4' then t := 'idiom_h4_scores';
    when 'idiomn3b' then t := 'idiom_n3b_scores';
    when 'festival' then t := 'festival_scores';
    when 'animal'   then t := 'animal_scores';
    when 'shield'   then t := 'shield_scores';
    when 'dissolve' then t := 'dissolve_scores';
    when 'wordplanet' then t := 'wordplanet_scores';
    when 'soundlight' then t := 'soundlight_scores';
    when 'sky'        then t := 'sky_scores';
    when 'burnrust'   then t := 'burnrust_scores';
    when 'rhetoric'   then t := 'rhetoric_scores';
    when 'econ'       then t := 'econ_scores';
    when 'civic'      then t := 'civic_scores';
    when 'idiomk6b'   then t := 'idiom_k6b_scores';
    when 'idiomn6b'   then t := 'idiom_n6b_scores';
    when 'idiomh6b'   then t := 'idiom_h6b_scores';
    when 'bionic'     then t := 'bionic_scores';
    when 'geo1'       then t := 'geo1_scores';
    else raise exception 'unknown game';
  end case;
  if to_regclass('public.'||t) is null then return 0; end if;
  execute format(
    'insert into score_archive(season, source, data)
     select to_char(now() at time zone ''Asia/Taipei'',''YYYY-MM''), %L, to_jsonb(x) from %I x where %s', t, t, w);
  execute format('delete from %I where %s', t, w);
  get diagnostics n = row_count;
  return n;
end $$;
grant execute on function public.admin_reset_game(text, text) to anon;

-- 遊玩次數／全破（老師查看頁）：兩個遊戲各 5 關
insert into public.game_levels(game, title, levels) values
  ('bionic', '仿生實驗室（六上自然）', 5),
  ('geo1', '地質探險隊（上）（六上自然）', 5)
on conflict (game) do update set title = excluded.title, levels = excluded.levels;

notify pgrst, 'reload schema';
