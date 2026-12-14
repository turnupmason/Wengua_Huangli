// Q92 雷兵时：造船修船逐日十二时辰，按事忌时加「五鼠遁见戊」后由非凶变凶的「日×时」数（日子等级另见 f6-run Q92，为 0）
import { DAYS } from '../lib-F6';
import { shichenOf } from '../app-F6/server/shichen';
const G = globalThis as any; let n = 0, tot = 0;
for (const d of DAYS) { G.__F6 = undefined; const a = shichenOf(d, 'zaochuan').hours; G.__F6 = { q92: 1 }; const b = shichenOf(d, 'zaochuan').hours; G.__F6 = undefined;
  a.forEach((h: any, i: number) => { if (b[i].verdict !== h.verdict) { n++; if (!/凶/.test(h.verdict)) tot++; } }); }
console.log('Q92 时辰：变动', n, '个日×时，其中由非凶变凶', tot);
