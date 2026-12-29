/** 词典里每个单说认得的词 × 四十几种平常句式：进的事要和单说一样，时间都按得上（fixtures/juxing.ts）。平时抽四十分之一，ALL=1 全排（十万句，约十分钟）。 */
import { beforeEach, expect, it } from 'vitest';
import { searchEvents } from '../src/domain/eventSearch';
import { gave, now, TPL, words, wrong } from './fixtures/juxing';

const step = process.env.ALL ? 1 : 40, W = [...words()];
beforeEach(() => new Promise((r) => setTimeout(r, 50))); // 全排时每种句式之间让一让，不然 vitest 等不到回话报超时
it('词没有少', () => expect(W.length).toBeGreaterThan(2100));
it.each(TPL.map((t, k) => ({ t, k })))('句子里和单说给同一样：$t', ({ t, k }) => {
  const bad = W.flatMap(([w, want], i) => { const x = (i + k * 7) % step ? '' : wrong(t, w, want); return x ? [`${t.replace('X', `【${w}】`)}：要 ${want}，${x}`] : []; });
  expect(bad).toEqual([]);
}, 600_000);
it('单说的词，挑平常人最可能的意思', () => {
  const id = (q: string) => gave(searchEvents(q, now));
  expect([id('学艺'), id('去读书'), id('百日祭'), id('定婚')]).toEqual(['xueyi', 'ruxue', 'jisi', 'dinghun']);
});
it('去壳不动意思', () => {
  const id = (q: string) => gave(searchEvents(q, now));
  for (const [q, want] of [['请老师吃饭', 'yanke'], ['请财神回家', 'chuhuo'], ['求个孩子', 'qiusi'], ['给自己修墓', 'shengji'], ['先搬家再请客，三月', 'banjia'], ['下个月后事哪天办', 'rulian'], ['元旦以后起房', 'xiuzao']]) expect(id(q!), q).toBe(want);
  for (const q of ['门锁', '换锁', '換門鎖', '我妈说下周想换锁，行不行', '换把锁 周末']) { const r = searchEvents(q, now); expect(r.none, q).toMatch(/不用挑日子/); expect(r.hits[0]?.id ?? r.link?.href, q).toMatch(/anmen/); } // 单说和句子都说不用挑，也都去得了「安门」
  expect(searchEvents('剪头发顺便提车哪天好', now).hits.map((h) => h.id)).toEqual(['titou', 'qiyue']);
  expect(searchEvents('找朋友借钱', now).none).toMatch(/不用挑日子/);
  expect(searchEvents('年后开工', now).none).toContain('初四到初八'); // 整句另有定死的日子，不当成只说了「开工」
});
