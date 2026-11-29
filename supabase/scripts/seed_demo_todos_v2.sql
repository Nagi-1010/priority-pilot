-- بيانات عرض ميزات «قائمة المهام» الجديدة (08.2-4) لحساب «محمد عبدالله» فقط (pilot.demo4133@example.com).
-- شغّله مرة في Supabase > SQL Editor بعد migration ‏20261201000000_todos_v2.sql وبعد seed_demo_todos_habits.sql.
-- لا يحذف شيئًا، ولا يلمس أي حساب آخر (كل سطر مقيّد بـ user_id لمحمد). يمكن تشغيله أكثر من مرة:
-- التحديثات تعيد القيم نفسها، والإضافات تُتخطّى إن وُجدت مهمة بالعنوان نفسه. كله أو لا شيء.
--
-- التواريخ نسبية لـ«يوم العرض» الذي ضُبطت عليه بقية البيانات (أقدم عادة + 35 يومًا)، فتبقى متسقة معها
-- ويزيحها reset_demo_todos_habits.sql مع الباقي. الأوقات بتوقيت الرياض.
--
-- النتيجة:
--   • القوائم: «البيت» أخضر 🏠، «تطوير ذاتي» بنفسجي 📚.
--   • تذكيرات: «تجهيز عرض لجنة «شراع»» اليوم 9:00 ص (فات وقته → يظهر في الجرس)،
--     «الاتصال بمورّد الأثاث» غدًا 10:00 ص، «مراجعة بريد الصباح» (المتكررة) غدًا 8:30 ص،
--     «تقرير الحالة الأسبوعي للفريق» الخميس 9:00 ص.
--   • متكررة: «دفع فاتورة الإنترنت» شهريًا (متأخرة)، «مراجعة بريد الصباح» أيام العمل،
--     «تقرير الحالة الأسبوعي للفريق» أسبوعيًا (الخميس)، «سقي نباتات المكتب» كل 3 أيام.
--   • تاريخ بدء: «تجديد رخصة القيادة» يبدأ غدًا (الاستحقاق بعد 5 أيام).
--   • «مخطط» في كل الأقسام: متأخرة، اليوم، غدًا، هذا الأسبوع، لاحقًا («حجز تذاكر مؤتمر LEAP» بعد 12 يومًا).
--   • «اقتراحات» يومي: متأخرة (فاتورة الإنترنت)، مستحقة اليوم («تأكيد حجز قاعة الاجتماع»)،
--     ومن يومي أمس («ترتيب ملفات العقد»).
do $$
declare
  uid   uuid;
  base  date;   -- «اليوم» الذي ضُبطت عليه بيانات العرض
  l_home uuid; l_growth uuid;
  t_mail_done uuid;
  added int := 0;
  n int;
  at_riyadh constant text := 'Asia/Riyadh';
begin
  select id into uid from auth.users where email = 'pilot.demo4133@example.com';
  if uid is null then
    raise exception 'حساب pilot.demo4133@example.com غير موجود';
  end if;
  select (min(created_at) at time zone at_riyadh)::date + 35 into base from public.habits where user_id = uid;
  if base is null then
    raise exception 'لا عادات في الحساب: شغّل seed_demo_todos_habits.sql أولًا';
  end if;

  select id into l_home   from public.todo_lists where user_id = uid and name = 'البيت';
  select id into l_growth from public.todo_lists where user_id = uid and name = 'تطوير ذاتي';

  -- ── لون القوائم وأيقونتها ──
  update public.todo_lists set color = 'success', icon = '🏠' where user_id = uid and id = l_home;
  update public.todo_lists set color = 'violet',  icon = '📚' where user_id = uid and id = l_growth;

  -- ── تذكيرات وتواريخ بدء وتكرار على مهام موجودة ──
  update public.todos set remind_at = ((base + time '09:00') at time zone at_riyadh)
   where user_id = uid and title = 'تجهيز عرض لجنة «شراع»';
  update public.todos set remind_at = ((base + 1 + time '10:00') at time zone at_riyadh)
   where user_id = uid and title = 'الاتصال بمورّد الأثاث';
  update public.todos set start_date = base + 1
   where user_id = uid and title = 'تجديد رخصة القيادة';
  update public.todos set repeat_unit = 'month', repeat_every = 1, repeat_days = null
   where user_id = uid and title = 'دفع فاتورة الإنترنت';

  -- ── مهام جديدة (تُتخطّى إن وُجدت بالعنوان نفسه) ──
  -- «مراجعة بريد الصباح» المنجزة اليوم تصير متكررة، والتالية (غدًا) هي المهمة التي أنشأها التكرار.
  select id into t_mail_done from public.todos
   where user_id = uid and title = 'مراجعة بريد الصباح' and done order by created_at limit 1;
  if t_mail_done is not null then
    update public.todos set repeat_unit = 'week', repeat_every = 1, repeat_days = '{0,1,2,3,4}' where id = t_mail_done;
    if not exists (select 1 from public.todos where user_id = uid and title = 'مراجعة بريد الصباح' and not done) then
      insert into public.todos (user_id, title, due_date, remind_at, repeat_unit, repeat_every, repeat_days, repeat_source_id, created_at)
      values (uid, 'مراجعة بريد الصباح', base + 1, ((base + 1 + time '08:30') at time zone at_riyadh),
              'week', 1, '{0,1,2,3,4}', t_mail_done, now() - interval '2 hours');
      added := added + 1;
    end if;
  end if;

  if not exists (select 1 from public.todos where user_id = uid and title = 'تقرير الحالة الأسبوعي للفريق') then
    -- الخميس القادم (أو اليوم إن كان خميسًا).
    insert into public.todos (user_id, title, note, important, due_date, remind_at, repeat_unit, repeat_every, repeat_days, created_at)
    values (uid, 'تقرير الحالة الأسبوعي للفريق', 'المنجز، والمتأخر، وأهم ثلاث مهام للأسبوع القادم.', true,
            base + ((4 - extract(dow from base)::int + 7) % 7),
            ((base + ((4 - extract(dow from base)::int + 7) % 7) + time '09:00') at time zone at_riyadh),
            'week', 1, '{4}', now() - interval '12 days');
    added := added + 1;
  end if;

  if not exists (select 1 from public.todos where user_id = uid and title = 'سقي نباتات المكتب') then
    insert into public.todos (user_id, list_id, title, due_date, repeat_unit, repeat_every, created_at)
    values (uid, l_home, 'سقي نباتات المكتب', base + 2, 'day', 3, now() - interval '9 days');
    added := added + 1;
  end if;

  if not exists (select 1 from public.todos where user_id = uid and title = 'تأكيد حجز قاعة الاجتماع') then
    insert into public.todos (user_id, title, due_date, created_at)
    values (uid, 'تأكيد حجز قاعة الاجتماع', base, now() - interval '1 day');
    added := added + 1;
  end if;

  if not exists (select 1 from public.todos where user_id = uid and title = 'ترتيب ملفات العقد') then
    insert into public.todos (user_id, list_id, title, my_day, created_at)
    values (uid, l_growth, 'ترتيب ملفات العقد', base - 1, now() - interval '1 day');
    added := added + 1;
  end if;

  if not exists (select 1 from public.todos where user_id = uid and title = 'حجز تذاكر مؤتمر LEAP') then
    insert into public.todos (user_id, list_id, title, start_date, due_date, created_at)
    values (uid, l_growth, 'حجز تذاكر مؤتمر LEAP', base + 3, base + 12, now() - interval '4 days');
    added := added + 1;
  end if;

  select count(*) into n from public.todos where user_id = uid;
  raise notice 'تم: % مهام جديدة، والمجموع % مهمة شخصية', added, n;
end $$;
