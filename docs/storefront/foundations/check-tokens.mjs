import fs from 'node:fs';
const t=JSON.parse(fs.readFileSync(new URL('./tokens.json',import.meta.url),'utf8'));
const pairs=[["text","page",4.5],["text","surface",4.5],["muted","surface",4.5],["primary","surface",4.5],["onPrimary","primary",4.5],["success","surface",4.5],["error","surface",4.5],["warning","surface",4.5],["controlBorder","surface",3],["focus","surface",3]];
const lum=x=>{const rgb=x.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722};
const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
const report=Object.entries(t.themes).flatMap(([theme,v])=>pairs.map(([fg,bg,min])=>({theme,fg,bg,min,ratio:Math.round(contrast(v[fg],v[bg])*100)/100,pass:contrast(v[fg],v[bg])>=min})));
console.log(JSON.stringify(report,null,2));if(report.some(x=>!x.pass)||t.layout.touchMin<44||t.motion.carouselIntervalMs<5000)process.exitCode=1;
