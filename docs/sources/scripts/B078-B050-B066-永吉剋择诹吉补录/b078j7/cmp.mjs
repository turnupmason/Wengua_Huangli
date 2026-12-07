// node cmp.mjs 丁 "甲子 坤坎兑、中|乙丑 ..."  —— 原书行（、=同上一格）与推算比对
import {gen} from './feidun.mjs';
const [s,txt]=process.argv.slice(2); const g=Object.fromEntries(gen(s).map(r=>[r[0],r.slice(1)]));
for(const row of txt.split('|')){const [c,p]=row.trim().split(/\s+/);const cells=[];for(const ch of p){cells.push(ch==='、'?cells[cells.length-1]:ch);}
 const exp=g[c]; if(cells.join('')!==exp.join('')) console.log('DIFF',c,'printed',cells.join(''),'gen',exp.join(''));}
console.log('checked');
