-- ============================================================
-- 遊戲書房：全校班級佔領戰（2026-12-30 試做）。可以重複跑。需要先跑過 play_log.sql、teacher_dashboard.sql。
-- 規則：
--   兵力：玩「自己年級」的遊戲，從上次全破之後每一關都再過一次 = 全破一次 = 1 兵力。
--         關卡超過 10 關的長遊戲（台灣時光、防護罩…），每過 10 個不同的關就算一次。
--         只算這一週的紀錄。「加倍時間」裡的全破，一次給 final_mult 兵力。
--   加倍時間：每週隨機出現 boost_count 次、每次 boost_minutes 分鐘，全校同時；
--         只排在孩子常上線的時段（平日 weekday_from～weekday_to 點、週末 weekend_from～weekend_to 點），
--         事先不公布，開始了首頁才顯示倒數。時間由 war_boosts() 依週次算出，每週不一樣。
--   出兵：孩子自己點地圖。只能點「自己班的地或基地旁邊」的格子。
--         空地花 empty_cost 兵力，搶別班的地花 steal_cost 兵力。基地不能被搶。
--   每週一 00:00（台灣時間）地圖清空重來。兵力由這裡依真實紀錄計算和扣除，網頁改不了。
-- 規則數字都在 war_config（id = 1），改那裡就好。
-- ============================================================

create table if not exists public.war_config (
  id int primary key default 1 check (id = 1),
  final_hours int not null default 6,     -- （沒用到了，保留欄位）
  final_mult  int not null default 2,     -- 加倍時間全破一次給幾兵力
  empty_cost  int not null default 1,     -- 佔空地花幾兵力
  steal_cost  int not null default 2,     -- 搶別班的地花幾兵力
  max_level   int not null default 10,    -- 長遊戲每幾關算一次全破
  bases int[] not null default '{5,8,22,25,35,43,51,59,70}'   -- 各班基地格子（照主任室班級順序）
);
insert into public.war_config(id) values (1) on conflict (id) do nothing;
alter table public.war_config add column if not exists boost_count   int not null default 4;   -- 每週幾次加倍時間
alter table public.war_config add column if not exists boost_minutes int not null default 30;  -- 每次幾分鐘
alter table public.war_config add column if not exists weekday_from  int not null default 19;  -- 平日幾點到幾點之間（依 12 月真實遊玩紀錄：晚上 7～10 點最多人）
alter table public.war_config add column if not exists weekday_to    int not null default 22;
alter table public.war_config add column if not exists weekend_from  int not null default 10;  -- 週末幾點到幾點之間
alter table public.war_config add column if not exists weekend_to    int not null default 22;
alter table public.war_config enable row level security;
drop policy if exists "anyone can read war_config" on public.war_config;
create policy "anyone can read war_config" on public.war_config for select using (true);
grant select on public.war_config to anon, authenticated;

-- 地圖格子和相鄰的格子（和大廳 bz-play.js 的 CELLS 同一份）
create table if not exists public.war_grid (cell int primary key, nb int[] not null);
alter table public.war_grid enable row level security;
insert into public.war_grid(cell, nb) values
  (0, '{1,4,5}'),
  (1, '{0,2,5,6}'),
  (2, '{1,6,7}'),
  (3, '{4,8,9}'),
  (4, '{3,5,0,9,10}'),
  (5, '{4,6,0,1,10,11}'),
  (6, '{5,7,1,2,11,12}'),
  (7, '{6,2,12}'),
  (8, '{9,3,13,14}'),
  (9, '{8,10,3,4,14,15}'),
  (10, '{9,11,4,5,15,16}'),
  (11, '{10,12,5,6,16,17}'),
  (12, '{11,6,7,17,18}'),
  (13, '{14,8,19}'),
  (14, '{13,15,8,9,19,20}'),
  (15, '{14,16,9,10,20,21}'),
  (16, '{15,17,10,11,21,22}'),
  (17, '{16,18,11,12,22,23}'),
  (18, '{17,12,23}'),
  (19, '{20,13,14,25,26}'),
  (20, '{19,21,14,15,26,27}'),
  (21, '{20,22,15,16,27,28}'),
  (22, '{21,23,16,17,28,29}'),
  (23, '{22,17,18,29}'),
  (24, '{25,30,31}'),
  (25, '{24,26,19,31,32}'),
  (26, '{25,27,19,20,32,33}'),
  (27, '{26,28,20,21,33,34}'),
  (28, '{27,29,21,22,34,35}'),
  (29, '{28,22,23,35}'),
  (30, '{31,24,36,37}'),
  (31, '{30,32,24,25,37,38}'),
  (32, '{31,33,25,26,38,39}'),
  (33, '{32,34,26,27,39,40}'),
  (34, '{33,35,27,28,40,41}'),
  (35, '{34,28,29,41}'),
  (36, '{37,30,42}'),
  (37, '{36,38,30,31,42,43}'),
  (38, '{37,39,31,32,43,44}'),
  (39, '{38,40,32,33,44,45}'),
  (40, '{39,41,33,34,45,46}'),
  (41, '{40,34,35,46}'),
  (42, '{43,36,37,47,48}'),
  (43, '{42,44,37,38,48,49}'),
  (44, '{43,45,38,39,49,50}'),
  (45, '{44,46,39,40,50,51}'),
  (46, '{45,40,41,51,52}'),
  (47, '{48,42,53}'),
  (48, '{47,49,42,43,53,54}'),
  (49, '{48,50,43,44,54,55}'),
  (50, '{49,51,44,45,55,56}'),
  (51, '{50,52,45,46,56,57}'),
  (52, '{51,46,57}'),
  (53, '{54,47,48,58,59}'),
  (54, '{53,55,48,49,59,60}'),
  (55, '{54,56,49,50,60,61}'),
  (56, '{55,57,50,51,61,62}'),
  (57, '{56,51,52,62}'),
  (58, '{59,53,63}'),
  (59, '{58,60,53,54,63,64}'),
  (60, '{59,61,54,55,64,65}'),
  (61, '{60,62,55,56,65,66}'),
  (62, '{61,56,57,66}'),
  (63, '{64,58,59,67,68}'),
  (64, '{63,65,59,60,68,69}'),
  (65, '{64,66,60,61,69,70}'),
  (66, '{65,61,62,70}'),
  (67, '{68,63,71}'),
  (68, '{67,69,63,64,71,72}'),
  (69, '{68,70,64,65,72}'),
  (70, '{69,65,66}'),
  (71, '{72,67,68,73}'),
  (72, '{71,68,69,73}'),
  (73, '{71,72,74}'),
  (74, '{73}')
on conflict (cell) do update set nb = excluded.nb;

create table if not exists public.war_cells (
  week_start timestamptz not null,
  cell  int  not null,
  klass text not null,
  at    timestamptz not null default now(),
  primary key (week_start, cell)
);
alter table public.war_cells enable row level security;

create table if not exists public.war_moves (
  id bigserial primary key,
  week_start timestamptz not null,
  code  text not null,
  klass text not null,
  cell  int  not null,
  from_klass text not null default '',
  cost  int  not null,
  at    timestamptz not null default now()
);
create index if not exists war_moves_week on public.war_moves(week_start, code);
alter table public.war_moves enable row level security;

-- 每個遊戲是幾年級的（新遊戲要加）
alter table public.game_levels add column if not exists grade int;
update public.game_levels g set grade = v.grade from (values ('rhetoric',3),('idiomn3b',3),('family',3),('shield',3),('plants',3),('dissolve',3),('force',3),('air',3),('animal',3),('idiomn4',4),('idiom4',4),('wordplanet',4),('idiomh4',4),('divking',4),('traffic',4),('laojia',4),('festival',4),('moon',4),('aquatic',4),('soundlight',4),('twtime',5),('island',5),('idiomnm5',5),('wordnm5',5),('yb',5),('burnrust',5),('forcecity',5),('slime',5),('sky',5),('idiomn6b',6),('idiomk6b',6),('idiomh6b',6),('civic',6),('econ',6),('bionic',6),('geo1',6),('geo2',6)) as v(game, grade) where g.game = v.game;
-- 開給別的年級也能玩、也能拿旗（pi 2026-12-31：溶解實驗室也開給四年級）。index.html 的 GAMES 也要加 also:[年級]
alter table public.game_levels add column if not exists also_grades int[] not null default '{}';
update public.game_levels set also_grades = '{4}' where game = 'dissolve';
-- 個別遊戲自訂「每幾關一面旗」（沒設就用 war_config.max_level）。pi 2026-12-31：台灣時光探險隊每 8 關一面
alter table public.game_levels add column if not exists flag_every int;
update public.game_levels set flag_every = 8 where game in ('twtime', 'island');

-- war_week_start（＝這一期的開始）、war_period_end、war_boosts、冠軍、主任室設定週期：在 lobby_period.sql（這支之後要再跑一次 lobby_period.sql）

-- 這週賺到的兵力，和每個遊戲離下一次出兵還差幾關
create or replace function public.war_power_detail(p_code text, p_ws timestamptz)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r record; cur text := ''; curneed int := 0; seen text[] := '{}'; pw int := 0; gr int; cfg war_config; bs tstzrange[]; prog jsonb := '{}';
begin
  select * into cfg from war_config where id = 1;
  select coalesce(array_agg(tstzrange(s, e)), '{}') into bs from war_boosts(p_ws);
  select substr(klass, 2, 1)::int into gr from student_codes where code = p_code and klass ~ '^G[1-6]';
  if gr is null then return jsonb_build_object('power', 0, 'games', '{}'::jsonb); end if;
  for r in
    select l.game, l.world, l.played_at, coalesce(gl.flag_every, least(gl.levels, cfg.max_level)) as need
    from play_log l join game_levels gl on gl.game = l.game
    where l.code = p_code and l.passed and (gl.grade = gr or gr = any(gl.also_grades))
      and l.played_at >= p_ws and l.played_at < war_period_end(p_ws)
    order by l.game, l.played_at, l.id
  loop
    if r.game <> cur then
      if cur <> '' and cardinality(seen) > 0 then prog := prog || jsonb_build_object(cur, jsonb_build_array(cardinality(seen), curneed)); end if;
      cur := r.game; seen := '{}';
    end if;
    curneed := r.need;
    if not (r.world = any(seen)) then seen := seen || r.world; end if;
    if cardinality(seen) >= r.need then
      pw := pw + case when exists (select 1 from unnest(bs) b where b @> r.played_at) then cfg.final_mult else 1 end;
      seen := '{}';
    end if;
  end loop;
  if cur <> '' and cardinality(seen) > 0 then prog := prog || jsonb_build_object(cur, jsonb_build_array(cardinality(seen), curneed)); end if;
  return jsonb_build_object('power', pw, 'games', prog);
end $$;

create or replace function public.war_power(p_code text, p_ws timestamptz)
returns int language sql stable security definer set search_path = public as $$
  select (war_power_detail(p_code, p_ws) ->> 'power')::int
$$;

-- 地圖現況。p_code 可以給空字串（只看不玩）。只回傳班級，不含孩子名字。
create or replace function public.war_state(p_code text default '')
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare ws timestamptz := war_week_start(now()); cfg war_config; c text := upper(trim(coalesce(p_code, ''))); k text; earned int; used int; det jsonb;
begin
  perform war_settle();                      -- 上一期結束了就先算出冠軍
  select * into cfg from war_config where id = 1;
  select klass into k from student_codes where code = c and active and klass ~ '^G[1-6]';
  if k is not null then
    det := war_power_detail(c, ws);
    earned := (det ->> 'power')::int;
    select coalesce(sum(cost), 0) into used from war_moves where week_start = ws and code = c;
  end if;
  return jsonb_build_object(
    'now', now(), 'week_start', ws, 'week_end', war_period_end(ws),
    'period_days', round(extract(epoch from (war_period_end(ws) - ws)) / 86400),
    -- 冠軍榮譽榜：公布後留 7 天（只有班級）
    'champ', (select jsonb_build_object('klasses', klasses, 'cells', cells, 'start', period_start, 'end', period_end) from war_champions
              where cardinality(klasses) > 0 and period_end > now() - interval '7 days' and period_end <= now() order by period_end desc limit 1),
    'boost', (select jsonb_build_object('start', s, 'end', e) from war_boosts(ws) where now() >= s and now() < e limit 1),
    'empty_cost', cfg.empty_cost, 'steal_cost', cfg.steal_cost, 'final_mult', cfg.final_mult,
    'classes', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'base', cfg.bases[rn]) order by rn)
        from (select name, row_number() over (order by sort, name) as rn from class_list where name ~ '^G[1-6]') x), '[]'),
    'cells', coalesce((select jsonb_object_agg(cell, klass) from war_cells where week_start = ws), '{}'),
    -- 點一塊地翻過來：插旗的人（名字中間遮起來，pi 12-30）、什麼時候、空地或搶來的、是不是老師
    'cellinfo', coalesce((select jsonb_object_agg(cell, jsonb_build_object('at', at, 'from', from_klass, 't', t, 'who', who))
        from (select distinct on (m.cell) m.cell, m.at, m.from_klass, coalesce(sc.is_teacher, false) as t, mask_name(sc.label) as who
              from war_moves m left join student_codes sc on sc.code = m.code
              where m.week_start = ws order by m.cell, m.id desc) ci), '{}'),
    'moves', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'klass', klass, 'from', from_klass, 'cell', cell, 'at', at) order by id desc)
        from (select * from war_moves where week_start = ws order by id desc limit 40) m), '[]'),
    'me', case when k is null then null else jsonb_build_object('klass', k, 'earned', earned, 'used', used, 'left', greatest(0, earned - used), 'progress', det -> 'games') end
  );
end $$;
grant execute on function public.war_state(text) to anon, authenticated;

-- 出兵：要代碼 + 這台裝置的編號（和登入時的一樣），伺服器檢查兵力、相鄰、誰的地
create or replace function public.war_attack(p_code text, p_sid text, p_cell int)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare ws timestamptz := war_week_start(now()); cfg war_config; c text := upper(trim(coalesce(p_code, ''))); k text;
        base int; owner text; cost int; earned int; used int; ok boolean;
begin
  select * into cfg from war_config where id = 1;
  select klass into k from student_codes where code = c and active and klass ~ '^G[1-6]' and session_id = left(coalesce(p_sid, ''), 40);
  if k is null then return jsonb_build_object('ok', false, 'msg', '要先用自己的代碼登入，而且要有班級才能出兵。'); end if;
  if not exists (select 1 from war_grid where cell = p_cell) then return jsonb_build_object('ok', false, 'msg', '這裡不能出兵。'); end if;
  if p_cell = any(cfg.bases) then return jsonb_build_object('ok', false, 'msg', '基地不能被搶喔！'); end if;
  select cfg.bases[rn] into base from (select name, row_number() over (order by sort, name) as rn from class_list where name ~ '^G[1-6]') x where name = k;
  perform pg_advisory_xact_lock(hashtext('war' || ws::text));     -- 同時出兵一個一個來
  select klass into owner from war_cells where week_start = ws and cell = p_cell;
  if owner = k then return jsonb_build_object('ok', false, 'msg', '這已經是你們班的地了。'); end if;
  -- 老師帳號同時最多佔 2 塊地（2026-12-31 pi），被搶走就能再補
  if exists (select 1 from student_codes where code = c and is_teacher) and
     (select count(*) from (select distinct on (m.cell) m.cell, m.code from war_moves m where m.week_start = ws order by m.cell, m.id desc) l
       join war_cells w on w.week_start = ws and w.cell = l.cell where l.code = c) >= 2 then
    return jsonb_build_object('ok', false, 'msg', '老師最多同時佔 2 塊地，把遊戲體驗留給孩子們吧！');
  end if;
  -- 空地要跟自己班的地或基地相鄰；搶別班的地不用相鄰（2026-12-30 pi），搶到後就能從那裡繼續往外插
  select owner is not null or exists (select 1 from war_grid g where g.cell = p_cell and (base = any(g.nb)
           or exists (select 1 from war_cells w where w.week_start = ws and w.klass = k and w.cell = any(g.nb)))) into ok;
  if not ok then return jsonb_build_object('ok', false, 'msg', '空地要從自己班的地或基地旁邊開始插。'); end if;
  cost := case when owner is null then cfg.empty_cost else cfg.steal_cost end;
  earned := war_power(c, ws);
  select coalesce(sum(w.cost), 0) into used from war_moves w where w.week_start = ws and w.code = c;
  if earned - used < cost then return jsonb_build_object('ok', false, 'msg', '兵力不夠，再去全破一個遊戲吧！', 'left', greatest(0, earned - used)); end if;
  insert into war_cells(week_start, cell, klass, at) values (ws, p_cell, k, now())
    on conflict (week_start, cell) do update set klass = excluded.klass, at = excluded.at;
  insert into war_moves(week_start, code, klass, cell, from_klass, cost) values (ws, c, k, p_cell, coalesce(owner, ''), cost);
  return jsonb_build_object('ok', true, 'from', coalesce(owner, ''), 'cost', cost, 'left', earned - used - cost);
end $$;
grant execute on function public.war_attack(text, text, int) to anon, authenticated;

-- 加倍時間事先不公布、兵力只給 war_state 用：不開放直接呼叫
revoke execute on function public.war_boosts(timestamptz) from public, anon, authenticated;
revoke execute on function public.war_power(text, timestamptz) from public, anon, authenticated;
revoke execute on function public.war_power_detail(text, timestamptz) from public, anon, authenticated;
