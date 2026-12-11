"""Independent visual QA: local checked-out assets, no live services."""
import json
import hashlib
import functools
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
OUT = ROOT / "storefront-qa-output"
OUT.mkdir(exist_ok=True)
manifest = json.loads((HERE / "deployment-integrity.json").read_text(encoding="utf-8"))
for item in manifest["files"]:
    if item["path"].endswith("concepts.html"):
        # Candidate source is the immutable checked-out commit, not the old deployed HTML.
        continue
    raw = (ROOT / item["path"]).read_bytes()
    assert len(raw) == item["bytes"] and hashlib.sha1(raw).hexdigest() == item["sha1"], item["path"]
handler = functools.partial(SimpleHTTPRequestHandler, directory=str(ROOT))
report = []
with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    origin = f"http://127.0.0.1:{server.server_port}"
    url = origin + "/docs/storefront/concepts/concepts.html"
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            for w,h in [(320,780),(360,800),(390,844),(430,932),(768,1024),(1440,900)]:
                ctx = browser.new_context(viewport={"width":w,"height":h}, locale="ar", reduced_motion="reduce", service_workers="block")
                ctx.route("**/*", lambda route: route.continue_() if route.request.url.startswith(origin + "/") and route.request.method in ("GET","HEAD") else route.abort())
                page = ctx.new_page()
                errors = []
                page.on("pageerror", lambda e: errors.append(str(e)))
                row = {"width":w, "height":h, "modes":{}, "pass":False}
                try:
                    assert page.goto(url, wait_until="domcontentloaded").ok
                    for mode in "abcd":
                        page.locator(f"[data-mode={mode}]").click()
                        geometry = page.evaluate("({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,controls:[...document.querySelectorAll('.hero-controls button')].map(e=>[e.getBoundingClientRect().width,e.getBoundingClientRect().height])})")
                        row["modes"][mode] = geometry
                        assert geometry["scroll"] <= geometry["client"]+1, geometry
                        assert all(min(x)>=43.5 for x in geometry["controls"]), geometry
                    assert page.locator(".product").count()==11
                    assert page.locator("[data-copy=EXPIRED]").is_disabled()
                    assert page.locator("[data-pause]").is_disabled()
                    page.locator("[data-slide='1']").click()
                    assert page.locator("[data-slide='1']").get_attribute("aria-pressed")=="true"
                    page.evaluate("""async()=>{document.querySelectorAll('img').forEach(i=>i.loading='eager');await Promise.all([...document.images].map(i=>i.decode()));await document.fonts.ready}""")
                    row["images"]=page.evaluate("[...document.images].map(i=>({path:new URL(i.src).pathname,w:i.naturalWidth,h:i.naturalHeight}))")
                    assert len(row["images"])==13 and all(i["w"]>1 and i["h"]>1 for i in row["images"]),row["images"]
                    assert page.evaluate("[...document.fonts].some(f=>f.family.replace(/[\"']/g,'')==='Cairo'&&f.status==='loaded')")
                    measure=page.evaluate("""()=>{const p=document.querySelector('.hero-content p'),c=document.querySelector('.hero-content'),r=p.getBoundingClientRect(),cr=c.getBoundingClientRect();return {width:r.width,available:cr.width,height:r.height,lineHeight:parseFloat(getComputedStyle(p).lineHeight)}}""")
                    row["heroText"]=measure
                    assert measure["width"] >= min(200,measure["available"]-2) and measure["height"]/measure["lineHeight"] <= 3.1,measure
                    page.evaluate("window.scrollTo(0,0)")
                    if w in (390,1440): page.screenshot(path=str(OUT/f"{w}-light.png"),full_page=True)
                    page.locator("#theme").click()
                    assert "dark" in page.locator("body").get_attribute("class").split()
                    page.evaluate("window.scrollTo(0,0)")
                    if w in (390,1440): page.screenshot(path=str(OUT/f"{w}-dark.png"),full_page=True)
                    page.locator("#theme").click()
                    assert "dark" not in page.locator("body").get_attribute("class").split()
                    page.locator("[data-copy=DEMO10]").click()
                    assert page.locator("#toast").is_visible()
                    assert not errors,errors
                    row["pass"]=True
                except Exception as e:
                    row["error"]=str(e)[:1000]
                    page.screenshot(path=str(OUT/f"{w}-failure.png"),full_page=True)
                finally:
                    row["pageErrors"]=errors
                    report.append(row)
                    ctx.close()
            browser.close()
    finally:
        server.shutdown()
        thread.join()
(OUT/"report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
print(json.dumps(report,ensure_ascii=False))
raise SystemExit(0 if len(report)==6 and all(x["pass"] for x in report) else 1)
