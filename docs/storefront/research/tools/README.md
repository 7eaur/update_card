# أداة تدقيق S00.2
التاريخ 2026-12-11 | أداة مستقلة داخل التوثيق، ليست جزءًا من التطبيق.
## التشغيل
من جذر المستودع في بيئة Python/Playwright مصرح لها بالوصول العام للمواقع:
```sh
python -m pip install playwright
python -m playwright install chromium
python docs/storefront/research/tools/audit.py --self-test --out /tmp/updatecard-audit-self
python docs/storefront/research/tools/audit.py --out /tmp/updatecard-audit-live
```
يمكن تخصيص --chromium لمسار المتصفح أو --page fast-home لتجربة صفحة واحدة. لا تثبت مكتبات التطبيق أو تعدل main. الأداة تفتح 10 صفحات × حجمين، تحفظ PNG للجزء الأول والصفحة كاملة وreport.json مع عرض الشاشة والمستند، overflow، الشبكات الظاهرة تقريبًا، وعناوين وأبعاد عناصر التحكم. لا تنقر أو تملأ نماذج، وتمنع طلبات غير GET/HEAD/OPTIONS، وتحجب service workers. قد يؤثر المنع على العرض؛ سجل أي نقص ولا تعامل الصفحة كاختبار شراء. القياسات محدودة بعناصر العينة ووقت انتظار 1500ms؛ لا تكشف كل تداخل أو رؤية فعلية، والمراجعة البشرية للصور مطلوبة. لا تنشر صورًا أو بيانات من المنافسين دون مراعاة الترخيص.
## دليل الاختبار المنفذ فعليًا
- Chromium محلي /usr/bin/chromium، Playwright Python.
- self-test: 2/2 successful captures؛ 390×844 و1440×900، documentWidth=390 و1440، overflow=false في الاثنين، RTL، أعمدة 195px/195px و720px/720px، استخراج زر السلة التجريبي. تم إنشاء ملفات PNG وJSON. هذه صفحة اصطناعية وليست المنافس.
- live --page fast-home: 0/2؛ Page.goto: net::ERR_BLOCKED_BY_ADMINISTRATOR في الحجمين؛ فشل DNS محليًا لـ fast2cards.com وmegatec-center.com وstorage.googleapis.com. لا تحاول الالتفاف على قيود البيئة؛ انتقل إلى متصفح مخول.
- Firecrawl interact: Fast ETIMEDOUT؛ Mega حد التزامن 2. لا نتائج قياس من الجلسات. لم نحصل على معرّف جلسة قابل للإغلاق.
## الخطوة التالية
شغّل الأداة مرة واحدة في بيئة متصلة ومخولة، افتح PNG فعليًا، تحقق من قياسات الأعمدة والـCTA والمحتوى المخفي/التداخل، ثم افحص يدويًا زر السلة الفارغة في Fast وزر تفاصيل الخدمة في Mega دون إضافة أو طلب أو تسجيل أو شراء. سجل المصادر والنتائج في competitors.md. إن تعذر الوصول بعد ذلك اطلب قرار صاحب المشروع بشأن استثناء بوابة S00 أو إكمالها خارجيًا؛ لا تضع DONE تلقائيًا.
