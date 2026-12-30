-- 老師代碼（2026-12-30 pi）：老師也可以編進班級，玩遊戲拿的佔領旗算給那一班，
-- 但「老師查看」裡不算進班級人數和孩子統計（teacher_kids 把老師當成沒分班，老師頁面本來就不顯示沒分班的代碼）。
alter table public.student_codes add column if not exists is_teacher boolean not null default false;

drop function if exists public.admin_list_codes(text);
create function public.admin_list_codes(p_pass text)
returns table(code text, label text, active boolean, created_at timestamptz, last_seen timestamptz, klass text, is_teacher boolean)
language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin(p_pass);
  return query select s.code, s.label, s.active, s.created_at, s.last_seen, s.klass, s.is_teacher
                 from student_codes s order by s.created_at, s.code;
end $$;
grant execute on function public.admin_list_codes(text) to anon, authenticated;

create or replace function public.admin_set_teacher(p_pass text, p_code text, p_on boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin(p_pass);
  update student_codes set is_teacher = coalesce(p_on, false) where code = upper(trim(p_code));
end $$;
grant execute on function public.admin_set_teacher(text, text, boolean) to anon, authenticated;

create or replace function public.teacher_kids(p_pass text)
returns table(code text, name text, klass text, last_seen timestamptz, days7 int, days30 int, days_all int)
language plpgsql security definer set search_path = public as $$
declare today date := (now() at time zone 'Asia/Taipei')::date;
begin
  perform assert_teacher(p_pass);
  return query
  select s.code, coalesce(nullif(s.label, ''), '（還沒填名字）'), case when s.is_teacher then '' else s.klass end, s.last_seen,
         (count(d.day) filter (where d.day > today - 7))::int,
         (count(d.day) filter (where d.day > today - 30))::int,
         count(d.day)::int
  from student_codes s
  left join code_days d on d.code = s.code
  where s.active and (s.label <> '' or s.last_seen is not null)
  group by s.code, s.label, s.klass, s.is_teacher, s.last_seen;
end $$;
