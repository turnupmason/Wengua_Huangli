// 用法：node B050-s2-geju-ljs.cjs <repo根> <输出 ljs.json>（lunar-javascript 1.7.7 逐日吉神 2000–2039，供 B050-s2-geju-build.py 独立核对）
const {Solar}=require(require('path').resolve(process.argv[2]||'.','apps/huangli/node_modules/lunar-javascript'));
const want=['天德','天德合','月德','月德合','月恩','益后','续世','母仓','天赦','驿马','六合','三合','天后'];
const seen={};const days={};
let s=Solar.fromYmd(2000,1,1);
for(let i=0;i<365*40;i++){const l=s.getLunar();const m=l.getMonthZhiExact(),gz=l.getDayInGanZhiExact();
 const js=l.getDayJiShen(); const k=m+'|'+gz; days[k]=(days[k]||0)+1;
 for(const n of js) if(want.includes(n)){ (seen[n]=seen[n]||{}); seen[n][k]=(seen[n][k]||0)+1; }
 s=s.next(1);}
const out={};for(const n in seen){out[n]={};for(const k in seen[n]) if(seen[n][k]===days[k]) out[n][k]=1; else out[n][k]=seen[n][k]/days[k];}
require('fs').writeFileSync(process.argv[3]||'ljs.json',JSON.stringify(out));
console.log(Object.keys(out).map(n=>n+':'+Object.keys(out[n]).length).join(' '));
