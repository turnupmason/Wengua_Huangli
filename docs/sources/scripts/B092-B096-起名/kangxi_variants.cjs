/**
 * 选康熙笔画算法用：四种算法与三书已录笔画（B095 字库、B094 字库、B092 例字）逐字比对，打印一致数。
 * 用法（仓库根目录，先跑过 build_zi.cjs）：node docs/sources/scripts/B092-B096-起名/kangxi_variants.cjs <Unihan 解压目录>
 * A 部首本字＋余画（余画 0 取实写）；B 实写为主、可还原偏旁才还原；C 两者取大（余画 0 取实写）；D 可还原部首取大、其余部首＋余画。
 * 2026-12-07 结果：A 1568、B 1564、C 1580、D 1567（共 1672）→ build_zi.cjs 用 C。
 */
const fs=require('fs'),path=require('path');
const dir=process.argv[2]; const U=new Map();
for(const f of fs.readdirSync(dir).filter(x=>x.endsWith('.txt')))for(const l of fs.readFileSync(path.join(dir,f),'utf8').split('\n')){if(!l.startsWith('U+'))continue;const[cp,k,v]=l.split('\t');if(!['kRSUnicode','kTotalStrokes'].includes(k))continue;const ch=String.fromCodePoint(parseInt(cp.slice(2),16));if(!U.has(ch))U.set(ch,{});U.get(ch)[k]=v.trim();}
const R=[[1,6,1],[7,29,2],[30,60,3],[61,94,4],[95,117,5],[118,146,6],[147,166,7],[167,175,8],[176,186,9],[187,194,10],[195,200,11],[201,204,12],[205,208,13],[209,210,14],[211,211,15],[212,213,16],[214,214,17]];
const rs=n=>R.find(([a,b])=>n>=a&&n<=b)[2];const RED=new Set([85,64,61,94,113,96,145,140,130,162,163,170]);
const NUM={一:1,二:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9,十:10};
const tot=(c,last)=>{const v=(U.get(c)?.kTotalStrokes??'').split(' ').filter(Boolean).map(Number);return v.length?(last?v[v.length-1]:v[0]):null};
const parts=c=>{const m=/^(\d+)('*)\.(-?\d+)/.exec((U.get(c)?.kRSUnicode??'').split(' ')[0]);return m?[Number(m[1]),Number(m[3])]:null};
const V={
 A:c=>{const p=parts(c);if(!p)return tot(c,1);return p[1]===0?tot(c,1):rs(p[0])+p[1]},
 B:c=>{const p=parts(c),t=tot(c,1);if(!p)return t;const r=rs(p[0])+p[1];return RED.has(p[0])&&p[1]>0&&r>t?r:t},
 C:c=>{const p=parts(c),t=tot(c,1);if(!p)return t;if(p[1]===0)return t;return Math.max(rs(p[0])+p[1],t)},
 D:c=>{const p=parts(c),t=tot(c,1);if(!p)return t;if(p[1]===0)return t;const r=rs(p[0])+p[1];return RED.has(p[0])?Math.max(r,t):r},
};
const zi=JSON.parse(fs.readFileSync('docs/sources/data/qiming-zi.json','utf8')).chars;const by=new Map(zi.map(e=>[e.z,e]));
const ck=JSON.parse(fs.readFileSync('docs/sources/data/qiming-zi-check.json','utf8'));
// 重建书中清单：same 的没有存，改从三书 JSON 读
const D=f=>JSON.parse(fs.readFileSync('docs/sources/data/'+f,'utf8'));const book=[];
const take=(s,z,n)=>{if(typeof z==='string'&&[...z].length===1&&Number.isInteger(n)&&n>0)book.push({s,z,n})};
for(const e of D('B095-zidian.json').entries)take('B095',e.字,e.笔画);for(const e of D('B094-zidian.json').entries)take('B094',e.字,e.笔画);for(const e of D('B092-zi-all.json').zi)for(const x of e.bihua_book??[])take('B092',e.zi,x.bihua);
for(const [k,f] of Object.entries(V)){let ok=0;for(const b of book){const e=by.get(b.z)??zi.find(x=>x.fan===b.z);if(!e)continue;const fans=e.fan_all?e.fan_all.map(x=>x.z):[e.fan];const vals=fans.map(t=>NUM[b.z]??f(t));if(vals.includes(b.n))ok++;}console.log(k,ok,'/',book.length)}
