// 太岁真禄马贵人定局：月建入中宫，冬至后顺飞（中乾兑艮离坎坤震巽）、夏至后逆飞（中巽震坤坎离艮兑乾）
import {JZ} from './feidun.mjs';
const SH='中乾兑艮离坎坤震巽', NI='中巽震坤坎离艮兑乾';
const START={甲:2,己:2,乙:14,庚:14,丙:26,辛:26,丁:38,壬:38,戊:50,癸:50}; // 正月建 甲己丙寅…
export const COLS=['正','二','三','四','五','五(夏至后)','六','七','八','九','十','十一','十一(冬至后)','十二'];
const SLOTS=[[0,1],[1,1],[2,1],[3,1],[4,1],[4,0],[5,0],[6,0],[7,0],[8,0],[9,0],[10,0],[10,1],[11,1]];// [月序, 顺1/逆0]
export function row(stem,v){return SLOTS.map(([m,sh])=>{const c=(START[stem]+m)%60, d=((JZ.indexOf(v)-c)%60+60)%60%9;return (sh?SH:NI)[d];});}
if(process.argv[1].endsWith('taisui.mjs')){const [s,v,p]=process.argv.slice(2);const g=row(s,v).join('');console.log(s,v,g,p?(p===g?'OK':'DIFF printed '+p):'');}
