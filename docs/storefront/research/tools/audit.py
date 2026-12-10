"""Read-only public storefront audit. Python + Playwright; no purchase or login."""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

PAGES = {
    'fast-home': 'https://fast2cards.com/',
    'fast-category': 'https://fast2cards.com/games/games',
    'fast-packages': 'https://fast2cards.com/games/pubg',
    'fast-product': 'https://fast2cards.com/product/itunes_10',
    'fast-login': 'https://fast2cards.com/account',
    'mega-home': 'https://megatec-center.com/',
    'mega-category': 'https://megatec-center.com/Section.php?S=1',
    'mega-packages': 'https://megatec-center.com/ServiceGroup.php?ID=11',
    'mega-login': 'https://megatec-center.com/Signin.php',
    'update-home': 'https://updatecard.net/',
}
SIZES = [(390, 844), (1440, 900)]
MEASURE = """() => {
  const rect = e => {const r=e.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}};
  const visible = e => {const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&!!e.getClientRects().length};
  const d=document.documentElement;
  return {viewport:{width:innerWidth,height:innerHeight},documentWidth:d.scrollWidth,
    overflow:d.scrollWidth>d.clientWidth+1, direction:getComputedStyle(d).direction,
    grids:[...document.querySelectorAll('main,main *,body > *')].filter(e=>visible(e)&&getComputedStyle(e).display==='grid').slice(0,30).map(e=>({columns:getComputedStyle(e).gridTemplateColumns,rect:rect(e)})),
    controls:[...document.querySelectorAll('button,a,[role=button],input')].filter(visible).slice(0,120).map(e=>({label:(e.getAttribute('aria-label')||e.getAttribute('title')||e.textContent||e.getAttribute('placeholder')||'').trim().slice(0,120),rect:rect(e)}))};
}"""

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--out', required=True, type=Path)
    p.add_argument('--self-test', action='store_true')
    p.add_argument('--chromium', default=None)
    p.add_argument('--page', choices=list(PAGES))
    a=p.parse_args(); a.out.mkdir(parents=True,exist_ok=True)
    targets={'synthetic':None} if a.self_test else ({a.page:PAGES[a.page]} if a.page else PAGES)
    results=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=a.chromium, headless=True)
        for name,url in targets.items():
            for w,h in SIZES:
                context=browser.new_context(viewport={'width':w,'height':h},locale='ar',reduced_motion='reduce',accept_downloads=False,service_workers='block')
                context.route('**/*',lambda route: route.continue_() if route.request.method in ('GET','HEAD','OPTIONS') else route.abort())
                page=context.new_page(); stem=f'{name}-{w}'
                entry={'page':name,'url':url,'requestedViewport':[w,h]}
                try:
                    if a.self_test:
                        page.set_content('<html dir="rtl"><style>body{margin:0}main{display:grid;grid-template-columns:repeat(2,1fr)}button{min-height:44px}</style><main><div><button aria-label="سلة المشتريات (0)">Cart</button></div><div>Demo</div></main></html>')
                    else:
                        response=page.goto(url,wait_until='domcontentloaded',timeout=20000)
                        entry['httpStatus']=response.status if response else None
                        entry['finalUrl']=page.url
                        if response is None or response.status>=400: raise RuntimeError('Unsuccessful page response')
                        page.wait_for_timeout(1500)
                    entry.update(page.evaluate(MEASURE)); entry['title']=page.title()
                    for full,suffix in [(False,'viewport'),(True,'full')]:
                        page.screenshot(path=str(a.out/f'{stem}-{suffix}.png'),full_page=full,timeout=15000,animations='disabled')
                    entry['capture']='ok'
                    if a.self_test:
                        assert entry['viewport']=={'width':w,'height':h} and not entry['overflow']
                        assert any('سلة المشتريات' in c['label'] for c in entry['controls'])
                        assert any(len(g['columns'].split())==2 for g in entry['grids'])
                        assert (a.out/f'{stem}-full.png').stat().st_size>0
                except Exception as exc:
                    entry['capture']='error'; entry['error']=str(exc)[:500]
                finally:
                    context.close()
                results.append(entry)
        browser.close()
    (a.out/'report.json').write_text(json.dumps({'synthetic':a.self_test,'results':results},ensure_ascii=False,indent=2),encoding='utf-8')
    print(f"{sum(r['capture']=='ok' for r in results)}/{len(results)} successful captures; report.json")
    return int(any(r['capture']!='ok' for r in results))

if __name__=='__main__':
    raise SystemExit(main())
