"""Real-browser test of the isolated preview only. Requires playwright and Chromium."""
import argparse
import json
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

def selected_slide(page):
    return page.locator("[data-slide][aria-pressed=true]")


def swipe(client, start, end):
    for event, points in [
        ("touchStart", [start]), ("touchMove", [end]), ("touchEnd", [])
    ]:
        client.send("Input.dispatchTouchEvent", {
            "type": event, "touchPoints": [{"x": x, "y": y} for x, y in points]
        })


def run(url, out, chromium):
    results=[]
    out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=chromium,headless=True)
        for width,height in [(320,780),(360,800),(375,812),(390,844),(414,896),(430,932),(768,1024),(1280,900),(1440,900)]:
            context=browser.new_context(viewport={"width":width,"height":height},locale="ar",reduced_motion="reduce",
                                        permissions=["clipboard-read","clipboard-write"])
            page=context.new_page()
            errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            try:
                response=page.goto(url,wait_until="domcontentloaded",timeout=25000)
                assert response and response.ok
                page.locator("[data-mode=d]").click()
                assert page.locator(".product").count()==11
                assert page.locator(".hero [data-pause]").is_disabled()
                assert page.locator(".hero-content").evaluate("(el) => getComputedStyle(el).animationName") == "none"
                for index in (1, 2, 0):
                    page.locator(f"[data-slide='{index}']").click()
                    expect(selected_slide(page)).to_have_attribute("data-slide", str(index))
                    assert page.locator(".hero-visual").evaluate("async (img) => { await img.decode(); return img.naturalWidth > 0; }")
                font_count = page.evaluate("""async () => {
                    const faces = await document.fonts.load('14px Cairo', 'عالمك الرقمي');
                    return faces.filter(face => face.family === 'Cairo' && face.status === 'loaded').length;
                }""")
                assert font_count, "Cairo did not load"
                page.locator("#theme").click()
                assert "dark" in page.locator("body").get_attribute("class").split()
                page.evaluate("window.scrollTo(0, 0)")
                page.screenshot(path=str(out/f"{width}-dark.png"),full_page=True)
                page.locator("#theme").click()
                assert "dark" not in page.locator("body").get_attribute("class").split()
                assert page.locator("[data-copy=EXPIRED]").is_disabled()
                page.locator("[data-copy=DEMO10]").click()
                expect(page.locator("#toast")).to_have_text("تم نسخ الكوبون التجريبي")
                assert page.evaluate("navigator.clipboard.readText()") == "DEMO10"
                for mode in "abcd":
                    page.locator(f"[data-mode={mode}]").click()
                    assert page.locator("[data-mode][aria-pressed=true]").count()==1
                    document_width = page.evaluate("document.documentElement.scrollWidth")
                    assert document_width == width, f"{mode}: document width {document_width} != {width}"
                page.locator(".product").last.scroll_into_view_if_needed()
                page.evaluate("Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))")
                images=page.evaluate("[...document.images].map(i=>({src:i.getAttribute('src'),width:i.naturalWidth}))")
                assert all(i["width"]>0 for i in images), images
                expect(page.locator("#toast")).to_be_hidden()
                page.evaluate("window.scrollTo(0, 0)")
                page.screenshot(path=str(out/f"{width}-viewport.png"))
                page.screenshot(path=str(out/f"{width}-light.png"),full_page=True)
                assert not errors,errors
                results.append({"width":width,"result":"pass","cairoLoaded":True,"images":images})
            except Exception as exc:
                results.append({"width":width,"result":"fail","error":str(exc)[:500],"pageErrors":errors})
            finally:
                context.close()
        context=browser.new_context(viewport={"width":390,"height":844}, has_touch=True, reduced_motion="reduce")
        page=context.new_page()
        try:
            page.goto(url,wait_until="domcontentloaded",timeout=25000)
            hero = page.locator(".hero").bounding_box()
            assert hero, "Campaign banner is missing"
            client = context.new_cdp_session(page)
            x, y = round(hero["x"] + 120), round(hero["y"] + 30)
            swipe(client, (x, y), (x + 85, y))
            expect(selected_slide(page)).to_have_attribute("data-slide", "1")
            swipe(client, (x, y), (x - 85, y))
            expect(selected_slide(page)).to_have_attribute("data-slide", "0")
            swipe(client, (x, y + 80), (x + 5, y + 16))
            expect(selected_slide(page)).to_have_attribute("data-slide", "0")
            results.append({"motion":"touch swipe","result":"pass"})
        except Exception as exc:
            results.append({"motion":"touch swipe","result":"fail","error":str(exc)[:500]})
        finally:
            context.close()

        context=browser.new_context(viewport={"width":390,"height":844},reduced_motion="no-preference")
        page=context.new_page()
        try:
            page.goto(url,wait_until="domcontentloaded",timeout=25000)
            page.locator(".hero").scroll_into_view_if_needed()
            page.mouse.move(1,1)
            page.wait_for_function("document.querySelector('[data-slide=\\\"1\\\"]').getAttribute('aria-pressed')==='true'",timeout=10000)
            page.locator("[data-pause]").click()
            selected=page.locator("[data-slide][aria-pressed=true]").get_attribute("data-slide")
            page.locator("[data-pause]").blur()
            page.mouse.move(1,1)
            page.wait_for_timeout(7000)
            assert page.locator("[data-slide][aria-pressed=true]").get_attribute("data-slide")==selected
            results.append({"motion":"auto/pause","result":"pass"})
        except Exception as exc:
            results.append({"motion":"auto/pause","result":"fail","error":str(exc)[:500]})
        finally:
            context.close()
            browser.close()
    (out/"report.json").write_text(json.dumps(results,ensure_ascii=False,indent=2))
    return 1 if any(r["result"]!="pass" for r in results) else 0

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--url",default="https://update-card-storefront-preview.vercel.app/")
    p.add_argument("--out",type=Path,required=True)
    p.add_argument("--chromium",default=None)
    a=p.parse_args()
    raise SystemExit(run(a.url,a.out,a.chromium))
