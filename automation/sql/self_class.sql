-- 還沒編班的孩子第一次登入自己選班（pi 2026-12-31：很多代碼發出去不知道是誰的）
-- claim_code 多回傳 klass / teacher，沒班級時附上 classes（主任室的班級清單）
create or replace function public.claim_code(p_code text, p_sid text)
returns json language plpgsql security definer set search_path = public as $$
declare r student_codes;
begin
  update student_codes
     set last_seen = now(), session_id = left(coalesce(p_sid,''), 40), session_at = now()
   where code = upper(trim(p_code)) and active
  returning * into r;
  if not found then return json_build_object('ok', false); end if;
  return json_build_object('ok', true, 'name', r.label, 'klass', coalesce(r.klass, ''), 'teacher', coalesce(r.is_teacher, false),
    'classes', case when coalesce(r.klass, '') = '' and not coalesce(r.is_teacher, false)
                    then (select coalesce(json_agg(name order by sort, name), '[]'::json) from class_list) end);
end $$;

-- 孩子自己選班：只能選一次（已經有班級、老師代碼、別台裝置都不行），之後只有主任室能改
create or replace function public.set_code_class(p_code text, p_sid text, p_klass text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from class_list where name = p_klass) then return false; end if;
  update student_codes set klass = p_klass
   where code = upper(trim(p_code)) and active and coalesce(klass, '') = '' and not coalesce(is_teacher, false)
     and session_id = left(coalesce(p_sid, ''), 40);
  return found;
end $$;
grant execute on function public.set_code_class(text, text, text) to anon, authenticated;
