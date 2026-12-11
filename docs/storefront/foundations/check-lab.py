"""Local isolated S02 lab checks; no external traffic or orders."""
import functools,json,threading
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
OUT=ROOT/"storefront-lab-output"
OUT.mkdir(exist_ok=True)
rows=[]
with ThreadingHTTPServer(("127.0.0.1",0),functools.partial(SimpleHTTPRequestHandler,directory=str(ROOT))) as server:
    th=threading.Thread(target=server.serve_forever,daemon=True);th.start()
    origin=f"http://127.0.0.1:{server.server_port}"
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch()
            for w,h in [(320,780),(390,844),(768,1024),(1440,900)]:
                ctx=browser.new_context(viewport={"width":w,"height":h},reduced_motion="reduce",service_workers="block")
                ctx.route("**/*",lambda r:r.continue_() if r.request.url.startswith(origin+"/") and r.request.method=="GET" else r.abort())
                page=ctx.new_page();errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
                row={"width":w,"pass":False}
                try:
                    assert page.goto(origin+"/docs/storefront/foundations/lab.html").ok
                    page.wait_for_selector("#discover-lab[data-ready=true]")
                    page.evaluate("Promise.all([...document.images].map(i=>i.decode()))")
                    for theme in ("light","dark"):
                        if theme=="dark":page.locator("#theme").click()
                        for direction in ("rtl","ltr"):
                            if direction=="ltr":page.locator("#dir").click()
                            assert page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth+1")
                            assert page.evaluate("[...document.querySelectorAll('button,input')].filter(x=>x.getBoundingClientRect().width>0).every(x=>x.getBoundingClientRect().height>=43.5&&x.getBoundingClientRect().width>=43.5)")
                            if w in (390,1440): page.screenshot(path=str(OUT/f"{w}-{theme}-{direction}.png"),full_page=True)
                            if direction=="ltr":page.locator("#dir").click()
                    page.locator("#demo-form button").click();assert page.locator("#player-error").is_visible()
                    page.locator("#player").fill("12345678");page.locator("#demo-form button").click();assert not page.locator("#player-error").is_visible()
                    page.locator("#open").click();assert page.locator("#details").is_visible()
                    page.keyboard.press("Escape");assert not page.locator("#details").is_visible()
                    assert page.locator("#open").evaluate("e=>e===document.activeElement")
                    page.locator("#tab-available").focus();page.keyboard.press("End");assert page.locator("#tab-error").get_attribute("aria-selected")=="true"
                    page.locator("#retry").click();assert page.locator("#tab-available").get_attribute("aria-selected")=="true"
                    page.locator("#loading").click();assert page.locator("#loading").is_disabled()
                    page.wait_for_function("!document.querySelector('#loading').disabled")
                    assert page.locator("[data-select=pubg]").is_enabled()
                    assert page.locator(".product button:disabled").count()==1
                    assert page.locator("input[name=pack][value='4400']").is_disabled()
                    page.locator("#coupon-input").fill("DEMO10");page.locator("#coupon-form button").click();assert "الحد الأدنى" in page.locator("#coupon-result").inner_text()
                    page.locator("input[name=pack][value='2200']").check();assert page.locator("#pack-total").inner_text()=="2,200"
                    page.locator("#coupon-form button").click();assert "220" in page.locator("#coupon-result").inner_text()
                    page.locator("#coupon-input").fill("EXPIRED");page.locator("#coupon-form button").click();assert "منتهي" in page.locator("#coupon-result").inner_text()
                    page.locator("#coupon-input").fill("BAD");page.locator("#coupon-form button").click();assert "غير صالح" in page.locator("#coupon-result").inner_text()
                    page.locator("#copy-code").click();assert page.locator("#toast").is_visible()
                    page.locator("#wallet-info").click();assert page.locator("#wallet-message").is_visible()
                    assert page.locator("input[name=payment][value=card]").is_disabled()
                    page.locator("input[name=payment][value=manual]").check();assert "التحويل" in page.locator("#payment-result").inner_text()
                    page.locator("#show-skeleton").click();assert page.locator("#feedback-box").get_attribute("aria-busy")=="true"
                    page.locator("#show-offline").click();assert "لا يوجد اتصال" in page.locator("#feedback-box").inner_text()
                    page.locator("#show-ready").click();assert page.locator("#feedback-box").get_attribute("aria-busy")=="false"
                    page.locator("#catalog-search").fill("PUBG");assert page.locator(".catalog-card").count()==1
                    page.locator("[data-favorite=pubg]").click();assert page.locator("[data-favorite=pubg]").get_attribute("aria-pressed")=="true"
                    page.locator("#search-clear").click();page.locator("#catalog-search").fill("not-found-demo");assert "لا توجد نتائج" in page.locator("#catalog-status").inner_text()
                    page.locator("#search-clear").click();page.locator("#filter-open").click();page.locator("#filter-type").select_option("code");page.locator("#filter-apply").click();assert all("كود رقمي" in x for x in page.locator(".catalog-card").all_inner_texts())
                    page.locator("#filter-open").click();page.locator("#filter-reset").click();page.locator("#filter-apply").click()
                    page.locator("#drawer-open").click();assert page.locator("#drawer-lab").is_visible();page.keyboard.press("Escape");assert not page.locator("#drawer-lab").is_visible()
                    page.locator("#drawer-open").click();page.locator("#currency-open").click();assert page.locator("input[name=currency][value=USD]").is_disabled();page.keyboard.press("Escape")
                    page.locator("#notify-open").click();assert page.locator("#notice-count").inner_text()=="2"
                    page.locator("#notice-read").click();assert page.locator("#notice-count").inner_text()=="0";page.locator("#notice-clear").click();assert "لا إشعارات" in page.locator("#notice-list").inner_text();page.keyboard.press("Escape")
                    page.locator("#cart-add").click();assert page.locator("#cart-subtotal").inner_text()=="450"
                    page.locator("[data-plus]").click();assert page.locator("#cart-total").inner_text()=="900"
                    for _ in range(3):page.locator("[data-plus]").click()
                    assert page.locator("[data-plus]").is_disabled();page.locator("#cart-coupon").click();assert page.locator("#cart-discount").inner_text()=="225" and page.locator("#cart-total").inner_text()=="2,025"
                    page.locator("#cart-review").click();assert page.locator("#content-lab").is_visible();page.keyboard.press("Escape")
                    page.locator("[data-remove]").click();assert page.locator("#cart-review").is_disabled()
                    if page.locator("#expire-offer").is_enabled():page.locator("#expire-offer").click()
                    assert page.locator("#offer-timer").inner_text()=="00:00" and "2,200" in page.locator("#offer-price").inner_text()
                    page.locator("#article-all").click();assert page.locator("[data-article]").count()==3
                    page.locator("[data-article]").first.click();assert page.locator("#content-lab").is_visible();page.keyboard.press("Escape")
                    assert page.locator("#review-list .content-card").count()==3
                    page.locator(".nav-demo [data-target=wallet]").click();assert page.locator(".nav-demo [data-target=wallet]").get_attribute("aria-current")=="page"
                    assert not errors,errors
                    row["pass"]=True
                except Exception as e:row["error"]=str(e)[:900]
                finally:
                    row["pageErrors"]=errors;rows.append(row);ctx.close()
            browser.close()
    finally:server.shutdown();th.join()
(OUT/"report.json").write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding="utf-8")
print(json.dumps(rows,ensure_ascii=False))
raise SystemExit(0 if len(rows)==4 and all(r["pass"] for r in rows) else 1)
