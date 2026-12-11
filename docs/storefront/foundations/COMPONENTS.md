# S02 — عقود المكونات (مسودة تصميم وليست تطبيقًا)
أساس D وفق القرار الهندسي. ملف tokens.json هو مرشح النظام، لا يُستبدل به CSS المعاينة حتى اختبار النماذج. كل مكون: RTL/LTR، فاتح/داكن، focus مرئي، لمس 44px، نص طويل، reduced-motion، وحالات loading/error/empty/disabled عندما تنطبق. البيانات mock؛ لا صور منافسين أو دفع أو حسابات حقيقية.
| المكون | الهاتف → الويب | الحالات والتفاعل ومعيار القبول |
|---|---|---|
| Header/Search | هيدر مختصر وبحث مستقل → صف أفقي | بحث عربي/إنجليزي، clear، loading/no results، لوحة مفاتيح، عداد سلة، لا روابط ميتة |
| MobileBottomNav | 5 أزرار ثابتة safe-area → تنقل ويب غير مزدوج | current/disabled، لا حجب آخر محتوى، العودة تحفظ الموضع |
| SideDrawer | overlay جانبي → لوحة مناسبة | focus trap/ESC/outside، scroll lock واستعادة التركيز |
| NotificationBadge/Panel | badge + sheet → panel | unread/read/empty/error، تعليم كمقروء وعدّاد متسق |
| CurrencySelector | sheet قصير → menu | عملة متاحة/غير متاحة، عرض السعر بلا تحويل مزعوم |
| ThemeToggle | زر واضح → نفسه | فاتح/داكن/نظام، حفظ الاختيار، لا وميض |
| HeroCarousel | صورة ونص متوازنان → عرض واسع | 6500ms، سحب/نقاط/إيقاف، offscreen وreduced-motion، CTA حقيقي لاحقًا |
| StaticBanner | كتلة قصيرة → صف | رابط واضح وalt، fallback عند خطأ الصورة |
| CategoryTile | 3–4 أعمدة → 8 | اسم طويل، selected/focus، أيقونة أصلية، انتقال لقسم |
| GameCard | عمودان → 4 | صورة، اسم، نوع، سعر بدء، مفضلة، توفر، تحميل/خطأ |
| GiftCard | rail محدود → شبكة/rail | منطقة ونوع وقيمة، unavailable، إظهار جزء التالي |
| PackageCard | grid مرن → قائمة/شبكة | اختيار واحد، سعر، مخزون، لا اختيار غير متاح |
| ProductCard | بطاقة عامة → شبكة | نوع الخدمة والمنطقة والسعر، unavailable/loading/empty |
| CouponCard | بطاقة قصيرة → شبكة | valid/expired/minimum/not applicable، نسخ وتأكيد وفشل clipboard |
| CountdownOffer | سعر وعداد compact → صف | انتهاء الخصم، الوقت الموحد، لا إعلان كل ثانية لقارئ الشاشة |
| PriceDisplay | رقم tabular وعملة → نفسه | سعر أصلي وحالي، خصم فعلي، لا كسر بين الرقم والعملة |
| TestimonialCard | rail قصير → 3 أعمدة | نموذج تجريبي معلّم، rating accessible، نص طويل |
| ArticleCard | عمودان → 3 | عنوان/ملخص/صورة مرخصة أو fallback، رابط المقال |
| SectionHeader | عنوان + عرض الكل → نفسه | لا عرض الكل إن لا نتائج إضافية، تفاعل حقيقي |
| Tabs/Chips | التفاف أو rail مقصود → صف | active/focus/disabled، keyboard، aria-selected |
| Filters/BottomSheet | sheet قابل للتمرير → sidebar | تطبيق/إعادة ضبط، no results، حفظ الاختيار وإدارة التركيز |
| CartItem | صف مرن → صف مع ملخص جانبي | تعديل/حذف/كمية/نفاد، احتساب موحد، لا دفع |
| CheckoutSummary | sticky محدود → aside | تحقق المبالغ والكوبون/رسوم واضحة، loading/error، منع تكرار |
| WalletCard | رصيد واضح + عمليات → بطاقة واسعة | demo، insufficient/empty/error، لا سالب ولا معلومات حساسة |
| TransactionRow | صف مختصر → جدول | تاريخ/نوع/مبلغ/حالة، RTL/LTR وأرقام tabular |
| OrderStatus | timeline → timeline | pending/success/failure، نص وأيقونة لا لون وحده |
| PaymentMethodTile | radio cards → شبكة | selected/unavailable، لا بطاقة أو بيانات دفع حقيقية |
| FormFields | حقول stacked → شبكة عند الملاءمة | label/help/error/disabled/required، لا placeholder بديل label |
| Modal/Dialog | sheet أو modal قصير → dialog | ESC/خارج/إغلاق، focus trap، scroll lock، استعادة focus |
| Toast | فوق safe-area → طرف الصفحة | role status، نجاح/خطأ، إغلاق، لا حجب CTA |
| Empty/Error/Skeleton/Offline | مساحة محسوبة → نفسها | retry/clear/empty action، skeleton بلا CLS، reduced-motion |
| Footer | مجموعات قابلة للطي → أعمدة | روابط صحيحة وسياسات، نص طويل، لا إخفاء الوصول |
## مراحل S02
1. Tokens وتحقق تباين آلي: منجز كمسودة أولى. 2. نموذج معزول لمكونات أساسية وحالاتها. 3. بقية المكونات حسب العقود. 4. مراجعة 390/1440 و320، RTL/LTR، الثيمين، keyboard وأدلة. لا DONE حتى هذه البوابة. لا إعادة ملفات design-system القديمة التي استرجعت.

## S02.1 — مختبر أولي للمكونات
- أضيف lab.html/lab.css/lab.js بعزل كامل عن المعاينة: الأزرار، loading/disabled، حقول وتحقق، بطاقات متاح/نفاد، تبويبات مع keyboard، empty/error/retry، حالات الطلب والسعر، dialog أصلي وإدارة التركيز وtoast، تبديل RTL/LTR وفاتح/داكن. القيم CSS تطابق المرشح tokens في الألوان الأساسية، ما زال ربط CSS تلقائيًا بالتوكنز قيد S02. لا صفحات متجر أو دفع حقيقي.
- تحقق صياغة JavaScript؛ check-lab.py يختبر أربعة مقاسات × ثيمين × اتجاهين، أبعاد اللمس، تحميل الصور، التحقق والنوافذ والتركيز والتبويبات. أضيف إلى CI الموجود مع check-tokens.mjs؛ النتيجة لم تتوفر بعد. لا نشر المختبر ولا تغيير المعاينة الحالية.

## S02.2 — مكونات التجارة وحالاتها
- S02.1: [CI 48707328469](https://github.com/7eaur/update_card/actions/runs/48707328469)، job 149721701780؛ سجلات الاختبار 4/4 مقاسات، 16 توليفة ثيم/اتجاه/مقاس، صفر pageerror؛ artifact 16482904058. تم فتح ZIP وقراءة التقرير ومراجعة 8 لقطات فعلية 390/1440، RTL/LTR وفاتح/داكن. صور البطاقات واضحة، التحكم قابل للقراءة، سطر السعر يحتاج فصل اتجاه الأرقام والعملة. LTR اختبار اتجاه هندسي وليس ترجمة إنجليزية.
- أضيفت 5 مجموعات: PackageCard/اختيار واحد ونفاد، CouponCard/صالح وحد أدنى ومنتهي وغير صالح ونسخ، WalletCard/TransactionRow ثابتان دون حركة رصيد، PaymentMethodTile اختيار وهمي دون دفع، Skeleton/Offline/Ready. عزل الرقم في PriceDisplay. CSS tokens مولد من JSON مع تحقق تطابق في CI؛ لا تكرار ألوان الثيم. لا طلبات أو عمليات مالية. اختبار صياغة JS ناجح؛ اختبار المتصفح للإضافات ينتظر CI. لا نشر المختبر أو تعديل المعاينة الرئيسية.

## S02.3 — مختبر الاكتشاف والتنقل والسلة والمحتوى
- أضيف commerce-lab.css/js وامتداد lab.html: بحث عربي/إنجليزي من fixture الحقيقي، نتائج فارغة، فلاتر النوع/التوفر، تصنيفات، عرض الكل، مفضلة محلية، هيدر وعدادات، drawer وإشعارات وتحديد عملة (YER فقط)، نموذج تنقل بين أقسام المختبر، سلة تجريبية وكمية 1–5 مقيدة بالمخزون وخصم 10% عند 2,000، مراجعة دون دفع، عرض ينتهي ويعود للسعر الأصلي، بنر ثابت، مقالات وآراء معلّمة وفوتر. لا تخزين مالي ولا بيانات حقيقية. HeroCarousel السابق في concepts؛ ربط مكوناته النهائية وإدارة المظهر بنظام الجهاز وتخزين التفضيلات وRTL/LTR كامل ومراجعة الوصول تبقى قبل اعتماد S02. التنقل هنا نموذج داخل المختبر وليس مسارات متجر مكتملة.
- تحقق صياغة JavaScript للإضافة؛ أضيفت حالات متصفح فعلية في check-lab.py على أربعة مقاسات. CI السابق 48707827326 لم يصدر حكمه عند بدء الدفعة؛ لا تعتبر S02.2 معتمدة قبل فحص نتيجته. CI الجديد يعيد الاختبارات. لا نشر أو تعديل الفرع الرئيسي.
