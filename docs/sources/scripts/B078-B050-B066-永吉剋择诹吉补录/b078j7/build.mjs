// 生成 docs/sources/data/B078-j06-07.json（数据均为看图照录；飞遁两表以推算展开后逐行对照原书，不合处照原印覆盖）
import fs from 'fs';
import {STEMS, gen} from './feidun.mjs';
import {row as tsRow, COLS as TSCOLS} from './taisui.mjs';
import {T, M, G, Z} from './tables.mjs';
const OV = JSON.parse(fs.readFileSync(new URL('./overrides.json', import.meta.url)));
const add=(t)=>T.push(t);
// 本命禄马贵人飞遁例（插在卷七开头）
const pages={甲:'130',乙:'131',丙:'131–132',丁:'132–133',戊:'133–134',己:'134–135',庚:'135–136',辛:'136–137',壬:'137–138',癸:'138–139'};
const fd=[];
for (const s of G) {
  const ov = OV[s]||{}; const doubt=[];
  const rows = gen(s).map(r=>{ const p=ov[r[0]]; if(p){ doubt.push(`${r[0]} 行：原印「${p}」，按顺飞推算为「${r.slice(1).join('')}」`); return [r[0],...[...p]]; } return r; });
  if (s==='癸') doubt.push('表头阴贵人原印「己卯」，全表实按「乙卯」排出（书页142亦印乙卯），当为「乙卯」');
  const t={id:`j07-mingzhu-feidun-${s}`,juan:'七',book:pages[s],pdf:'66R–70L',title:`本命禄马贵人飞遁例：六${s}年生命（年月日时横推直看；该干支入中宫时各吉星所到宫）`,
   columns:['入中宫干支',...STEMS[s].map(([n,v])=>`${n}${v}`)],rows,
   notes:['原书每行列宫名，「、」为同上一格，此处已展开；表头原书从右往左依次 阴贵、阳贵、马、马、真命禄，行内宫名顺序相反（真命禄在前）',
     `自检：以顺飞（中乾兑艮离坎坤震巽，跨六十甲子连数）推算与原书逐行对照：${60-Object.keys(ov).length} 行合${Object.keys(ov).length?`，${Object.keys(ov).length} 行不合见 doubt`:''}`]};
  if (doubt.length) t.doubt=doubt;
  fd.push(t);
}
const items={甲:[['真禄','丙寅'],['阳贵','辛未'],['阴贵','丁丑'],['申子辰年马','丙寅'],['寅午戌年马','壬申']],乙:[['真禄','己卯'],['阳贵','甲申'],['阴贵','戊子'],['亥卯未年马','辛巳'],['巳酉丑年马','丁亥']],丙:[['真禄','癸巳'],['阳贵','丁酉'],['阴贵','己亥'],['申子辰年马','庚寅'],['寅午戌年马','丙申']],丁:[['真禄','丙午'],['阳贵','辛亥'],['阴贵','己酉'],['亥卯未年马','乙巳'],['巳酉丑年马','辛亥']],戊:[['真禄','丁巳'],['阳贵','乙丑'],['阴贵','己未'],['申子辰年马','甲寅'],['寅午戌年马','庚申']],己:[['真禄','庚午'],['阳贵','丙子'],['阴贵','壬申'],['亥卯未年马','己巳'],['巳酉丑年马','乙亥']],庚:[['真禄','甲申'],['阳贵','己丑'],['阴贵','癸未'],['申子辰年马','戊寅'],['寅午戌年马','甲申']],辛:[['真禄','丁酉'],['阳贵','庚寅'],['阴贵','甲午'],['亥卯未年马','癸巳'],['巳酉丑年马','己亥']],壬:[['真禄','辛亥'],['阳贵','癸卯'],['阴贵','乙巳'],['申子辰年马','壬寅'],['寅午戌年马','戊申']],癸:[['真禄','甲子'],['阳贵','丁巳'],['阴贵','乙卯'],['亥卯未年马','丁巳'],['巳酉丑年马','癸亥']]};
const tsr=[]; for(const s of G) for(const [n,v] of items[s]) tsr.push([`六${s}年`,n,v,...tsRow(s,v)]);
fd.push({id:'j07-taisui-lumagui',juan:'七',book:'139–142',pdf:'70L–72R',title:'太岁真禄马贵人定局（月建入中宫，冬至后顺飞、夏至后逆飞）',columns:['年干','星','干支',...TSCOLS],rows:tsr,
 notes:['14 栏：原书表头「正二三四五 夏至后 六七八九十十一 冬至后 十二」，即五月、十一月各分两栏（五月夏至后改逆飞、十一月冬至后改顺飞）；顺飞 中乾兑艮离坎坤震巽，逆飞 中巽震坤坎离艮兑乾','原书两驿马行中段相同处合排一列；此处分行展开','自检：50 行逐行与推算对照全合']});
// 卷六表之后、卷七其余表之前插入
const i7 = T.findIndex(t=>t.juan==='七');
T.splice(i7, 0, ...fd);
const out={source:'B078《崇正辟谬永吉通书》卷六–卷七（书页117–182，PDF 59L–92R；逐页看图照录；AI 整理，未经人工审定）',
 coverage:[{juan:'六',book:'117–128',pdf:'59L–65R',status:'表格及可排成表的口诀逐格录入完；辨伪论说概括见知识稿'},{juan:'七',book:'129–181',pdf:'65L–91L',status:'定局表逐格录入完（飞遁两表推算展开后逐行对照原书）；五行来历等论说概括见知识稿'},{juan:'—',book:'182',pdf:'92R',status:'空白页'}],
 tables:T};
const JZ=new Set([...Array(60)].map((_,i)=>G[i%10]+Z[i%12]));
for(const t of T){
  for(const r of t.rows) if(r.length!==t.columns.length) throw new Error(`${t.id} 行宽 ${r.length}≠${t.columns.length}: ${r.join('|')}`);
  if(t.columns.length===13 && t.columns.slice(1).join()===M.join() && t.rows.length===0) throw new Error(t.id);
}
// 干支合法性自检（j07-ri-lists）
const bad=[]; for(const r of T.find(t=>t.id==='j07-ri-lists').rows) for(const g of r[1].split(/\s+/)) for(let k=0;k<g.length;k+=2){const x=g.slice(k,k+2); if(!JZ.has(x)) bad.push(x);}
if(bad.length) throw new Error('非法干支 '+bad);
fs.writeFileSync(process.argv[2], JSON.stringify(out,null,1)+'\n'); console.log('tables',T.length);
