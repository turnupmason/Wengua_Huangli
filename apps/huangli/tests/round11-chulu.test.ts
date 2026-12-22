import { describe, expect, it } from 'vitest';
import { leafAnswer } from '../server/almanac';
import { leafSummary } from '../src/domain/plain';

/** D-0038 第五节：说不宜的日子，总评同一句里要有能照常做的，或指明是哪几件能办。 */
const run = (from: number, n: number) => { for (let i = from; i < from + n * 3; i += 3) {
  const d = new Date(Date.UTC(2026, 11, 22 + i)).toISOString().slice(0, 10);
  const l = leafAnswer(d);
  const s = leafSummary(l.huangHei, l.yi, l.ji, '这天', l.tiers, [], { smallWhy: l.smallWhy }).text;
  if (/不宜|另挑|不太吉利|都忌/.test(s)) expect(s, d).toMatch(/照常(?!看)|宜(?!的)[^；。]{2,}|还能办|可以办/);
} };
describe('坏日子总评都给出路（D-0038 第五节）', () => {
  it('往后半年隔两天看一天', () => run(1, 60), 60000);
});
