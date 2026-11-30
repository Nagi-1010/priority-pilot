-- إعادة ضبط تواريخ قسم «المهام والعادات» لحساب «محمد عبدالله» (pilot.demo4133@example.com) نسبةً إلى يوم التشغيل.
-- شغّله صباح يوم العرض بعد reset_demo_dates.sql. يمكن تشغيله أي عدد من المرات.
--
-- ماذا يفعل: يزيح كل تواريخ القسم بعدد الأيام منذ تشغيل seed_demo_todos_habits.sql (أو منذ آخر ضبط):
--   «يومي» والمواعيد وتاريخ البدء والتذكيرات (بالوقت نفسه) وتاريخ الإنجاز والخطوات وسجل العادات وتاريخ إنشائها، فتبقى الصورة كما راجعناها
--   (السلاسل نفسها، والمتأخرة متأخرة، و«يومي» ممتلئ لليوم).
-- ما لا يفعله: لا يحذف شيئًا، ولا يلمس أي حساب آخر (كل تحديث مقيّد بـ user_id لحساب محمد).
-- كله أو لا شيء: أي خطأ يلغي التغييرات كلها.
do $$
declare
  uid   uuid;
  today date := (now() at time zone 'Asia/Riyadh')::date;
  anchor date;   -- «اليوم» عند آخر تشغيل = تاريخ إنشاء أقدم عادة + 35 يومًا
  shift int;
begin
  select id into uid from auth.users where email = 'pilot.demo4133@example.com';
  if uid is null then
    raise exception 'حساب pilot.demo4133@example.com غير موجود';
  end if;

  select (min(created_at) at time zone 'Asia/Riyadh')::date + 35 into anchor from public.habits where user_id = uid;
  if anchor is null then
    raise exception 'لا عادات في الحساب: شغّل seed_demo_todos_habits.sql أولًا';
  end if;
  shift := today - anchor;
  if shift = 0 then
    raise notice 'التواريخ مضبوطة على اليوم أصلًا';
    return;
  end if;

  update public.todos
     set my_day     = my_day + shift,
         due_date   = due_date + shift,
         start_date = start_date + shift,
         remind_at  = remind_at + make_interval(days => shift),
         done_at  = done_at + make_interval(days => shift),
         created_at = created_at + make_interval(days => shift)
   where user_id = uid;
  update public.todo_lists set created_at = created_at + make_interval(days => shift) where user_id = uid;
  update public.todo_steps set created_at = created_at + make_interval(days => shift) where user_id = uid;
  update public.habits     set created_at = created_at + make_interval(days => shift) where user_id = uid;

  -- السجل على خطوتين (بعيدًا ثم إلى مكانه) حتى لا يصطدم يوم بيوم آخر للعادة نفسها أثناء الإزاحة.
  update public.habit_logs set day = day + 100000 where user_id = uid;
  update public.habit_logs set day = day - 100000 + shift where user_id = uid;

  raise notice 'أُزيحت التواريخ % يومًا', shift;
end $$;
