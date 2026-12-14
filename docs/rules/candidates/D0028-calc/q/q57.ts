// Q57 协纪月表 duizhao-720.json 核图更正（B008-Q01＝yiwu Y40 的 37 项，含 B072-Y08 三格；B007 C-21；C-23）
// 在内存改协纪格的吉神凶神（影响等第表、剃头篇月德、排序）与宜事，逐日重算。37 项清单由 wh-b3 B008 check.py（B008_D720）导出：out/b008-d720.json
import { readFileSync } from 'node:fs';
import { diff, show, IDS, BRIDES } from '../lib';
import DZ from '../app/server/data/duizhao-720.json';
const M = (DZ as any).months;
const JI = new Set('月德 月德合 月恩 生气 天仓 天医 玉宇 金堂 福生 阳德 阴德 解神 时阳 时阴'.split(' '));
const items = (JSON.parse(readFileSync(`${process.cwd()}/out/b008-d720.json`, 'utf8')) as string[]).map((s) => { const m = /^(\S+?)(\d+)月(\S\S) 考原(有|无)/.exec(s)!; return { name: m[1], mo: m[2], gz: m[3], add: m[4] === '有' }; });
function apply(sel: typeof items, c21: boolean) {
  const save = new Map<string, string>();
  const keep = (mo: string, gz: string) => { const k = `${mo}|${gz}`; if (!save.has(k)) save.set(k, JSON.stringify(M[mo][gz].xieji)); return M[mo][gz].xieji; };
  for (const it of sel) { const x = keep(it.mo, it.gz); const key = JI.has(it.name) ? 'jishen' : 'xiongshen'; x[key] = it.add ? [...x[key], it.name] : x[key].filter((n: string) => n !== it.name); }
  if (c21) { const x = keep('12', '乙巳'); x.yi = x.yi.filter((t: string) => !['破土', '安葬', '启攒'].includes(t)); }
  const cells = new Set(save.keys());
  return { hit: (f: any) => cells.has(`${f.monthNo}|${f.ganzhi}`), undo: () => { for (const [k, v] of save) { const [mo, gz] = k.split('|'); M[mo][gz].xieji = JSON.parse(v); } } };
}
const run = (tag: string, sel: typeof items, c21: boolean) => {
  const a = apply(sel, c21);
  try { show(tag, diff({}, IDS, a.hit)); show(tag + '·婚嫁十二生肖', diff({}, ['jiaqu'], a.hit, { couples: BRIDES }), '生肖×日'); } finally { a.undo(); }
};
console.log('项数', items.length);
run('Q57 B008-Q01 37 项', items, false);
run('Q57 C-21 十二月乙巳不注宜破土安葬启攒', [], true);
run('Q57-A 37 项＋C-21', items, true);
run('Q57-B 只改 4 格月德与二月乙丑（＋C-21）', items.filter((i) => (i.name === '月德' || i.name === '月德合' || i.name === '月恩' || (i.mo === '2' && i.gz === '乙丑')) ), true);
