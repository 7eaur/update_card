import { currency as formatCurrency, discountedPrice, escape, evaluateCoupon, loadDemo, offerState } from "./demo.js";
import { icon } from "./icons.js";
import { closeOverlay, openOverlay } from "./overlay.js";

const root = document.documentElement;
const main = document.querySelector("main");
const status = document.querySelector("#status");
const storageKey = "update-card-design-preview-v1";
const navigation = [
  ["", "الرئيسية", "home"], ["catalog", "الأقسام", "grid"], ["orders", "الطلبات", "orders"],
  ["wallet", "المحفظة", "wallet"], ["account", "حسابي", "user"],
];
const categoryIcons = ["game", "card", "chat", "play", "code", "wallet", "star"];
const categoryShort = ["الألعاب", "البطاقات", "التواصل", "الاشتراكات"];
const types = { topup: "شحن مباشر", code: "كود رقمي", subscription: "اشتراك", service: "خدمة" };
const orderStatus = { success: "مكتمل", pending: "قيد المعالجة", failed: "تعذّر التنفيذ" };
const offerLabels = { active: "عرض نشط", upcoming: "قريبًا", expired: "منتهٍ" };
let data;
let slide = 0;
let notificationTimer;
let state = { theme: "light", direction: "rtl", currency: "YER", start: Date.now(), cart: [], favorites: [], read: [] };
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved) state = { ...state, ...saved };
} catch {}
const save = () => {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch {}
};

const currency = (amount) => formatCurrency(amount, state.currency);
const href = (route = "") => `#/${route}`;
const asset = (path) => `../../../${path}`;
const link = (route, label, style = "text-link") => `<a class="${style}" href="${href(route)}">${label}</a>`;
const image = (product, style = "", lazy = true) =>
  `<img class="${style}" src="${asset(product.image)}" alt="" ${lazy ? 'loading="lazy"' : ""}>`;
const elapsed = () => Math.max(0, Math.floor((Date.now() - state.start) / 1000));
const activeOffer = (packageId) =>
  data.offers.find((offer) => offer.packageId === packageId && offerState(offer, elapsed()) === "active");
const itemPrice = (pkg) => {
  const offer = activeOffer(pkg.id);
  return offer ? discountedPrice(pkg.price, offer.percent) : pkg.price;
};
const productFor = (packageId) => data.products.find((p) => p.packages.some((pkg) => pkg.id === packageId));
const categoryFor = (id) => data.categories.find((category) => category.id === id);
const productForId = (id) => data.products.find((product) => product.id === id);
const empty = (title, text, route, action) =>
  `<div class="panel stack"><h2>${title}</h2><p class="muted">${text}</p>${route !== undefined ? link(route, action, "button") : ""}</div>`;
const heading = (title, subtitle = "") => `<div class="page-head"><h1>${title}</h1>${subtitle ? `<p class="muted">${subtitle}</p>` : ""}</div>`;
const section = (title, content, target, action = "عرض الكل") =>
  `<section class="section"><div class="section-head"><h2>${title}</h2>${target ? link(target, action) : ""}</div>${content}</section>`;

function notify(message) {
  status.textContent = message;
  clearTimeout(notificationTimer);
  notificationTimer = setTimeout(() => status.textContent = "", 4200);
}

function renderShell(active) {
  const links = navigation.map(([route, label, key]) => {
    const current = active === route ? ' aria-current="page"' : "";
    return `<a class="text-link" href="${href(route)}"${current}>${icon(key)}<span>${label}</span></a>`;
  }).join("");
  const unread = data.notifications.filter((item) => !item.read && !state.read.includes(item.id)).length;
  document.querySelector("#header").innerHTML = `<div class="wrap header-row">
    <a class="logo" href="${href()}" aria-label="Update Card، الرئيسية"><img src="${asset("brand/web/logo-horizontal-320.webp")}" alt="Update Card"></a>
    <nav class="desktop-nav" aria-label="التنقل الرئيسي">${links}</nav>
    <div class="header-tools">
      <button class="icon-button" type="button" data-open-menu aria-label="القائمة" aria-haspopup="dialog">${icon("menu")}</button>
      <button class="icon-button" type="button" data-theme-toggle aria-label="المظهر الداكن" aria-pressed="${state.theme === "dark"}">${icon("theme")}</button>
      <a class="icon-button" href="${href("notifications")}" aria-label="الإشعارات (${unread})">${icon("bell")}${unread ? `<span class="count" aria-hidden="true">${unread}</span>` : ""}</a>
      <a class="icon-button" href="${href("cart")}" aria-label="السلة (${state.cart.length})">${icon("bag")}${state.cart.length ? `<span class="count" aria-hidden="true">${state.cart.length}</span>` : ""}</a>
    </div>
  </div>`;
  document.querySelector("#navigation").innerHTML = links;
  document.querySelector("#footer").innerHTML = `<div class="footer-inner">${link("help", "المساعدة")}${link("guides", "الأدلة")}${link("about", "عن المتجر")}${link("policies", "السياسات")}<p class="muted">${data.disclaimer}</p></div>`;
}

function search(query = "") {
  return `<form class="search" role="search" data-search><label>${icon("search")}<input type="search" name="query" aria-label="ابحث في الخدمات" placeholder="ابحث عن لعبة أو بطاقة أو اشتراك" value="${escape(query)}"></label><button class="button" type="submit">بحث</button></form>`;
}

function productCard(product) {
  const prices = product.packages.filter((pkg) => pkg.stock > 0).map(itemPrice);
  const price = prices.length ? `من ${currency(Math.min(...prices))}` : "غير متوفر";
  return `<a class="card" href="${href(`product/${product.id}`)}">${image(product)}<div class="card-body"><h3>${product.name}</h3><span class="muted">${types[product.type]}</span><strong class="price">${price}</strong></div></a>`;
}

const grid = (products, layout = "products") => `<div class="${layout}">${products.map(productCard).join("")}</div>`;

function categoryGrid(compact) {
  const categories = compact ? data.categories.slice(0, 4) : data.categories;
  return `<div class="categories">${categories.map((category, i) =>
    link(`catalog/${category.id}`, `${icon(categoryIcons[i])}<span>${compact ? categoryShort[i] : category.name}</span>`, "tile")
  ).join("")}</div>`;
}

function hero() {
  const banners = data.banners.filter((banner) => banner.type === "animated");
  const products = ["pubg", "psn", "shahid"];
  const banner = banners[slide];
  const source = productForId(products[slide]);
  return `<section class="hero" aria-label="حملات المتجر">
    <div><small>UPDATE CARD · نسخة تجريبية</small><h1>${banner.title}</h1>${link(banner.route.replace("/categories/", "catalog/"), banner.cta, "button")}</div>
    ${image(source, "", false)}
    <div class="hero-controls" aria-label="الحملات" role="group">${banners.map((item, i) => `<button data-slide="${i}" aria-label="${item.title}" aria-pressed="${i === slide}"></button>`).join("")}</div>
  </section>`;
}

function home() {
  const games = data.products.filter((product) => product.isFeatured).slice(0, 4);
  const gifts = data.products.filter((product) => product.categoryId === "gift");
  const newProducts = data.products.filter((product) => product.isNew);
  const active = data.offers.find((offer) => offerState(offer, elapsed()) === "active");
  const savings = active
    ? `خصم ${active.percent}٪ على باقة ${productFor(active.packageId).name}، وكوبونات بشروط واضحة.`
    : "تصفّح العروض والكوبونات المتاحة وشروط استخدامها.";
  return `${search()}${hero()}
    ${section("اختر خدمتك", categoryGrid(true), "catalog")}
    ${section("الأكثر طلبًا", grid(games), "catalog/popular")}
    ${section("وفّر في طلبك", `<div class="panel row deal"><div><h3>${icon("ticket")} العروض والكوبونات</h3><p class="muted">${savings}</p></div>${link("offers", "استكشف التوفير", "button")}</div>`)}
    ${section("بطاقات رقمية مختارة", grid(gifts, "rail"), "catalog/gift")}
    ${section("وصل حديثًا", grid(newProducts), "catalog/new")}
    ${section("محفظتك الرقمية", `<div class="panel row wallet"><div><p class="muted">رصيد تجريبي</p><strong class="price">${currency(data.customer.wallet.balance)}</strong></div>${link("wallet", "عرض المحفظة", "button")}</div>`)}
    ${section("آراء تجريبية", `<div class="rail">${data.testimonials.map((item) => `<article class="panel"><h3>${item.name}</h3><p>${item.text}</p><span class="muted">التقييم ${item.rating} من 5</span></article>`).join("")}</div>`, "reviews")}
    ${section("أدلة الاستخدام", guideCards(data.articles.slice(0, 2)), "guides")}`;
}

function catalog(filter, query) {
  const category = categoryFor(filter);
  const needle = query.trim().normalize("NFKC").toLocaleLowerCase();
  const products = data.products.filter((product) => {
    const inFilter = category ? product.categoryId === filter :
      filter === "new" ? product.isNew : filter === "popular" ? product.isFeatured : true;
    return inFilter && `${product.name} ${product.nameEn}`.normalize("NFKC").toLocaleLowerCase().includes(needle);
  });
  return heading(category?.name ?? ({ new: "وصل حديثًا", popular: "الأكثر طلبًا" }[filter] ?? "الأقسام والخدمات")) +
    search(query) + (!filter && !needle ? categoryGrid(false) : `<div class="chips">${link("catalog", "كل الأقسام", "chip")}</div>`) +
    section(needle ? "نتائج البحث" : "الخدمات", products.length ? grid(products) :
      empty("لا توجد نتائج", "جرّب اسمًا آخر أو تصفّح جميع الخدمات.", "catalog", "كل الخدمات"));
}

function productDetail(product, selected) {
  const favorite = state.favorites.includes(product.id);
  const available = product.packages.some((pkg) => pkg.stock > 0);
  return `${link(`catalog/${product.categoryId}`, `${icon("arrow")} ${categoryFor(product.categoryId)?.name}`)}
    <div class="two-grid"><div class="stack">${image(product, "detail-art", false)}${heading(product.name, types[product.type])}
      ${product.region ? `<p class="panel">المنطقة: ${product.region}</p>` : ""}
      <button class="button" data-favorite="${product.id}" aria-pressed="${favorite}">${icon("heart")} ${favorite ? "إزالة من المفضلة" : "حفظ في المفضلة"}</button>
    </div><form class="stack" data-package="${product.id}"><h2>اختر باقتك</h2>
      <div class="packages">${product.packages.map((pkg) => {
        const offer = activeOffer(pkg.id);
        return `<label class="panel"><input type="radio" name="package" value="${pkg.id}" ${pkg.stock ? "" : "disabled"} ${pkg.id === selected && pkg.stock ? "checked" : ""} required>
        <span class="row"><strong>${pkg.amount} ${pkg.unit}</strong><span class="price">${pkg.stock ? currency(itemPrice(pkg)) : "نفدت الباقة"} ${offer ? `<del class="muted">${currency(pkg.price)}</del>` : ""}</span></span></label>`;
      }).join("")}</div>
      ${product.inputFields?.map((field) => `<p class="panel muted">في رحلة الشحن سيُطلب ${field.label}. استخدم بيانات وهمية فقط.</p>`).join("") ?? ""}
      <button class="button primary" type="submit" aria-haspopup="dialog" ${available ? "" : "disabled"}>راجع الباقة</button>
    </form></div>`;
}

function couponCard(coupon) {
  const active = coupon.status === "active";
  return `<article class="ticket"><div class="ticket-info">
    <p class="${active ? "good" : "muted"}">${active ? "كوبون متاح" : "منتهي الصلاحية"}</p>
    <h3>خصم ${coupon.kind === "percent" ? coupon.value + "٪" : currency(coupon.value)}</h3>
    <p class="muted">${coupon.minSubtotal ? `الحد الأدنى للطلب ${currency(coupon.minSubtotal)}` : "دون حد أدنى"}${coupon.stackable ? "" : " · غير قابل للجمع مع عرض باقة"}</p>
    </div><div class="ticket-code row"><code dir="ltr">${coupon.code}</code>${active
      ? `<button class="button" data-copy="${coupon.code}">نسخ الكود</button>`
      : '<button class="button" disabled>منتهي</button>'}</div></article>`;
}

function countdown(offer) {
  return `<span class="countdown muted">ينتهي خلال <bdi data-ends="${offer.endsOffsetSeconds}" dir="ltr"></bdi></span>`;
}

function updateCountdowns() {
  document.querySelectorAll("[data-ends]").forEach((timer) => {
    const remaining = Math.max(0, Number(timer.dataset.ends) - elapsed());
    if (remaining === 0) {
      const article = timer.closest("article");
      article.querySelector("[data-offer-state]").textContent = offerLabels.expired;
      article.querySelector("[data-offer-state]").className = "muted";
      article.querySelector("[data-offer-price]").textContent = article.dataset.originalPrice;
      article.querySelector("a").remove();
      timer.closest(".countdown").remove();
      return;
    }
    timer.textContent = [Math.floor(remaining / 3600), Math.floor(remaining / 60) % 60, remaining % 60]
      .map((part) => String(part).padStart(2, "0")).join(":");
  });
}

function offers(coupons) {
  const activeClass = (selected) => selected ? ' aria-current="page"' : "";
  const tabs = `<nav class="chips" aria-label="طرق التوفير">
    <a class="chip" href="${href("offers")}"${activeClass(!coupons)}>عروض الباقات</a>
    <a class="chip" href="${href("offers/coupons")}"${activeClass(coupons)}>الكوبونات</a></nav>`;
  const items = coupons ? data.coupons.map(couponCard) : data.offers.map((offer) => {
    const product = productFor(offer.packageId);
    const pkg = product.packages.find((option) => option.id === offer.packageId);
    const current = offerState(offer, elapsed());
    return `<article class="panel stack" data-original-price="${currency(pkg.price)}"><p data-offer-state class="${current === "active" ? "good" : "muted"}">${offerLabels[current]}</p>
      <h3>${product.name} · ${pkg.amount} ${pkg.unit}</h3><p data-offer-price>${current === "active" ? `<strong class="price">${currency(itemPrice(pkg))}</strong> <del class="muted">${currency(pkg.price)}</del>` : currency(pkg.price)}</p>
      ${current === "active" ? countdown(offer) + link(`product/${product.id}?package=${pkg.id}`, "عرض الباقة", "button") : ""}</article>`;
  });
  return heading("العروض والكوبونات", "خيارات توفير تجريبية وشروطها قبل مراجعة الطلب.") + tabs +
    `<div class="two-grid">${items.join("")}</div>` + (coupons ? link("cart", "عرض السلة لتطبيق كود") : "");
}

function cart() {
  if (!state.cart.length) return heading("السلة") + empty("سلتك فارغة", "اختر خدمة وباقة لعرض ملخص طلب تجريبي.", "catalog", "تصفّح الأقسام");
  const entries = state.cart.flatMap((id) => {
    const product = productFor(id);
    if (!product) return [];
    return [{ product, pkg: product.packages.find((item) => item.id === id) }];
  });
  const subtotal = entries.reduce((sum, { pkg }) => sum + itemPrice(pkg), 0);
  const applied = state.coupon && evaluateCoupon(data.coupons.find((item) => item.code === state.coupon), subtotal,
    entries.some(({ pkg }) => activeOffer(pkg.id)), currency);
  return heading("السلة", "مراجعة تجريبية للأسعار والكوبونات.") + `<div class="two-grid">
    <div class="stack">${entries.map(({ product, pkg }) => `<article class="panel row">
      <div><h3>${product.name}</h3><p class="muted">${pkg.amount} ${pkg.unit} · ${currency(itemPrice(pkg))}</p></div>
      <button class="button" data-remove="${pkg.id}" aria-label="إزالة باقة ${product.name}">إزالة</button>
    </article>`).join("")}</div>
    <div class="panel stack"><form class="stack" data-coupon>
      <label class="field">كود الكوبون<input name="code" dir="ltr" required autocomplete="off" value="${escape(state.coupon ?? "")}"></label>
      <button class="button">تطبيق الكوبون</button><p id="coupon-feedback" role="status" class="${applied?.error ? "error" : "good"}">${applied?.error ?? (applied ? "تم تطبيق الكوبون." : "")}</p></form>
      ${link("offers/coupons", "الكوبونات المتاحة")}
      <div class="row"><span>المجموع</span><strong class="price">${currency(subtotal)}</strong></div>
      <div class="row"><span>خصم الكوبون</span><strong id="coupon-discount">${currency(applied?.amount ?? 0)}</strong></div>
      <div class="row"><strong>الإجمالي التجريبي</strong><strong id="total" class="price">${currency(subtotal - (applied?.amount ?? 0))}</strong></div>
      <p class="muted">مسار الدفع التجريبي سيُضاف في مرحلة الشراء.</p>
    </div></div>`;
}

function orders() {
  return heading("الطلبات", "أمثلة لحالات الطلب التجريبي.") + `<div class="stack">${data.orders.map((order) => {
    const product = productFor(order.packageId);
    return `<article class="panel row"><div><h2>${product.name}</h2><bdi class="muted">${order.id}</bdi></div>
      <strong class="${order.status === "success" ? "good" : order.status === "pending" ? "warning" : "error"}">${orderStatus[order.status]}</strong></article>`;
  }).join("")}</div>`;
}

function wallet() {
  const wallet = data.customer.wallet;
  return heading("المحفظة الرقمية") + `<div class="two-grid"><section class="panel wallet stack">
    <h2>رصيد تجريبي</h2><strong class="price">${currency(wallet.balance)}</strong>
    <p class="muted">رصيد محاكاة ضمن نموذج العرض.</p></section>
    <section class="stack"><h2>سجل الحركات</h2>${data.customer.transactions.map((txn) => `<article class="panel row"><h3>${txn.kind === "deposit" ? "إيداع تجريبي" : "شراء تجريبي"}</h3><bdi class="price">${currency(txn.amount)}</bdi></article>`).join("")}</section></div>`;
}

function account() {
  return heading("حسابي", data.customer.displayName) + `<div class="two-grid">
    ${[["favorites", "المفضلة", "heart"], ["notifications", "الإشعارات", "bell"], ["help", "المساعدة", "chat"]].map(([route, label, glyph]) =>
      link(route, `${icon(glyph)} ${label}`, "button")).join("")}</div>`;
}

function favorites() {
  const saved = data.products.filter((product) => state.favorites.includes(product.id));
  return heading("المفضلة") + (saved.length ? grid(saved) :
    empty("لم تحفظ أي خدمة بعد", "احفظ المنتجات من صفحة تفاصيلها للعودة إليها سريعًا.", "catalog", "تصفّح الخدمات"));
}

function notifications() {
  return heading("الإشعارات") + `<div class="stack">${data.notifications.map((item) => {
    const read = item.read || state.read.includes(item.id);
    return `<article class="panel row"><h3>${item.title}</h3>${read ? '<span class="muted">مقروء</span>' :
      `<button class="button" data-read="${item.id}" aria-label="تعليم «${item.title}» كمقروء">تعليم كمقروء</button>`}</article>`;
  }).join("")}</div>`;
}

function guideCards(articles) {
  return `<div class="two-grid">${articles.map((item) =>
    `<a class="panel stack" href="${href(`guides/${item.id}`)}">${icon("orders")}<h3>${item.title}</h3><p class="muted">${item.excerpt}</p></a>`
  ).join("")}</div>`;
}

const guideDetails = {
  a1: "افتح صفحة الملف الشخصي داخل اللعبة، وتحقق من رقم اللاعب الظاهر بجوار الاسم. احتفظ باسم الخدمة والمنطقة مع الرقم لتسهيل المراجعة.",
  a2: "راجع منطقة حسابك أولًا، ثم قارنها بالمنطقة المكتوبة بجوار الباقة. تظهر العملة وحدها بشكل مستقل عن منطقة التفعيل.",
  a3: "الشحن المباشر يضيف الباقة إلى معرّف اللاعب. الكود الرقمي يُعرض بعد إكمال الطلب ويُستخدم في صفحة الاسترداد الخاصة بالخدمة.",
};
function guides(id) {
  const article = data.articles.find((item) => item.id === id);
  if (!id) return heading("أدلة الاستخدام") + guideCards(data.articles);
  if (!article) return missing();
  return heading(article.title) + `<article class="panel stack"><p>${article.excerpt}</p><p>${guideDetails[id]}</p>${link("guides", "كل الأدلة")}</article>`;
}

const helpItems = [
  ["كيف أختار باقة؟", "افتح تفاصيل الخدمة واختر الباقة المتاحة. يظهر السعر قبل الإضافة إلى السلة التجريبية."],
  ["أين أضع كود الكوبون؟", "أضف باقة إلى السلة ثم ضع الكود في حقل الكوبون. تظهر النتيجة والخصم قبل الإجمالي."],
  ["أين أرى حالة الطلب؟", "افتح «الطلبات» من شريط التنقل لمراجعة حالات الطلبات التجريبية."],
];
const infoPages = {
  help: () => heading("كيف نساعدك؟") + `<div class="stack">${helpItems.map(([question, answer]) =>
    `<details class="panel"><summary>${question}</summary><p class="muted">${answer}</p></details>`).join("")}</div>`,
  about: () => heading("عن Update Card") + '<p class="panel">متجر للألعاب والبطاقات والاشتراكات الرقمية. تُعرض الخدمات والرحلات هنا لأغراض اختبار تجربة المتجر.</p>',
  policies: () => heading("سياسات المعاينة") + '<div class="panel stack"><p>الأسعار والكوبونات والطلبات في هذا النموذج تجريبية.</p><p>حالة المعاينة محفوظة في هذا المتصفح. استخدم بيانات وهمية فقط.</p></div>',
  reviews: () => heading("آراء تجريبية") + `<div class="two-grid">${data.testimonials.map((row) =>
    `<article class="panel stack"><h2>${row.name}</h2><p>${row.text}</p><span class="muted">التقييم ${row.rating} من 5</span></article>`).join("")}</div>`,
};
const missing = () => heading("الصفحة غير متاحة") + empty("تصفّح المتجر", "عد إلى الرئيسية للعثور على خدمتك.", "", "الرئيسية");

function render({ focus = false } = {}) {
  if (!data) return;
  const [path, query = ""] = location.hash.slice(2).split("?");
  const [route = "", id] = path.split("/");
  const params = new URLSearchParams(query);
  const product = route === "product" && productForId(id);
  const active = route === "product" ? "catalog" :
    ["favorites", "notifications"].includes(route) ? "account" : route;
  renderShell(active);
  const pages = {
    "": home,
    catalog: () => catalog(id, params.get("q") ?? ""),
    product: () => product ? productDetail(product, params.get("package")) : missing(),
    offers: () => offers(id === "coupons"),
    cart, orders, wallet, account, favorites, notifications,
    guides: () => guides(id),
    ...infoPages,
  };
  main.innerHTML = (Object.hasOwn(pages, route) ? pages[route] : missing)();
  main.dataset.route = location.hash.slice(2);
  main.removeAttribute("aria-busy");
  updateCountdowns();
  document.title = `${main.querySelector("h1")?.textContent ?? "المتجر"} | Update Card`;
  if (focus) {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
}

document.querySelector(".skip").addEventListener("click", (event) => {
  event.preventDefault();
  main.focus();
});
window.addEventListener("hashchange", () => {
  closeOverlay({ restoreFocus: false });
  render({ focus: true });
});

function openMenu(trigger) {
  const destinations = [["offers", "العروض والكوبونات"], ["favorites", "المفضلة"],
    ["guides", "أدلة الاستخدام"], ["help", "المساعدة"]];
  openOverlay({ variant: "drawer", trigger, title: "القائمة والإعدادات", content: `
    <nav class="stack" aria-label="روابط إضافية">${destinations.map(([route, label]) => link(route, label, "button")).join("")}</nav>
    <form class="stack" data-preferences>
      <label class="field">اتجاه العرض
        <select name="direction"><option value="rtl" ${state.direction === "rtl" ? "selected" : ""}>من اليمين إلى اليسار</option>
        <option value="ltr" ${state.direction === "ltr" ? "selected" : ""}>من اليسار إلى اليمين</option></select>
      </label>
      <label class="field">عملة العرض
        <select name="currency">${data.currencies.map(({ code }) => `<option value="${code}" ${code === state.currency ? "selected" : ""}>${code}</option>`).join("")}</select>
      </label>
      <p class="muted">اللغة العربية في النموذج الحالي. أسعار التحويل تجريبية.</p>
      <button class="button primary" type="submit">حفظ العرض</button>
    </form>` });
}

const overlay = document.querySelector("#overlay");
overlay.addEventListener("click", (event) => {
  const anchor = event.target.closest("a");
  if (anchor?.hash === location.hash) closeOverlay();
});
overlay.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;
  const fields = new FormData(form);
  if ("preferences" in form.dataset) {
    state.direction = fields.get("direction");
    state.currency = fields.get("currency");
    root.dir = state.direction;
    save();
    closeOverlay({ restoreFocus: false });
    render();
    document.querySelector("[data-open-menu]").focus();
  } else if ("confirmPackage" in form.dataset) {
    const id = form.dataset.confirmPackage;
    const pkg = productFor(id)?.packages.find((entry) => entry.id === id);
    if (!pkg || !pkg.stock) return;
    // The price can change while the review is open if a timed offer ends.
    const latestPrice = itemPrice(pkg);
    if (latestPrice !== Number(form.dataset.reviewedPrice)) {
      form.dataset.reviewedPrice = latestPrice;
      form.querySelector(".price").textContent = currency(latestPrice);
      form.querySelector("[role=status]").textContent = "تغيّر سعر الباقة. راجع الإجمالي قبل التأكيد.";
      return;
    }
    if (!state.cart.includes(id)) state.cart.push(id);
    save();
    closeOverlay({ restoreFocus: false });
    location.hash = href("cart");
  }
});

document.addEventListener("click", async (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if ("retryLoad" in button.dataset) {
    await initialize({ focus: true });
    return;
  }
  if (!data) return;
  const { slide: slideIndex, favorite, remove, copy, read } = button.dataset;
  if ("openMenu" in button.dataset) {
    openMenu(button);
    return;
  } else if ("themeToggle" in button.dataset) {
    state.theme = state.theme === "dark" ? "light" : "dark";
    root.dataset.theme = state.theme;
    button.setAttribute("aria-pressed", state.theme === "dark");
  } else if (slideIndex !== undefined) {
    slide = Number(slideIndex);
    main.querySelector(".hero").outerHTML = hero();
    document.title = `${main.querySelector("h1").textContent} | Update Card`;
    main.querySelector(`[data-slide="${slide}"]`).focus({ preventScroll: true });
  } else if (favorite) {
    const saved = state.favorites.includes(favorite);
    state.favorites = saved ? state.favorites.filter((item) => item !== favorite) : [...state.favorites, favorite];
    button.setAttribute("aria-pressed", !saved);
    button.innerHTML = `${icon("heart")} ${saved ? "حفظ في المفضلة" : "إزالة من المفضلة"}`;
  } else if (remove) {
    state.cart = state.cart.filter((item) => item !== remove);
    if (!state.cart.length) delete state.coupon;
    render({ focus: true });
  } else if (copy) {
    try {
      await navigator.clipboard.writeText(copy);
      notify("تم نسخ الكوبون.");
    } catch {
      notify(`كود الكوبون: ${copy}`);
    }
    return;
  } else if (read) {
    state.read.push(read);
    render({ focus: true });
  } else {
    return;
  }
  save();
});

main.addEventListener("submit", (event) => {
  const form = event.target;
  event.preventDefault();
  const fields = new FormData(form);
  if ("search" in form.dataset) {
    const query = fields.get("query").trim();
    location.hash = href(query ? `catalog?q=${encodeURIComponent(query)}` : "catalog");
  } else if ("package" in form.dataset) {
    const id = fields.get("package");
    const product = productForId(form.dataset.package);
    const pkg = product?.packages.find((entry) => entry.id === id && entry.stock > 0);
    if (!pkg) return;
    const price = itemPrice(pkg);
    openOverlay({ variant: "sheet", trigger: event.submitter, title: "راجع الباقة", content: `
      <form class="stack" data-confirm-package="${id}" data-reviewed-price="${price}">
        <div class="panel stack"><h3>${product.name}</h3><p>${pkg.amount} ${pkg.unit}</p>
        <p class="row"><span>السعر التجريبي</span><strong class="price">${currency(price)}</strong></p></div>
        <p role="status" class="warning"></p>
        <button class="button primary" type="submit">أضف إلى السلة التجريبية</button>
      </form>` });
  } else if ("coupon" in form.dataset) {
    const code = fields.get("code").trim().toUpperCase();
    const coupon = data.coupons.find((item) => item.code === code);
    const packages = data.products.flatMap((product) => product.packages).filter((pkg) => state.cart.includes(pkg.id));
    const subtotal = packages.reduce((sum, pkg) => sum + itemPrice(pkg), 0);
    const result = evaluateCoupon(coupon, subtotal, packages.some((pkg) => activeOffer(pkg.id)), currency);
    if (!result.error) {
      state.coupon = coupon.code;
      save();
      main.querySelector("#total").textContent = currency(subtotal - result.amount);
      main.querySelector("#coupon-discount").textContent = currency(result.amount);
    }
    const feedback = main.querySelector("#coupon-feedback");
    feedback.className = result.error ? "error" : "good";
    feedback.textContent = result.error ?? "تم تطبيق الكوبون.";
  }
});

root.dataset.theme = state.theme;
root.dir = state.direction;
const loading = main.innerHTML;

async function initialize({ focus = false } = {}) {
  main.setAttribute("aria-busy", "true");
  main.innerHTML = loading;
  try {
    data = await loadDemo();
    save();
    render({ focus });
  } catch {
    main.removeAttribute("aria-busy");
    const message = navigator.onLine ? "تعذّر تحميل المتجر التجريبي." : "الإنترنت غير متاح الآن.";
    main.innerHTML = heading(message) + '<div class="panel stack"><p>تحقق من الاتصال، ثم أعد المحاولة.</p><button class="button" data-retry-load>إعادة المحاولة</button></div>';
    if (focus) main.querySelector("[data-retry-load]").focus();
  }
}

await initialize();
setInterval(updateCountdowns, 1000);
