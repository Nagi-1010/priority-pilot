-- بيانات العرض لقسم «المهام والعادات» لحساب «محمد عبدالله» فقط (pilot.demo4133@example.com).
-- شغّله مرة واحدة في Supabase > SQL Editor بعد migration ‏20261129000000_todos_habits.sql.
-- لا يحذف شيئًا، ولا يلمس أي حساب آخر، ويتوقف دون تغيير إن كان في القسم بيانات مسبقًا. كله أو لا شيء.
-- التواريخ نسبية لليوم (توقيت الرياض). لإعادة ضبطها لاحقًا: reset_demo_todos_habits.sql.
-- النتيجة: قائمتان، 11 مهمة شخصية (4 في «يومي»، 3 مهمة ⭐، واحدة متأخرة، 2 منجزة) و7 خطوات،
--          و5 عادات بسجل 30 يومًا (أطول سلسلة 12 يومًا، وعادات اليوم مفتوحة لتُشطب أمام اللجنة).
do $$
declare
  uid   uuid;
  today date := (now() at time zone 'Asia/Riyadh')::date;
  l_home uuid; l_growth uuid;
  t_pitch uuid; t_course uuid; t_supplier uuid;
  h_read uuid; h_walk uuid; h_water uuid; h_review uuid; h_phone uuid;
  n_todos int; n_logs int;
begin
  select id into uid from auth.users where email = 'pilot.demo4133@example.com';
  if uid is null then
    raise exception 'حساب pilot.demo4133@example.com غير موجود';
  end if;
  if exists (select 1 from public.todo_lists where user_id = uid)
     or exists (select 1 from public.todos where user_id = uid)
     or exists (select 1 from public.habits where user_id = uid) then
    raise exception 'في القسم بيانات مسبقًا، فلم يُضف شيء';
  end if;

  -- ── القوائم ──
  insert into public.todo_lists (user_id, name, created_at) values (uid, 'البيت', now() - interval '20 days')
    returning id into l_home;
  insert into public.todo_lists (user_id, name, created_at) values (uid, 'تطوير ذاتي', now() - interval '19 days')
    returning id into l_growth;

  -- ── المهام الشخصية ──
  insert into public.todos (user_id, list_id, title, note, important, my_day, due_date, created_at)
    values (uid, null, 'تجهيز عرض لجنة «شراع»', 'التركيز على مشهد «لماذا هذه المهمة أولًا» ثم التعارضات.',
            true, today, today, now() - interval '3 days')
    returning id into t_pitch;
  insert into public.todos (user_id, list_id, title, note, important, my_day, due_date, created_at)
    values (uid, null, 'الاتصال بمورّد الأثاث', 'تأكيد موعد التوريد قبل افتتاح المكتب، وطلب عرض سعر للكراسي الإضافية.',
            false, today, today + 1, now() - interval '2 days')
    returning id into t_supplier;
  insert into public.todos (user_id, list_id, title, important, my_day, due_date, created_at) values
    (uid, null,     'مراجعة بريد الصباح',              false, today, null,      now() - interval '1 day'),
    (uid, null,     'قراءة تقرير السوق الربعي',         false, today, null,      now() - interval '4 days'),
    (uid, null,     'تجديد رخصة القيادة',               true,  null,  today + 5, now() - interval '6 days'),
    (uid, l_home,   'دفع فاتورة الإنترنت',              false, null,  today - 1, now() - interval '8 days'),
    (uid, l_home,   'حجز موعد صيانة السيارة',           false, null,  today + 2, now() - interval '5 days'),
    (uid, l_home,   'شراء مستلزمات المكتب المنزلي',      false, null,  null,      now() - interval '7 days');
  insert into public.todos (user_id, list_id, title, important, due_date, created_at)
    values (uid, l_growth, 'إنهاء دورة إدارة المشاريع (الوحدة 4)', true, today + 7, now() - interval '10 days')
    returning id into t_course;
  -- منجزة
  insert into public.todos (user_id, list_id, title, done, done_at, my_day, created_at) values
    (uid, null,     'إرسال محضر اجتماع الأحد', true, now() - interval '3 hours', today, now() - interval '2 days'),
    (uid, l_growth, 'مشاهدة محاضرة التفاوض',   true, now() - interval '1 day',   null,  now() - interval '9 days');

  -- مهمة «مراجعة بريد الصباح» منجزة اليوم (تظهر في «المنجزة» داخل «يومي»).
  update public.todos set done = true, done_at = now() - interval '2 hours'
    where user_id = uid and title = 'مراجعة بريد الصباح';

  -- ── الخطوات ──
  insert into public.todo_steps (user_id, todo_id, title, done, created_at) values
    (uid, t_pitch,    'تحديث شرائح المشكلة والحل',      true,  now() - interval '3 days'),
    (uid, t_pitch,    'تجربة العرض الحي على رابط المعاينة', false, now() - interval '3 days' + interval '1 minute'),
    (uid, t_pitch,    'تجهيز إجابات الأسئلة المتوقعة',   false, now() - interval '3 days' + interval '2 minutes'),
    (uid, t_course,   'مشاهدة الدروس 1–3',              true,  now() - interval '10 days'),
    (uid, t_course,   'حل الاختبار القصير',              false, now() - interval '10 days' + interval '1 minute'),
    (uid, t_supplier, 'تجهيز قائمة القطع الناقصة',       true,  now() - interval '2 days'),
    (uid, t_supplier, 'طلب عرض السعر',                  false, now() - interval '2 days' + interval '1 minute');

  -- ── العادات (بدأت قبل 35 يومًا) ──
  insert into public.habits (user_id, name, icon, color, days, minutes, created_at)
    values (uid, 'قراءة 20 صفحة', '📖', 'brand', '{0,1,2,3,4,5,6}', 20, now() - interval '35 days')
    returning id into h_read;
  insert into public.habits (user_id, name, icon, color, days, minutes, created_at)
    values (uid, 'مشي 30 دقيقة', '🏃', 'success', '{0,1,2,3,4,6}', 30, now() - interval '35 days' + interval '1 minute')
    returning id into h_walk;
  insert into public.habits (user_id, name, icon, color, days, minutes, created_at)
    values (uid, 'شرب 8 أكواب ماء', '💧', 'info', '{0,1,2,3,4,5,6}', null, now() - interval '35 days' + interval '2 minutes')
    returning id into h_water;
  insert into public.habits (user_id, name, icon, color, days, minutes, created_at)
    values (uid, 'مراجعة أهداف الأسبوع', '🎯', 'violet', '{0}', 15, now() - interval '35 days' + interval '3 minutes')
    returning id into h_review;
  insert into public.habits (user_id, name, icon, color, days, minutes, created_at)
    values (uid, 'بلا جوال بعد 11 مساءً', '📵', 'warning', '{0,1,2,3,4,5,6}', null, now() - interval '35 days' + interval '4 minutes')
    returning id into h_phone;

  -- ── سجل آخر 30 يومًا (اليوم مفتوح إلا الماء) ──
  -- القراءة: آخر 12 يومًا متتالية، وقبلها يوم فائت كل 4 أيام.
  insert into public.habit_logs (habit_id, user_id, day)
    select h_read, uid, today - n from generate_series(1, 30) n where n <= 12 or n % 4 <> 0;
  -- المشي (لا جمعة): فائت قبل 3 و10 و17 يومًا.
  insert into public.habit_logs (habit_id, user_id, day)
    select h_walk, uid, today - n from generate_series(1, 30) n
    where extract(dow from today - n) <> 5 and n not in (3, 10, 17);
  -- الماء: يوم فائت كل 5 أيام، ومنجز اليوم.
  insert into public.habit_logs (habit_id, user_id, day)
    select h_water, uid, today - n from generate_series(0, 30) n where n % 5 <> 2;
  -- مراجعة الأسبوع: كل أحد.
  insert into public.habit_logs (habit_id, user_id, day)
    select h_review, uid, today - n from generate_series(1, 30) n where extract(dow from today - n) = 0;
  -- الجوال: يوم فائت كل 3 أيام.
  insert into public.habit_logs (habit_id, user_id, day)
    select h_phone, uid, today - n from generate_series(1, 30) n where n % 3 <> 0;

  select count(*) into n_todos from public.todos where user_id = uid;
  select count(*) into n_logs from public.habit_logs where user_id = uid;
  raise notice 'تم: % مهام شخصية، 5 عادات، % تسجيلًا', n_todos, n_logs;
end $$;
