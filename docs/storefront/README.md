# Update Card | مرجع تطوير المتجر
**تاريخ التأسيس:** 2026-12-11. **الحالة:** أُنجزت دراسة S00 واعتمد اتجاه D في S01. يجري تنفيذ S02 لنظام التصميم.
**الفرع:** feature/storefront-v1 من main عند a64486ee9f841a1023859747199967a7ef6c2d74.
## الهدف
تحويل الموقع التعريفي إلى متجر رقمي مستقل ومتميز في اليمن؛ واجهة Mobile First بجودة عالمية تجمع بين حيوية الألعاب ودقة التجارة الرقمية والثقة في المحافظ. نحفظ الموقع التعريفي في main. نجهز Frontend تجريبي كامل وقابل للربط الخلفي لاحقًا؛ لا دمج مع Linksoft في هذه المرحلة.
## خريطة التوثيق
| الملف | الغرض |
|---|---|
| [PRODUCT.md](PRODUCT.md) | نطاق المنتج والصفحات والسلوك |
| [DESIGN.md](DESIGN.md) | قواعد الهاتف والتصميم والهوية والمكونات |
| [نموذج S02](design-system/README.md) | ترتيب الرئيسية والكوبونات والتنقل والصفحات التجريبية |
| [ENGINEERING.md](ENGINEERING.md) | المعمارية والأدوات وسير العمل |
| [ROADMAP.md](ROADMAP.md) | المراحل ومعايير القبول |
| [DATA.md](DATA.md) | عقد البيانات والمحاكاة |
| [fixtures/demo-data.json](fixtures/demo-data.json) | بذور تجريبية منظمة |
| [RESUME.md](RESUME.md) | نقطة الاستكمال الحية |
| [CHANGELOG.md](CHANGELOG.md) | سجل الأدلة والتغييرات |
## المصادر
- [الموقع الحالي](https://updatecard.net/) و[المستودع](https://github.com/7eaur/update_card/tree/main)، ملفات README وpackage.json وbrand/tokens/brand-colors.json: موقع HTML/CSS/JS، بناء Node 24، Vercel، كتالوج خدمات وتواصل واتساب، أصول محلية AVIF/WebP وخط Cairo.
- [Fast Card](https://fast2cards.com/): حملات، أقسام، جديد، الأكثر طلبًا، خصومات، مدونة، بحث. Firecrawl: Tajawal وألوان #D9E46F/#46B9CC/#12677A/#EEF1F5.
- [Mega Center](https://megatec-center.com/): قوائم الأقسام، عملات YER/SAR/USD، المفضلة، منطقة العملاء، API، فيديوهات مساعدة، تقييمات. Firecrawl: Cairo وألوان #0599D3/#4A5568/#FFFFFF.
- [PayCard](https://paycard.shop/) و[شحن PUBG](https://paycard.shop/t/topup/pubg): فصل الشحن عن الأكواد، ترند، باقات ومعرف وشرح.
- [Codashop](https://www.codashop.com/en-sa/mobile-legends): إدخال المعرف، الباقات، المكافأة، الدفع في رحلة موجزة.
- [DaleelStore](https://daleelstore.com/en/): تنظيم المنتجات والإحالات؛ [Games2Egypt](https://www.games2egypt.com/gift-cards): تنظيم البطاقات وشرح التسليم والمنطقة.
الملاحظات من محتوى عام مستخرج بتاريخ 2026-12-11؛ ليست تدقيقًا بصريًا شاملاً أو اختبارات شراء. يجب التقاط لقطات هاتف/ويب فعلية وتحليلها قبل اعتماد النماذج. لا نسخ أسعار أو ادعاءات المنافسين أو هويتهم.

## دراسة S00.2
[سجل المقارنة والأدلة](research/competitors.md): اكتملت مراجعة المسارات العشرة على الهاتف والويب وفحص سلة Fast الفارغة وتفاصيل Mega العامة. راجع RESUME قبل الانتقال إلى S02.
