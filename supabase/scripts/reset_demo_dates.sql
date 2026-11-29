-- إعادة ضبط بيانات العرض لحساب «محمد عبدالله» (pilot.demo4133@example.com) نسبةً إلى يوم التشغيل.
-- شغّله صباح يوم العرض في Supabase > SQL Editor (انسخ الملف كله، ثم Run). يمكن تشغيله أي عدد من المرات.
--
-- ماذا يفعل:
--   • يضبط مواعيد المهام الـ 27 والمشاريع الأربعة لتطابق الصورة التي راجعناها (توقيت الرياض):
--     3 مهام متأخرة، ومهمة مستحقة اليوم، ويوم مزدحم بعد يومين (12 ساعة)، وتعارض «موعد قبل المتطلب».
--   • عند restore_fields = true (الافتراضي) يعيد أيضًا الحالة والأثر والجهد و«تعطّل مهام أخرى»
--     إلى قيم العرض، فيُلغي أي تغيير جرى أثناء التدريب (مثل تحويل مهمة إلى «منجزة»).
--
-- ما لا يفعله:
--   • لا يحذف شيئًا، ولا يلمس أي حساب آخر (كل تحديث مقيّد بـ owner_id لحساب محمد).
--   • لا يغيّر المهام التي أُضيفت أثناء التدريب، ولا التبعيات، ولا شروح Claude المحفوظة.
--   • التنبيهات التي رُوجعت تعود من تلقاء نفسها، لأن مفتاحها يتضمّن الموعد الجديد.
--
-- كله أو لا شيء: أي خطأ يلغي التغييرات كلها.
do $$
declare
  uid   uuid;
  today date := (now() at time zone 'Asia/Riyadh')::date;
  restore_fields boolean := true;  -- اجعلها false لتعديل التواريخ فقط
  n_tasks int; n_projects int; n_extra int; n_deps int;
  missing text;
begin
  select id into uid from auth.users where email = 'pilot.demo4133@example.com';
  if uid is null then
    raise exception 'حساب pilot.demo4133@example.com غير موجود';
  end if;

  -- قيم العرض: (العنوان، بعد كم يوم من اليوم، الحالة، الأثر، الجهد، تعطّل مهام أخرى)
  create temp table demo_tasks (title text primary key, dd int, status text, impact int, effort int, blocks boolean)
    on commit drop;
  insert into demo_tasks values
    -- تطبيق الجوال
    ('تحديد متطلبات التطبيق مع الإدارة',        -11, 'done',        5, 3, true),
    ('تصميم واجهات التطبيق',                    -6, 'done',        4, 4, false),
    ('بناء واجهة برمجة الحجز (API)',             -1, 'in_progress', 5, 5, true),
    ('ربط بوابة الدفع الإلكتروني',                3, 'todo',        5, 4, true),
    ('اختبار أمان التطبيق',                       1, 'todo',        4, 3, false),
    ('إعداد خطة النشر على المتاجر',              11, 'todo',        3, 2, false),
    ('كتابة دليل المستخدم',                      14, 'todo',        2, 2, false),
    ('مراجعة نصوص التطبيق بالعربية',           null, 'todo',        2, 1, false),
    -- حملة الشتاء
    ('تحليل نتائج حملة الصيف',                   -9, 'done',        3, 2, false),
    ('اعتماد ميزانية الحملة من المالية',         -2, 'todo',        5, 1, true),
    ('تصميم الإعلانات المرئية',                   2, 'in_progress', 4, 3, false),
    ('حجز المساحات الإعلانية',                    2, 'todo',        4, 2, false),
    ('كتابة محتوى وسائل التواصل',                 2, 'todo',        3, 4, false),
    ('إطلاق الحملة رسميًا',                      13, 'todo',        5, 2, false),
    ('قياس أداء الحملة الأسبوعي',                20, 'todo',        2, 1, false),
    -- نظام الموارد البشرية
    ('جرد بيانات الموظفين الحالية',             -13, 'done',        4, 3, false),
    ('اختيار مزوّد النظام الجديد',               -7, 'done',        5, 2, false),
    ('ترحيل بيانات الموظفين إلى النظام الجديد',   9, 'todo',        5, 5, true),
    ('تدريب فريق الموارد البشرية',               19, 'todo',        3, 3, false),
    ('تحديث سياسة الإجازات في النظام',           -4, 'todo',        3, 2, false),
    ('مراجعة صلاحيات الوصول للبيانات',            0, 'todo',        4, 2, false),
    ('توثيق إجراءات النظام الجديد',              27, 'todo',        2, 2, false),
    -- المكتب الجديد
    ('توقيع عقد تجهيز الشبكة',                   -5, 'done',        4, 1, false),
    ('تركيب الشبكة والإنترنت',                    4, 'in_progress', 4, 3, true),
    ('شراء الأثاث المكتبي',                       1, 'todo',        3, 2, false),
    ('نقل الأجهزة والملفات',                      8, 'todo',        4, 4, false),
    ('حفل افتتاح المكتب',                        10, 'todo',        2, 2, false);

  select string_agg(d.title, '، ') into missing
  from demo_tasks d
  where not exists (select 1 from public.tasks t where t.owner_id = uid and t.title = d.title);
  if missing is not null then
    raise exception 'مهام العرض هذه غير موجودة (رُبما غُيّر عنوانها)، فلم يتغيّر شيء: %', missing;
  end if;

  -- مشغّل updated_at يجعل كل مهمة مُحدَّثة «اليوم»، فتظهر المهام المنجزة في «أنجزت اليوم».
  -- نوقفه داخل هذه العملية فقط (يعود تلقائيًا عند أي خطأ)، ونضبط updated_at بأنفسنا.
  alter table public.tasks disable trigger tasks_set_updated_at;

  update public.tasks t
  set due_date      = case when d.dd is null then null else today + d.dd end,
      status        = case when restore_fields then d.status else t.status end,
      impact        = case when restore_fields then d.impact else t.impact end,
      effort        = case when restore_fields then d.effort else t.effort end,
      blocks_others = case when restore_fields then d.blocks else t.blocks_others end
  from demo_tasks d
  where t.owner_id = uid and t.title = d.title;
  get diagnostics n_tasks = row_count;

  -- المنجزة: أُنجزت يوم موعدها (ظهرًا بتوقيت الرياض). المفتوحة: آخر تحديث أمس.
  update public.tasks t
  set updated_at = case
        when t.status = 'done' and t.due_date is not null
          then (t.due_date + time '12:00') at time zone 'Asia/Riyadh'
        else ((today - 1) + time '12:00') at time zone 'Asia/Riyadh'
      end
  from demo_tasks d
  where t.owner_id = uid and t.title = d.title;

  alter table public.tasks enable trigger tasks_set_updated_at;

  update public.projects p
  set delivery_date = today + v.dd
  from (values
    ('إطلاق تطبيق الجوال لخدمة العملاء', 20),
    ('حملة التسويق لموسم الشتاء',        13),
    ('ترقية نظام الموارد البشرية',       34),
    ('تجهيز المكتب الجديد في الرياض',    11)
  ) as v(name, dd)
  where p.owner_id = uid and p.name = v.name;
  get diagnostics n_projects = row_count;

  select count(*) into n_extra
  from public.tasks t
  where t.owner_id = uid and not exists (select 1 from demo_tasks d where d.title = t.title)
    -- مهام المشروع المكتمل (seed_demo_completed_project.sql) جزء من العرض، وليست إضافات تدريب.
    and not exists (select 1 from public.projects p
                    where p.id = t.project_id and p.name = 'تحديث الهوية البصرية للشركة');
  select count(*) into n_deps
  from public.task_dependencies dep join public.tasks t on t.id = dep.task_id
  where t.owner_id = uid;

  raise notice 'تم: % مهمة و% مشاريع نسبةً إلى %', n_tasks, n_projects, today;
  if n_projects <> 4 then
    raise notice 'تنبيه: وُجد % مشاريع فقط من 4 (ربما تغيّر اسم مشروع)', n_projects;
  end if;
  if n_extra > 0 then
    raise notice 'تنبيه: في الحساب % مهمة أُضيفت أثناء التدريب ولم تُلمس، احذفها يدويًا من الموقع إن لم تُرِدها', n_extra;
  end if;
  if n_deps <> 12 then
    raise notice 'تنبيه: عدد التبعيات % بدل 12، فقد تختلف التعارضات عن السيناريو', n_deps;
  end if;
end $$;
