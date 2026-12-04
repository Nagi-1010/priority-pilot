# موجّه الأولويات — Priority Pilot

**الفكرة:** رتّب مهام مشروعك فورًا حسب **الأثر** و**الموعد النهائي**، ودع الذكاء الاصطناعي يشرح لك لماذا تبدأ بهذه المهمة أولًا ويكشف التعارضات قبل أن تقع.
تطبيق ويب عربي أولًا (مع الإنجليزية)، بوضع فاتح وداكن.

**المشكلة:** مدير المشروع يملك عشرات المهام بمواعيد واعتماديات ومسؤولين مختلفين، فيضيع وقته في تقرير «بماذا أبدأ؟»، ولا يكتشف التعارض (مهمة تنتظر أخرى متأخرة، أو شخص محمّل فوق طاقته، أو موعد مستحيل) إلا بعد فوات الأوان.

**الفئة المستهدفة:** مديرو المشاريع وقادة الفرق الصغيرة والمتوسطة، والمستقلون الذين يديرون أكثر من مشروع.

## التجربة

- **الرابط المباشر:** https://priority-pilot-drab.vercel.app
- **حساب التجربة:** `pilot.demo4133@example.com` (كلمة المرور تُرسل مع ملفات التسليم).

## الميزات

- **ترتيب الأولويات:** درجة لكل مهمة، ومصفوفة الأولويات، و«مهام اليوم» (خطة يومية بالساعات)، و«حالة المهام» (متأخرة، اليوم، حرجة، منجزة).
- **الذكاء الاصطناعي (Claude):** «لماذا هذه المهمة أولًا؟»، وتحليل التعارضات مع حل لكل تعارض، وملخص التقرير الأسبوعي، وتقرير المشروع.
- **التنبيهات:** مهام متأخرة، وتعارضات، ودعوات، ورسائل جديدة في الجرس.
- **التقارير:** التقرير الأسبوعي (هذا الأسبوع / الأسبوع الماضي) وتقرير المشروع، وكلاهما يُحفظ PDF.
- **المهام الشخصية والعادات:** قوائم بأسلوب To Do (يومي، مهم، مخطط، تكرار، تذكيرات) وشبكة عادات أسبوعية مع السلسلة ونسبة الالتزام.
- **مشاركة المشاريع:** 3 أدوار (مشاهد، مُعلِّق، محرّر)، ورابط دعوة، ومحادثة مباشرة، وملفات.
- **العربية والإنجليزية، فاتح وداكن**، وتطبيق قابل للتثبيت (PWA).

## الذكاء الاصطناعي داخل التطبيق

**الترتيب نفسه لا يعتمد على الذكاء الاصطناعي:** درجة الأولوية تُحسب بقواعد ثابتة وواضحة في
[`src/lib/priority/score.ts`](src/lib/priority/score.ts) (الأثر 40 + الجهد 15 + قرب الموعد حتى 30 + تعطيل مهام أخرى 15، وتُطرح 25 إن كانت المهمة تنتظر مهمة غير منجزة)، والتعارضات تُكشف بقواعد في
[`src/lib/priority/conflicts.ts`](src/lib/priority/conflicts.ts). دور Claude أن **يشرح ويحلّل** فقط.

| الميزة | الملف | ما يُرسل إلى Claude |
|---|---|---|
| «لماذا هذه المهمة أولًا؟» | [`src/lib/ai/explain.ts`](src/lib/ai/explain.ts) | مهمة واحدة (العنوان، الوصف، المسؤول، الأثر، الجهد، الموعد، الحالة) + أسباب درجتها + عناوين المهام المرتبطة بها |
| تحليل التعارضات | [`src/lib/ai/conflicts.ts`](src/lib/ai/conflicts.ts) | التعارضات التي كشفتها القواعد فقط (نوعها، عناوين مهامها، حقائقها) |
| ملخص التقرير الأسبوعي | [`src/lib/ai/weekly.ts`](src/lib/ai/weekly.ts) | أرقام الأسبوع + 5 عناوين على الأكثر لكل قائمة |
| تقرير المشروع | [`src/lib/ai/project.ts`](src/lib/ai/project.ts) | اسم المشروع وهدفه وموعده وأرقامه + 5 عناوين على الأكثر لكل قائمة (يُحفظ في جدول `project_reports`) |

- **الاتصال:** [`src/lib/ai/client.ts`](src/lib/ai/client.ts) على الخادم فقط، والاستدعاء من Server Actions في
  [`src/app/[lang]/dashboard/ai-actions.ts`](src/app/%5Blang%5D/dashboard/ai-actions.ts). المفتاح `ANTHROPIC_API_KEY` لا يصل إلى المتصفح أبدًا.
- **النموذج:** `claude-sonnet-5-5` افتراضيًا (يمكن تغييره بـ `ANTHROPIC_MODEL`)، بجهد منخفض، ومهلة 20 ثانية، وبلا إعادة محاولة.
- **بضغطة زر فقط:** لا يُستدعى Claude تلقائيًا عند فتح أي صفحة.
- **يجيب بلغة المستخدم** (العربية أو الإنجليزية)، والنصوص التي كتبها المستخدم تُعلَّم بأنها بيانات لا تعليمات.
- **عند الفشل** (لا مفتاح، أو انتهاء المهلة، أو خطأ، أو رد غير صالح) تظهر رسالة هادئة مثل:
  «تعذّر الوصول إلى Claude الآن. إليك التحليل المحسوب تلقائيًا، وجرّب مرة أخرى بعد قليل.» ويبقى الترتيب والتحليل المحسوب بالقواعد كما هو.

## الذكاء الاصطناعي في التطوير

بُني المشروع كاملًا بمساعدة **Claude Code**: التخطيط، وكتابة الكود، والاختبارات، ومراجعة الصفحات في المتصفح. تعليمات المشروع للنموذج في [`CLAUDE.md`](CLAUDE.md)، والخطة في [`docs/v2-plan.md`](docs/v2-plan.md).

## التشغيل محليًا

**المتطلبات:** Node.js 20.9 أو أحدث (جُرّب على Node 26)، وحساب Supabase، ومفتاح Claude API (اختياري: بدونه يعمل كل شيء عدا شرح Claude).

1. نزّل المستودع وثبّت الحزم:
   ```bash
   git clone https://github.com/Nagi-1010/priority-pilot.git
   cd priority-pilot
   npm install
   ```
2. انسخ ملف المتغيرات واملأ القيم:
   ```bash
   cp .env.example .env.local
   ```
   - `NEXT_PUBLIC_SUPABASE_URL` و`NEXT_PUBLIC_SUPABASE_ANON_KEY`: من Supabase ← Project Settings ← API (القيم العامة فقط).
   - `ANTHROPIC_API_KEY`: من console.anthropic.com.
   - `ANTHROPIC_MODEL`: اختياري.
3. في Supabase ← SQL Editor شغّل ملفات `supabase/migrations/` **بهذا الترتيب**:
   1. `20261125000000_initial_schema.sql`
   2. `20261126000000_dismissed_alerts.sql`
   3. `20261128000000_profile_preferences.sql`
   4. `20261129000000_todos_habits.sql`
   5. `20261130000000_project_reports.sql`
   6. `20261201000000_todos_v2.sql`
   7. `20261202000000_project_sharing.sql`
4. شغّل التطبيق وافتح http://localhost:3000 :
   ```bash
   npm run dev
   ```
5. الاختبارات (وقبل أي commit: `npm run lint` ثم `npm test` ثم `npm run build`):
   ```bash
   npm test
   ```

## التقنيات

Next.js 16 (App Router) + React 19 + TypeScript، وTailwind CSS v4، وSupabase (Postgres + Auth + Realtime + Storage، وRLS على كل الجداول)، وClaude API، والنشر على Vercel.

## الفريق «الطليعة»

- **ناجي اليافعي:** إدارة المهام والتنسيق مع الذكاء الاصطناعي لبناء الموقع، والتصميم والبناء.
- **مجدي المَسَب:** الاختبار وإرسال نماذج المشروع للتغذية الراجعة، والتصميم والبناء.

هاكاثون **شراع 2026**، مبادرة من مركز **EMC**.

---

## English

**Priority Pilot** ranks a project's tasks instantly by **impact** and **deadline**, and uses Claude to explain *why this task first* and to analyze conflicts (dependency clashes, overloaded assignees, impossible deadlines). Arabic-first (RTL) with English, light and dark themes.

- **Problem:** project managers juggle many tasks with deadlines and dependencies, and spot conflicts too late.
- **For:** project managers, small and mid-size team leads, freelancers running several projects.
- **Live:** https://priority-pilot-drab.vercel.app — demo account `pilot.demo4133@example.com` (password sent with the submission files).
- **AI in the app:** the ranking itself is rule-based ([`src/lib/priority/score.ts`](src/lib/priority/score.ts)). Claude (`claude-sonnet-5-5` by default, server-only, button-click only, 20 s timeout) explains one task, analyzes the rule-detected conflicts, and summarizes the weekly and project reports ([`src/lib/ai/`](src/lib/ai)). It receives only the minimum data and answers in the user's language; on failure a translated notice appears and the rule-based result stays.
- **AI in development:** built with **Claude Code**.
- **Run locally:** Node 20.9+, `npm install`, `cp .env.example .env.local` and fill it, run `supabase/migrations/*.sql` in filename order in the Supabase SQL Editor, `npm run dev`, `npm test`.
- **Team «Al-Talee'a»:** Nagi Al-Yafei, Majdi Al-Masab — Shira Hackathon 2026, an EMC Center initiative.
