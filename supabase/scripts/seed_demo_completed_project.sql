-- مشروع مكتمل بتقرير جاهز لحساب «محمد عبدالله» فقط (pilot.demo4133@example.com).
-- شغّله مرة واحدة في SQL Editor بعد migration ‏20261130000000_project_reports.sql.
-- لا يحذف شيئًا، ولا يلمس أي حساب آخر، ويتوقف دون تغيير إن كان المشروع موجودًا. كله أو لا شيء.
-- النتيجة: مشروع «تحديث الهوية البصرية للشركة» بـ 5 مهام منجزة (100%)، سُلِّم قبل موعده بيومين،
--          وتقرير Claude محفوظ (بالعربية) يظهر فورًا في «تقرير المشروع» ويمكن تنزيله PDF أو إعادة توليده.
-- لا يدخل في reset_demo_dates.sql (مكتمل، فلا تتغيّر صورته مع الأيام).
do $$
declare
  uid   uuid;
  today date := (now() at time zone 'Asia/Riyadh')::date;
  pid   uuid;
begin
  select id into uid from auth.users where email = 'pilot.demo4133@example.com';
  if uid is null then
    raise exception 'حساب pilot.demo4133@example.com غير موجود';
  end if;
  if exists (select 1 from public.projects where owner_id = uid and name = 'تحديث الهوية البصرية للشركة') then
    raise exception 'المشروع موجود مسبقًا، فلم يُضف شيء';
  end if;

  insert into public.projects (owner_id, name, goal, delivery_date, created_at)
    values (uid, 'تحديث الهوية البصرية للشركة', 'هوية موحّدة في كل قنوات الشركة قبل حملة الشتاء',
            today - 6, now() - interval '40 days')
    returning id into pid;

  insert into public.tasks
    (owner_id, project_id, title, assignee_name, impact, effort, due_date, status, created_at, updated_at)
  values
    (uid, pid, 'اعتماد الشعار الجديد من الإدارة',      'محمد عبدالله', 5, 2, today - 30, 'done', now() - interval '40 days', now() - interval '31 days'),
    (uid, pid, 'إعداد دليل الهوية البصرية',            'نورة السبيعي', 4, 4, today - 20, 'done', now() - interval '40 days', now() - interval '21 days'),
    (uid, pid, 'تحديث قوالب العروض والمراسلات',         'نورة السبيعي', 3, 3, today - 14, 'done', now() - interval '35 days', now() - interval '15 days'),
    (uid, pid, 'تحديث الموقع الإلكتروني بالهوية الجديدة', 'خالد العتيبي', 4, 4, today - 10, 'done', now() - interval '35 days', now() - interval '11 days'),
    (uid, pid, 'إطلاق الهوية على حسابات التواصل',        'سارة القحطاني', 4, 2, today - 8,  'done', now() - interval '30 days', now() - interval '8 days');

  insert into public.project_reports (project_id, user_id, locale, summary, stats, created_at, updated_at)
  values (
    pid, uid, 'ar',
    'اكتمل مشروع «تحديث الهوية البصرية للشركة» بإنجاز مهامه الخمس كلها (100%)، وسُلِّم قبل موعد التسليم بيومين.'
      || E'\n\n' ||
    'شمل العمل اعتماد الشعار الجديد، وإعداد دليل الهوية، وتحديث قوالب العروض والمراسلات والموقع الإلكتروني، ثم إطلاق الهوية على حسابات التواصل. لا مهام متأخرة ولا حرجة ولا تعارضات.'
      || E'\n\n' ||
    'التوصية: متابعة التزام الإدارات بدليل الهوية خلال الشهر الأول، وجمع ملاحظاتها لتحديثه قبل إطلاق حملة الشتاء.',
    jsonb_build_object('total', 5, 'done', 5, 'percent', 100, 'overdue', 0, 'critical', 0,
                       'blocked', 0, 'conflicts', 0, 'daysLeft', -6),
    now() - interval '7 days', now() - interval '7 days'
  );

  raise notice 'تم: مشروع مكتمل بـ 5 مهام وتقرير جاهز';
end $$;
