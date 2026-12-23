/** 「今天对你」四格一个月里不见同一句（r01f-2：十五句轮一圈，半个月就一字不差；r04f-7）。 */
import { expect, it } from 'vitest';
import { oftenOf } from '../server/almanac';
import { forMe, FOR_ME_EVENTS, type Now } from '../src/domain/forMe';

const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const START = '2026-12-22', N = 90;
const days = [...Array(Math.ceil(N / 8))].flatMap((_, i) => oftenOf(plus(START, i * 8), 8, FOR_ME_EVENTS.map((e) => ({ e }))).days).slice(0, N);
const rows = days.map((d) => ({ date: d.date, t: Object.fromEntries(FOR_ME_EVENTS.map((e, i) => [e, d.tiers[i]?.tier])) }));
const HOME: Record<string, Now> = { 平常: {}, 坐月子: { yue: true }, 开店: { shop: true } as Now, 怀着: { preg: true } as Now };
it.each(Object.keys(HOME))('%s：三十天里每一格都不重样', (k) => {
  const bad: string[] = [];
  for (const birth of ['1996-08-14', '2005-10-10', '1988-03-02', '2001-06-20', '1999-12-31', '2006-02-08']) for (const kind of [0, 1, 2, 3]) {
    const seen = new Map<string, number>();
    rows.forEach((r, i) => {
      const say = forMe(birth, r.date, r.t as never, HOME[k])!.items[kind].say.replace(/^[^，：]+[，：](?=.{3,})/, (x) => (/^(书里没说到|两卷说法相反|黄历说今天)/.test(x) ? '' : x));
      const was = seen.get(say);
      if (was !== undefined && i - was < 30) bad.push(`${birth} ${r.date} 隔 ${i - was} 天：${say}`);
      seen.set(say, i);
    });
  }
  expect(bad).toEqual([]);
});

it('备用的句子和书里那几句没有一样的', async () => {
  const s = (await import('node:fs')).readFileSync('src/domain/forMe.ts', 'utf8'), a = s.indexOf('const PLAIN:'), b = s.indexOf('const SPLIT');
  const of = (x: string) => [...x.matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const book = new Set(of(s.slice(0, a))), pool = of(s.slice(a, b));
  expect(pool.length).toBeGreaterThan(300);
  expect(pool.filter((x, i) => book.has(x) || pool.indexOf(x) !== i)).toEqual([]);
});
