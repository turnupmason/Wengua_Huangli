/** 第四十五批（12 月 25 日 iPhone 逐屏清单）推算后半：说法前后一致。 */
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { expect, it } from 'vitest';
import { bookDay, BOOK_DAY_TABLES } from '../src/domain/bookDay';
import { SIGNS, calmOf, toneOf, zhanyan } from '../src/domain/zhanyan';
import { nextJi, zuoqi } from '../src/domain/zuoqi';
import { inAvoid } from '../src/ui/dianji/tools/ChuxingTool';

const tables = Object.fromEntries(BOOK_DAY_TABLES.map((f) => [basename(f), JSON.parse(readFileSync(`../../docs/${f}`, 'utf8'))]));
const dong = (y: number, m: number, d: number) => bookDay(y, m, d, tables).find((e) => e.book === '《董公选择日要览》')!;

it('董公：整类日子的宜忌和这一天的细判好坏相反时分开说，不写「这天不好，宜起造」', () => {
  expect(dong(2028, 6, 30).plain).toBe('「定」日本来宜起造、兴工动土、入宅、开张、婚姻、埋葬；但丙戌这一天书上单独说凶，不用。');
  const all: string[] = [];
  for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2031, 0, 1); t += 864e5) { const x = new Date(t); all.push(dong(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()).plain); }
  expect(all.filter((x) => /这天不好[^；。]*，宜/.test(x))).toEqual([]);
  expect(all.filter((x) => /undefined|，，|；。/.test(x))).toEqual([]);
  expect(all.some((x) => /书上总说(大?凶|不利)[^；]*；但..这一天书上单独说/.test(x))).toBe(true);
});

it('做七都过了：给下一个忌日，每年农历同一天，不早于今天', () => {
  expect(nextJi('2020-03-05', '2026-12-24').date).toBe('2027-03-19'); // 二月十二
  expect(nextJi('2020-03-05', '2027-03-19').date).toBe('2027-03-19'); // 当天就是当天
  expect(nextJi('2020-03-05', '2027-03-20').date > '2028-02-01').toBe(true);
  for (const d of ['2020-01-24', '2019-12-31', '1988-02-17']) { const x = nextJi(d, '2026-12-24').date; expect(x >= '2026-12-24' && x < '2028-01-24', `${d} ${x}`).toBe(true); }
  expect(nextJi('2023-12-22', '2026-12-24').date > zuoqi('2023-12-22').at(-1)!.date).toBe(true);
});

it('出行：要避的那几段里的钟点认得出来', () => {
  expect(['卯', '辰', '巳', '子'].map((z) => inAvoid('7–9、11–13 点', z))).toEqual([false, true, false, false]);
  expect(inAvoid('23–1 点', '子')).toBe(true);
});

it('眼跳：「来求你办事」几句同一个颜色', () => {
  const asks = SIGNS.flatMap((s) => [...'子丑寅卯辰巳午未申酉戌亥'].map((z) => zhanyan(s.key, z))).filter((r) => !r.lr && /来求你/.test(calmOf(r.yxj)));
  expect(asks.length).toBeGreaterThan(1);
  expect(new Set(asks.map((r) => toneOf(r.yxj)))).toEqual(new Set(['ji']));
});
