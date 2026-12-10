import { readFileSync } from 'node:fs';
async function runChecks(html) {
  const js=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  function makeNode(dataset={}) {
    const n={dataset,attrs:{},events:{},hidden:false,disabled:false,textContent:'',innerHTML:'',className:'',offsetWidth:100,setAttribute(k,v){this.attrs[k]=String(v)},addEventListener(k,v){this.events[k]=v},contains(){return false}};
    n.classList={add(k){if(!n.className.split(' ').includes(k))n.className+=' '+k},remove(k){n.className=n.className.split(' ').filter(x=>x!==k).join(' ')},toggle(k,v){if(v)this.add(k);else this.remove(k)}};
    return n;
  }
  const body=makeNode(),main=makeNode(),nav=makeNode(),theme=makeNode(),toast=makeNode(),timer=makeNode(),offerTitle=makeNode(),offerPrice=makeNode(),hero=makeNode(),content=makeNode(),img=makeNode(),pause=makeNode();
  const dots=[0,1,2].map(slide=>makeNode({slide:String(slide)}));const modes=['a','b','c','d'].map(mode=>makeNode({mode}));
  hero.querySelector=k=>({'.hero-content':content,'.hero-visual':img,'[data-pause]':pause}[k]);hero.querySelectorAll=()=>dots;
  const events={};const doc={body,hidden:false,querySelector:k=>({'.hero':hero,'.timer':timer,'[data-offer-title]':offerTitle,'[data-offer-price]':offerPrice}[k]),querySelectorAll:k=>k==='[data-mode]'?modes:[],getElementById:k=>({main,nav,theme,toast}[k]),addEventListener(k,v){events[k]=v}};
  const reduced={matches:false,events:{},addEventListener(k,v){this.events[k]=v}};
  let id=0,now=1000000,clipboard='',rejectClipboard=false;const intervals=new Map(),timeouts=new Map();let observer;
  class IO {constructor(cb){this.cb=cb;observer=this}observe(){} disconnect(){this.disconnected=true}}
  const runtime=new Function('document','matchMedia','setInterval','clearInterval','setTimeout','clearTimeout','IntersectionObserver','Date','navigator',js+'\nreturn {render,showSlide,countdownAt,updateCountdown,get state(){return {slide,paused,interval,currentMode,heroVisible,darkMode,demoDeadline}}};');
  const api=runtime(doc,()=>reduced,(cb,ms)=>{intervals.set(++id,{cb,ms});return id},i=>intervals.delete(i),(cb,ms)=>{timeouts.set(++id,{cb,ms});return id},i=>timeouts.delete(i),IO,{now:()=>now},{clipboard:{writeText:async x=>{if(rejectClipboard)throw Error('denied');clipboard=x}}});
  const results=[];const check=(name,ok)=>{results.push({name,pass:!!ok});if(!ok)throw Error(name)};
  check('default D / 11 product cards',api.state.currentMode==='d'&&(main.innerHTML.match(/class="product"/g)||[]).length===11);
  check('D sections / expired coupon disabled',['وصل حديثاً','كوبونات التوفير','آراء العملاء','دليلك الرقمي'].every(x=>main.innerHTML.includes(x))&&/data-copy="EXPIRED" disabled/.test(main.innerHTML));
  check('timer initially 24h',timer.textContent==='24:00:00');
  check('offscreen hero has no autoplay',api.state.interval===null);
  observer.cb([{isIntersecting:true}]);check('visible hero schedules 6500ms',intervals.get(api.state.interval)?.ms===6500);
  intervals.get(api.state.interval).cb();check('automatic next slide',api.state.slide===1&&dots[1].attrs['aria-pressed']==='true');
  dots[2].events.click();check('manual slide selection',api.state.slide===2&&img.src.includes('free-fire'));
  pause.events.click();check('pause clears interval',api.state.paused&&api.state.interval===null);
  pause.events.click();check('resume schedules interval',!api.state.paused&&intervals.has(api.state.interval));
  hero.events.focusin();check('keyboard focus pauses',api.state.interval===null);
  hero.events.focusout({relatedTarget:null});check('focusout resumes',api.state.interval!==null);
  hero.events.pointerenter({pointerType:'mouse'});check('hover pauses',api.state.interval===null);hero.events.pointerleave();check('hover exit resumes',api.state.interval!==null);
  hero.events.touchstart({touches:[{clientX:10,clientY:10}]});hero.events.touchend({changedTouches:[{clientX:85,clientY:180}]});check('vertical gesture does not change slide',api.state.slide===2);
  hero.events.touchstart({touches:[{clientX:10,clientY:10}]});hero.events.touchend({changedTouches:[{clientX:90,clientY:20}]});check('horizontal gesture advances and wraps',api.state.slide===0);
  doc.hidden=true;events.visibilitychange();check('hidden tab pauses',api.state.interval===null);doc.hidden=false;events.visibilitychange();
  reduced.matches=true;reduced.events.change();check('reduced motion disables auto and control',pause.disabled&&api.state.interval===null);dots[1].events.click();check('reduced motion allows manual slide',api.state.slide===1&&api.state.interval===null);reduced.matches=false;reduced.events.change();check('motion preference change resumes',!pause.disabled&&api.state.interval!==null);
  theme.events.click();check('dark mode',body.className.includes('dark')&&theme.attrs['aria-pressed']==='true');theme.events.click();check('light mode',!body.className.includes('dark'));
  const oldObserver=observer;for(const mode of ['a','b','c','d']){modes.find(x=>x.dataset.mode===mode).events.click();check('switch '+mode,api.state.currentMode===mode&&modes.filter(x=>x.attrs['aria-pressed']==='true').length===1)}check('old observer disconnected',oldObserver.disconnected===true);
  await main.events.click({target:{closest:()=>({disabled:false,dataset:{copy:'DEMO10'}})}});check('copy valid coupon',clipboard==='DEMO10'&&toast.textContent==='تم نسخ الكوبون التجريبي');
  await main.events.click({target:{closest:()=>({disabled:true,dataset:{copy:'EXPIRED'}})}});check('expired coupon ignored',clipboard==='DEMO10');
  rejectClipboard=true;await main.events.click({target:{closest:()=>({disabled:false,dataset:{copy:'DEMO500'}})}});check('clipboard fallback shows code',toast.textContent==='الكود: DEMO500');
  now+=1001;api.updateCountdown();check('countdown changes',timer.textContent==='23:59:59');now=api.state.demoDeadline;api.updateCountdown();check('expiry clears discount',timer.textContent==='00:00:00'&&offerTitle.textContent==='انتهى العرض التجريبي'&&offerPrice.textContent.includes('2,200'));now+=1000;check('countdown clamps at zero',api.countdownAt(now)==='00:00:00');
  return results;
}
const html=readFileSync(new URL('./concepts.html',import.meta.url),'utf8');
const results=await runChecks(html);
console.log(JSON.stringify({kind:'mocked-DOM logic test; not browser QA',results},null,2));
