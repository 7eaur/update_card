"""Check the storefront design prototype over local HTTP using Chromium and Playwright."""
import argparse
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

PAGES = [
    "", "catalog", "catalog/games", "catalog?q=xyz", "product/pubg",
    "product/itunes", "offers", "offers/coupons", "cart", "orders",
    "wallet", "account", "favorites", "notifications", "guides",
    "guides/a1", "reviews", "help", "about", "policies",
]
SIZES = [(320, 780), (360, 800), (390, 844), (430, 932), (768, 1024), (1440, 900)]


def find_link(page, target):
    return page.locator(f'main a[href="#/{target}"]').first


def verify_layout(browser, url, out):
    results = []
    for width, height in SIZES:
        ctx = browser.new_context(viewport={"width": width, "height": height}, reduced_motion="reduce")
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(url)
        expect(page.locator(".hero")).to_be_visible()
        assert page.evaluate("document.fonts.load('14px Cairo', 'المتجر').then(f => f.length > 0)")
        assert page.locator(".hero img").evaluate("async img => { await img.decode(); return img.naturalWidth > 0; }")
        assert page.locator(".section").nth(1).locator("h2").inner_text() == "الأكثر طلبًا"
        bottom = page.locator(".bottom-nav")
        if width == 390:
            first_card = page.locator(".products .card").first.bounding_box()
            assert first_card["y"] + first_card["height"] < bottom.bounding_box()["y"], first_card
        if width < 960:
            expect(bottom).to_be_visible()
            assert bottom.locator("a").all_inner_texts() == ["الرئيسية", "الأقسام", "الطلبات", "المحفظة", "حسابي"]
        else:
            expect(bottom).to_be_hidden()
            expect(page.locator(".desktop-nav")).to_be_visible()
        for path in PAGES:
            page.goto(f"{url}#/{path}")
            expect(page.locator("main")).to_have_attribute("data-route", path)
            expect(page.locator("main h1")).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth"), (width, path)
            assert page.evaluate("""[...document.querySelectorAll('nav a, .icon-button, .ticket button')]
              .filter(el => el.getClientRects().length)
              .every(el => { const r = el.getBoundingClientRect(); return r.width >= 44 && r.height >= 44; })"""), (width, path)
            if width in (390, 1440) and path in ("", "offers", "offers/coupons", "product/pubg", "cart", "catalog", "orders", "wallet", "account", "guides", "help"):
                page.evaluate("Promise.all([...document.images].map(img => img.decode().catch(() => {})))")
                page.screenshot(path=out / f"{width}-{path.replace('/', '-') or 'home'}.png", full_page=True)
        page.goto(url + "#/")
        page.get_by_role("button", name="المظهر الداكن").click()
        expect(page.locator("html")).to_have_attribute("data-theme", "dark")
        page.locator("html").evaluate("(el) => el.dir = 'ltr'")
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        page.locator("html").evaluate("(el) => el.dir = 'rtl'")
        if width in (390, 1440):
            page.screenshot(path=out / f"{width}-dark.png", full_page=True)
        assert not errors, errors
        results.append({"width": width, "pages": len(PAGES), "dark": True, "ltrReflow": True})
        ctx.close()
    return results


def verify_flows(browser, url, out):
    ctx = browser.new_context(viewport={"width": 390, "height": 844},
                              permissions=["clipboard-read", "clipboard-write"])
    page = ctx.new_page()
    page.goto(url)
    page.keyboard.press("Tab")
    expect(page.get_by_text("انتقل إلى المحتوى")).to_be_focused()
    page.keyboard.press("Enter")
    expect(page.locator("main")).to_be_focused()
    page.locator(".hero-controls button").nth(1).click()
    expect(page.locator("main h1")).to_have_text("بطاقات رقمية")
    expect(page.locator(".hero-controls button").nth(1)).to_be_focused()
    page.get_by_role("searchbox").fill("PUBG")
    page.get_by_role("button", name="بحث", exact=True).click()
    expect(page.locator("main .card")).to_have_count(1)
    find_link(page, "product/pubg").click()
    expect(page.locator('.bottom-nav [aria-current="page"]')).to_have_text("الأقسام")
    page.get_by_role("button", name="حفظ في المفضلة").click()
    expect(page.get_by_role("button", name="إزالة من المفضلة")).to_have_attribute("aria-pressed", "true")
    page.locator('input[value="pubg-2"]').check()
    page.get_by_role("button", name="راجع الباقة").click()
    page.get_by_role("button", name="أضف إلى السلة التجريبية").click()
    expect(page.locator("main h1")).to_have_text("السلة")
    find_link(page, "offers/coupons").click()
    expect(page.get_by_role("button", name="منتهي", exact=True)).to_be_disabled()
    page.get_by_role("button", name="نسخ الكود").first.click()
    expect(page.locator("#status")).to_have_text("تم نسخ الكوبون.")
    assert page.evaluate("navigator.clipboard.readText()") == "DEMO10"
    find_link(page, "cart").click()
    code = page.get_by_label("كود الكوبون")
    apply = page.get_by_role("button", name="تطبيق الكوبون")
    for value, feedback in [("invalid", "هذا الكود غير موجود."), ("EXPIRED", "انتهت صلاحية هذا الكوبون."),
                            ("DEMO10", "هذا الكوبون غير قابل للجمع مع عرض الباقة.")]:
        code.fill(value)
        apply.click()
        expect(page.locator("#coupon-feedback")).to_have_text(feedback)
    page.get_by_role("button", name="إزالة باقة ببجي موبايل").click()
    expect(page.get_by_role("heading", name="سلتك فارغة")).to_be_visible()
    page.goto(url + "#/product/psn")
    page.locator('input[name="package"]:enabled').first.check()
    page.get_by_role("button", name="راجع الباقة").click()
    page.get_by_role("button", name="أضف إلى السلة التجريبية").click()
    code.fill("DEMO10")
    apply.click()
    expect(page.locator("#coupon-feedback")).to_have_text("تم تطبيق الكوبون.")
    amounts = page.locator("#total").inner_text()
    page.reload()
    expect(page.locator("#total")).to_have_text(amounts)
    page.screenshot(path=out / "390-cart-coupon-applied.png", full_page=True)
    page.locator('.bottom-nav a[href="#/orders"]').click()
    expect(page.get_by_text("قيد المعالجة")).to_be_visible()
    page.locator('.bottom-nav a[href="#/wallet"]').click()
    expect(page.get_by_text("سجل الحركات")).to_be_visible()
    page.locator('.bottom-nav a[href="#/account"]').click()
    find_link(page, "favorites").click()
    expect(find_link(page, "product/pubg")).to_be_visible()
    page.locator('header a[href="#/notifications"]').click()
    page.get_by_role("button", name="تعليم «عرض تجريبي جديد» كمقروء").click()
    assert page.get_by_role("button", name="تعليم «عرض تجريبي جديد» كمقروء").count() == 0
    ctx.close()
    return "search/product/favorite/cart/coupon/clipboard/orders/wallet/notifications"


def verify_contrast(page):
    pairs = [(fg, bg, 4.5) for fg in ("text", "muted", "primary", "accent")
             for bg in ("page", "surface", "soft")]
    pairs += [(fg, "surface", 4.5) for fg in ("warning", "good")]
    pairs += [("focus", bg, 3) for bg in ("surface", "page", "soft")]
    tokens = page.evaluate("""names => Object.fromEntries(names.map(name => [
        name, getComputedStyle(document.documentElement).getPropertyValue('--' + name).trim()
    ]))""", sorted({name for fg, bg, _ in pairs for name in (fg, bg)}))

    def luminance(value):
        value = value.lstrip("#")
        if len(value) == 3:
            value = "".join(c * 2 for c in value)
        rgb = [int(value[i:i + 2], 16) / 255 for i in range(0, 6, 2)]
        linear = [c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in rgb]
        return sum(c * weight for c, weight in zip(linear, (.2126, .7152, .0722)))

    ratios = []
    for fg, bg, minimum in pairs:
        dark, light = sorted([luminance(tokens[fg]), luminance(tokens[bg])])
        ratio = (light + .05) / (dark + .05)
        assert ratio >= minimum, (fg, bg, ratio)
        ratios.append({"foreground": fg, "background": bg, "ratio": round(ratio, 2)})
    return ratios


def verify_overlays(browser, url, out):
    results = []
    contrast = {}
    for width, height in [(320, 780), (390, 844), (430, 932), (1440, 900)]:
        ctx = browser.new_context(viewport={"width": width, "height": height})
        page = ctx.new_page()
        page.goto(url + "#/product/pubg")
        theme = page.get_by_role("button", name="المظهر الداكن")
        menu = page.get_by_role("button", name="القائمة", exact=True)
        dialog = page.get_by_role("dialog")
        close = dialog.get_by_role("button", name="إغلاق")
        for dark in (False, True):
            if dark:
                theme.click()
            if width == 390:
                contrast["dark" if dark else "light"] = verify_contrast(page)
            menu.click()
            expect(dialog).to_be_visible()
            expect(close).to_be_focused()
            assert page.evaluate("getComputedStyle(document.documentElement).overflow === 'hidden'")
            page.keyboard.press("Shift+Tab")
            expect(dialog.get_by_role("button", name="حفظ العرض")).to_be_focused()
            page.keyboard.press("Tab")
            expect(close).to_be_focused()
            if width in (390, 1440):
                page.screenshot(path=out / f"{width}-drawer-{'dark' if dark else 'light'}.png")
            page.keyboard.press("Escape")
            expect(dialog).not_to_be_visible()
            expect(menu).to_be_focused()
            assert page.evaluate("getComputedStyle(document.documentElement).overflow !== 'hidden'")
        menu.click()
        dialog.get_by_label("اتجاه العرض").select_option("ltr")
        dialog.get_by_label("عملة العرض").select_option("USD")
        dialog.get_by_role("button", name="حفظ العرض").click()
        expect(page.locator("html")).to_have_attribute("dir", "ltr")
        expect(menu).to_be_focused()
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        assert "USD" in page.locator(".packages .price").first.inner_text()
        page.reload()
        expect(page.locator("html")).to_have_attribute("dir", "ltr")
        assert "USD" in page.locator(".packages .price").first.inner_text()
        page.locator('input[value="pubg-1"]').check()
        review = page.get_by_role("button", name="راجع الباقة")
        review.click()
        expect(dialog.get_by_text("السعر التجريبي")).to_be_visible()
        bounds = dialog.bounding_box()
        if width < 650:
            assert abs(bounds["y"] + bounds["height"] - height) <= 1
        else:
            assert abs(bounds["y"] + bounds["height"] / 2 - height / 2) <= 1
        if width in (390, 1440):
            page.screenshot(path=out / f"{width}-review.png")
        # A longer Arabic name must wrap inside the dialog at narrow widths.
        dialog.locator("h3").evaluate("(el) => el.textContent = 'باقة شحن الألعاب والاشتراكات الرقمية للاستخدام التجريبي داخل المتجر '.repeat(5)")
        assert dialog.evaluate("el => el.scrollWidth <= el.clientWidth")
        page.mouse.click(width - 2, 2)
        expect(dialog).not_to_be_visible()
        expect(review).to_be_focused()
        results.append({"width": width, "themes": 2, "rtlAndLtr": True, "focusAndDismiss": True, "longArabic": True})
        ctx.close()
    return {"screens": results, "contrast": contrast}


def verify_loading_and_retry(browser, url):
    ctx = browser.new_context()
    page = ctx.new_page()
    fixture = "**/fixtures/demo-data.json"
    def fail_first(route):
        expect(page.get_by_text("جارٍ تحميل المتجر التجريبي…")).to_be_visible()
        route.abort()
    page.route(fixture, fail_first, times=1)
    page.goto(url)
    expect(page.get_by_role("heading", name="تعذّر تحميل المتجر التجريبي.")).to_be_visible()
    page.get_by_role("button", name="إعادة المحاولة").click()
    expect(page.locator(".hero")).to_be_visible()
    expect(page.locator("main")).to_be_focused()
    # Keep the document and modules available while the fixture simulates an offline load.
    page.route(fixture, lambda route: (
        page.evaluate("Object.defineProperty(navigator, 'onLine', {value: false})"), route.abort()
    ), times=1)
    page.reload()
    expect(page.get_by_role("heading", name="الإنترنت غير متاح الآن.")).to_be_visible()
    ctx.close()
    return "loading/fetch error/retry/offline message"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:8765/docs/storefront/design-system/")
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path="/usr/bin/chromium")
        report = {"layout": verify_layout(browser, args.url, args.out),
                  "flow": verify_flows(browser, args.url, args.out),
                  "overlays": verify_overlays(browser, args.url, args.out),
                  "loading": verify_loading_and_retry(browser, args.url)}
        browser.close()
    (args.out / "report.json").write_text(json.dumps(report, indent=2))
    print(json.dumps(report, indent=2))
