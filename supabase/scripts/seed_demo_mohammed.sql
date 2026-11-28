-- بيانات العرض لحساب «محمد عبدالله» (pilot.demo4133@example.com) — يُشغَّل مرة واحدة في SQL Editor.
-- لا يلمس أي حساب آخر، ويتوقف دون تغيير إن كان في الحساب بيانات مسبقًا. كله أو لا شيء (DO block).
-- التواريخ نسبية لليوم (توقيت الرياض)، فشغّله قريبًا من يوم العرض.
-- النتيجة: 4 مشاريع، 27 مهمة، 12 تبعية، ومنها:
--   تعارض «موعد قبل المتطلب» (اختبار الأمان قبل ربط الدفع)، يوم مزدحم بـ 12 ساعة،
--   مهمتان متأخرتان (إحداهما تعطّل مهمتين)، مهمة مستحقة اليوم، ومهام خلال يومين.
do $$
declare
  uid   uuid;
  today date := (now() at time zone 'Asia/Riyadh')::date;
  p1 uuid; p2 uuid; p3 uuid; p4 uuid;
  n_tasks int; n_deps int;
begin
  select id into uid from auth.users where email = 'pilot.demo4133@example.com';
  if uid is null then
    raise exception 'حساب pilot.demo4133@example.com غير موجود';
  end if;
  if exists (select 1 from public.projects where owner_id = uid)
     or exists (select 1 from public.tasks where owner_id = uid) then
    raise exception 'الحساب فيه بيانات مسبقًا، فلم يُضف شيء';
  end if;

  insert into public.projects (owner_id, name, goal, delivery_date) values
    (uid, 'إطلاق تطبيق الجوال لخدمة العملاء', 'تمكين العملاء من الحجز والدفع ومتابعة طلباتهم من الجوال', today + 21)
    returning id into p1;
  insert into public.projects (owner_id, name, goal, delivery_date) values
    (uid, 'حملة التسويق لموسم الشتاء', 'رفع المبيعات 20٪ خلال موسم الشتاء عبر القنوات الرقمية', today + 14)
    returning id into p2;
  insert into public.projects (owner_id, name, goal, delivery_date) values
    (uid, 'ترقية نظام الموارد البشرية', 'الانتقال إلى نظام سحابي موحّد للرواتب والإجازات', today + 35)
    returning id into p3;
  insert into public.projects (owner_id, name, goal, delivery_date) values
    (uid, 'تجهيز المكتب الجديد في الرياض', 'انتقال الفريق إلى المكتب الجديد دون توقف العمل', today + 12)
    returning id into p4;

  insert into public.tasks
    (owner_id, project_id, title, description, assignee_name, impact, effort, due_date, status, blocks_others)
  select uid,
         case v.p when 1 then p1 when 2 then p2 when 3 then p3 else p4 end,
         v.title, v.descr, v.who, v.impact, v.effort,
         case when v.dd is null then null else today + v.dd end,
         v.status, v.blocks
  from (values
    -- مشروع 1: تطبيق الجوال
    (1, 'تحديد متطلبات التطبيق مع الإدارة', 'ورش عمل مع الإدارة وخدمة العملاء لتحديد خصائص الإصدار الأول', 'محمد عبدالله', 5, 3, -10::int, 'done', true),
    (1, 'تصميم واجهات التطبيق', 'تصميم شاشات الحجز والدفع والمتابعة واعتمادها', 'ريم الزهراني', 4, 4, -5, 'done', false),
    (1, 'بناء واجهة برمجة الحجز (API)', 'الخدمة الخلفية التي يعتمد عليها الدفع والاختبارات', 'خالد العتيبي', 5, 5, 0, 'in_progress', true),
    (1, 'ربط بوابة الدفع الإلكتروني', 'ربط مدى وApple Pay مع واجهة الحجز', 'خالد العتيبي', 5, 4, 4, 'todo', true),
    (1, 'اختبار أمان التطبيق', 'فحص الثغرات قبل الإطلاق، ويشمل عملية الدفع', 'فهد الدوسري', 4, 3, 2, 'todo', false),
    (1, 'إعداد خطة النشر على المتاجر', 'تجهيز صفحات App Store وGoogle Play وجدول الإطلاق', 'سارة القحطاني', 3, 2, 12, 'todo', false),
    (1, 'كتابة دليل المستخدم', null, 'نورة الشمري', 2, 2, 15, 'todo', false),
    (1, 'مراجعة نصوص التطبيق بالعربية', 'تدقيق لغوي لرسائل التطبيق وأزراره', 'نورة الشمري', 2, 1, null, 'todo', false),
    -- مشروع 2: حملة الشتاء
    (2, 'تحليل نتائج حملة الصيف', 'استخلاص ما نجح وما لم ينجح لبناء الحملة الجديدة', 'سارة القحطاني', 3, 2, -8, 'done', false),
    (2, 'اعتماد ميزانية الحملة من المالية', 'بدون الاعتماد لا يمكن حجز الإعلانات ولا بدء التصميم', 'محمد عبدالله', 5, 1, -1, 'todo', true),
    (2, 'تصميم الإعلانات المرئية', 'إعلانات لسناب شات وإنستغرام وX', 'ريم الزهراني', 4, 3, 3, 'in_progress', false),
    (2, 'حجز المساحات الإعلانية', null, 'سارة القحطاني', 4, 2, 3, 'todo', false),
    (2, 'كتابة محتوى وسائل التواصل', 'محتوى أسبوعين كاملين للحملة', 'نورة الشمري', 3, 4, 3, 'todo', false),
    (2, 'إطلاق الحملة رسميًا', null, 'سارة القحطاني', 5, 2, 14, 'todo', false),
    (2, 'قياس أداء الحملة الأسبوعي', 'تقرير أسبوعي بالوصول والتحويلات', 'عمر الحربي', 2, 1, 21, 'todo', false),
    -- مشروع 3: نظام الموارد البشرية
    (3, 'جرد بيانات الموظفين الحالية', null, 'عمر الحربي', 4, 3, -12, 'done', false),
    (3, 'اختيار مزوّد النظام الجديد', 'مقارنة ثلاثة عروض واعتماد الأنسب', 'محمد عبدالله', 5, 2, -6, 'done', false),
    (3, 'ترحيل بيانات الموظفين إلى النظام الجديد', 'نقل بيانات الرواتب والإجازات والعقود والتحقق منها', 'عمر الحربي', 5, 5, 10, 'todo', true),
    (3, 'تدريب فريق الموارد البشرية', null, 'نورة الشمري', 3, 3, 20, 'todo', false),
    (3, 'تحديث سياسة الإجازات في النظام', 'إدخال سياسة الإجازات المعتمدة للعام الجديد', 'فهد الدوسري', 3, 2, -3, 'todo', false),
    (3, 'مراجعة صلاحيات الوصول للبيانات', 'التأكد أن بيانات الرواتب لا يراها إلا المخوّلون', 'فهد الدوسري', 4, 2, 1, 'todo', false),
    (3, 'توثيق إجراءات النظام الجديد', null, 'عمر الحربي', 2, 2, 28, 'todo', false),
    -- مشروع 4: المكتب الجديد
    (4, 'توقيع عقد تجهيز الشبكة', null, 'محمد عبدالله', 4, 1, -4, 'done', false),
    (4, 'تركيب الشبكة والإنترنت', 'تمديد الشبكة وتجربة السرعة في كل الطوابق', 'خالد العتيبي', 4, 3, 5, 'in_progress', true),
    (4, 'شراء الأثاث المكتبي', null, 'سارة القحطاني', 3, 2, 2, 'todo', false),
    (4, 'نقل الأجهزة والملفات', 'نقل الأجهزة في عطلة نهاية الأسبوع لتفادي توقف العمل', 'فهد الدوسري', 4, 4, 9, 'todo', false),
    (4, 'حفل افتتاح المكتب', null, 'ريم الزهراني', 2, 2, 11, 'todo', false)
  ) as v(p, title, descr, who, impact, effort, dd, status, blocks);

  -- التبعيات: (المهمة، تعتمد على)
  insert into public.task_dependencies (task_id, depends_on_task_id)
  select a.id, b.id
  from (values
    ('بناء واجهة برمجة الحجز (API)', 'تحديد متطلبات التطبيق مع الإدارة'),
    ('ربط بوابة الدفع الإلكتروني', 'بناء واجهة برمجة الحجز (API)'),
    ('اختبار أمان التطبيق', 'ربط بوابة الدفع الإلكتروني'),
    ('إعداد خطة النشر على المتاجر', 'اختبار أمان التطبيق'),
    ('تصميم الإعلانات المرئية', 'اعتماد ميزانية الحملة من المالية'),
    ('حجز المساحات الإعلانية', 'اعتماد ميزانية الحملة من المالية'),
    ('إطلاق الحملة رسميًا', 'تصميم الإعلانات المرئية'),
    ('إطلاق الحملة رسميًا', 'حجز المساحات الإعلانية'),
    ('ترحيل بيانات الموظفين إلى النظام الجديد', 'اختيار مزوّد النظام الجديد'),
    ('تدريب فريق الموارد البشرية', 'ترحيل بيانات الموظفين إلى النظام الجديد'),
    ('تركيب الشبكة والإنترنت', 'توقيع عقد تجهيز الشبكة'),
    ('نقل الأجهزة والملفات', 'تركيب الشبكة والإنترنت')
  ) as d(task_title, depends_on_title)
  join public.tasks a on a.owner_id = uid and a.title = d.task_title
  join public.tasks b on b.owner_id = uid and b.title = d.depends_on_title;

  select count(*) into n_tasks from public.tasks where owner_id = uid;
  select count(*) into n_deps from public.task_dependencies d join public.tasks t on t.id = d.task_id where t.owner_id = uid;
  if n_tasks <> 27 or n_deps <> 12 then
    raise exception 'عدد غير متوقع (مهام %، تبعيات %)، أُلغي كل شيء', n_tasks, n_deps;
  end if;
  raise notice 'تمت الإضافة: 4 مشاريع، % مهمة، % تبعية', n_tasks, n_deps;
end $$;
