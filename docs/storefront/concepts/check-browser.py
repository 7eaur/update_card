"""Real-browser test of the isolated preview only. Requires playwright and Chromium."""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

def run(url, out, chromium):
    results=[]
    out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=chromium,headless=True)
        for width,height in [(320,780),(360,800),(390,844),(430,932),(768,1024),(1440,900)]:
            context=browser.new_context(viewport={"width":width,"height":height},locale="ar",reduced_motion="reduce")
            page=context.new_page()
            errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            try:
                response=page.goto(url,wait_until="domcontentloaded",timeout=25000)
                assert response and response.ok
                page.locator("[data-mode=d]").click()
                assert page.locator(".product").count()==11
                assert page.locator(".hero [data-pause]").is_disabled()
                page.locator("[data-slide='1']").click()
                assert page.locator("[data-slide='1']").get_attribute("aria-pressed")=="true"
                page.locator("#theme").click()
                assert "dark" in page.locator("body").get_attribute("class").split()
                page.screenshot(path=str(out/f"{width}-dark.png"),full_page=True)
                page.locator("#theme").click()
                assert "dark" not in page.locator("body").get_attribute("class").split()
                assert page.locator("[data-copy=EXPIRED]").is_disabled()
                page.locator("[data-copy=DEMO10]").click()
                assert page.locator("#toast").is_visible()
                for mode in "abcd":
                    page.locator(f"[data-mode={mode}]").click()
                    assert page.locator("[data-mode][aria-pressed=true]").count()==1
                    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
                page.locator(".product").last.scroll_into_view_if_needed()
                page.evaluate("Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))")
                images=page.evaluate("[...document.images].map(i=>({src:i.getAttribute('src'),width:i.naturalWidth}))")
                assert all(i["width"]>0 for i in images), images
                page.evaluate("document.fonts.ready")
                assert page.evaluate("document.fonts.check('14px Cairo')")
                page.screenshot(path=str(out/f"{width}-light.png"),full_page=True)
                assert not errors,errors
                results.append({"width":width,"result":"pass","images":images})
            except Exception as exc:
                results.append({"width":width,"result":"fail","error":str(exc)[:500],"pageErrors":errors})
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
