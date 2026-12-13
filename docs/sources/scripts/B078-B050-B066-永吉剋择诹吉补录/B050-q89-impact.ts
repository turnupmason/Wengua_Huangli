// B050 q89 候选影响天数实算（2026-12-01～2027-12-31）。用法：复制到 apps/huangli/.q89tmp/ 下，用 ./node_modules/.bin/vite-node .q89tmp/B050-q89-impact.ts 运行，跑完删除；结果写在 B050-q89 zhengli「一之二」。
import { judge, dayFacts } from '../server/yuxiaji';
const ZHI='子丑寅卯辰巳午未申酉戌亥';
const ZS='甲乙戊丙丁己庚辛戊壬癸己', GK='未戌辰寅午子酉申巳亥丑卯', TUFU='丑巳酉寅午戌卯未亥辰申子', YH='巳寅亥申';
const DN=[['庚子','庚午'],['癸丑','乙未'],['壬午','甲子'],['己酉','己卯'],['壬戌','甲辰'],['丙辰','丙戌'],['丁巳','丁亥'],['丙申','丙寅'],['辛未','辛丑'],['戊申','戊寅'],['辛卯','辛酉'],['癸酉','乙卯']];
const MUHU=['壬申','庚子','戊辰 戊申','庚戌 戊戌','丁亥 己巳','己未 己卯','乙未 庚申','辛酉','壬戌','丁巳','癸未 癸酉','乙丑'];
const DAMU=['乙未','丙戌','辛丑','壬辰'], SIFEI=[['庚申','辛酉'],['壬子','癸亥'],['甲寅','乙卯'],['丙午','丁巳']];
const BZ:Record<string,string>={子:'癸酉',丑:'甲戌',寅:'丁亥',卯:'甲子',辰:'乙丑',巳:'甲寅',午:'丁卯',未:'甲辰',申:'己巳',酉:'甲午',戌:'丁未',亥:'甲申'};
type R={ji?:boolean,down?:boolean,ti?:boolean};
const P:Record<string,(f:any)=>R>={
 pochou:(f)=>{const m=f.monthNo-1,k=ZHI.indexOf(f.monthZhi);return {ji:f.jianchu==='收'||'辰未戌丑'[Math.floor(m/3)]===f.zhi||DN[m].includes(f.ganzhi)||f.jianchu==='建'||TUFU[m]===f.zhi||BZ[f.yearZhi]===f.ganzhi, down:['乙未','癸未','戊午'].includes(f.ganzhi)};},
 gaizang:(f)=>{const m=f.monthNo-1;return {ji:f.jianchu==='收'||'巳亥'.includes(f.zhi)||'辰未戌丑'[Math.floor(m/3)]===f.zhi||ZS[m]===f.gan||TUFU[m]===f.zhi||DN[m].includes(f.ganzhi)||BZ[f.yearZhi]===f.ganzhi,
   down:ZHI[(ZHI.indexOf(f.monthZhi)+2)%12]===f.zhi||['乙未','癸未','戊午'].includes(f.ganzhi)||SIFEI[Math.floor(m/3)].includes(f.ganzhi), ti:[1,3,5,6,7,9].includes(Math.abs(f.lunarMonth))};},
 shoumu:(f)=>{const m=f.monthNo-1;return {ji:MUHU[m].split(' ').includes(f.ganzhi)||'辰未戌丑'[Math.floor(m/3)]===f.zhi||'巳亥'.includes(f.zhi)||DAMU[Math.floor(m/3)]===f.ganzhi||BZ[f.yearZhi]===f.ganzhi};},
 chuling:(f)=>{const m=f.monthNo-1;return {ji:m%3===2&&f.zhi==='丑', down:'巳亥'.includes(f.zhi)||'辰未戌丑'[Math.floor(m/3)]===f.zhi||ZS[m]===f.gan, ti:GK[m]===f.zhi||f.zhi==='辰'};},
 chengfu:(f)=>{const m=f.monthNo-1;return {ti:'巳亥'.includes(f.zhi)||'辰未戌丑'[Math.floor(m/3)]===f.zhi||ZS[m]===f.gan||GK[m]===f.zhi};},
 jisi:(f)=>{const m=f.monthNo-1;return {ji:ZHI[(ZHI.indexOf(f.monthZhi)+2)%12]===f.zhi||YH[m%4]===f.zhi};},
 xietu:(f)=>{const m=f.monthNo-1;return {ji:(m%3===2&&f.zhi==='丑')||BZ[f.yearZhi]===f.ganzhi, down:'戌辰亥巳子午丑未寅申卯酉'[m]===f.zhi||'巳亥'.includes(f.zhi)||'辰未戌丑'[Math.floor(m/3)]===f.zhi||ZS[m]===f.gan,
   ti:f.zhi==='寅'||ZHI[(ZHI.indexOf(f.monthZhi)+2)%12]===f.zhi||YH[m%4]===f.zhi||'收开'.includes(f.jianchu)};},
};
const QL:Record<string,string>={寅:'子',申:'子',卯:'寅',酉:'寅',辰:'辰',戌:'辰',巳:'午',亥:'午',午:'申',子:'申',未:'戌',丑:'戌'};
const bhzq=(f:any)=>{const q=ZHI.indexOf(QL[f.monthZhi]);return ZHI[(q+6)%12]===f.zhi||ZHI[(q+3)%12]===f.zhi;};
const ss=(f:any)=>'辰未戌丑'[Math.floor((f.monthNo-1)/3)]===f.zhi;
P.rulian=(f)=>({down:ss(f),ti:bhzq(f)});
P.chubin=(f)=>({ji:BZ[f.yearZhi]===f.ganzhi,down:ss(f),ti:bhzq(f)});
P.anzang=(f)=>{const m=f.monthNo-1;return {ji:ss(f)||[['乙卯'],['丙午'],['庚申'],['辛酉']][Math.floor(m/3)].includes(f.ganzhi)||BZ[f.yearZhi]===f.ganzhi,down:f.jianchu==='开'||f.lunarDay===17||'丑戌未辰'[m%4]===f.zhi};};
const out:any={};
for(const id of Object.keys(P)){const c={days:0,ji:0,jiYi:0,down:0,downYi:0,ti:0,tiYi:0,levels:{} as any};
 let d=new Date(Date.UTC(2026,11,1));const end=Date.UTC(2027,11,31);
 while(d.getTime()<=end){const ds=d.toISOString().slice(0,10);const f=dayFacts(ds);const j=judge(id as any,ds,undefined,f);c.days++;
  const now=j.ji.length>0||j.level==='凶'||j.level==='大凶';const yi=!now&&(j.level==='上吉'||j.level==='次吉'||j.level==='吉');
  c.levels[j.level]=(c.levels[j.level]||0)+1;
  if(!now){const r=P[id](f); if(r.ji){c.ji++;if(yi)c.jiYi++;} else if(r.down){c.down++;if(yi)c.downYi++;} else if(r.ti){c.ti++;if(yi)c.tiYi++;}}
  d=new Date(d.getTime()+86400000);}
 out[id]=c;}
console.log(JSON.stringify(out,null,0));
