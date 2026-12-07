/** 诸书对照与查漏补缺（ZHENGLI 11.4 G1）。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { duizhaoOf, ALIASES } from '../server/duizhao';
import { basisOf } from '../server/almanac';
import { dayFacts } from '../server/yuxiaji';
import { EVENT_LIST } from '../src/domain/almanacShared';

const days = (y: number) => Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(y, 0, 1 + i)).toISOString().slice(0, 10));

it('数据副本与 docs/sources/data 一致', () =>
  expect(readFileSync(resolve('server/data/duizhao-720.json'), 'utf8')).toBe(readFileSync(resolve('../../docs/sources/data/duizhao-720.json'), 'utf8')));

it('协纪月表：正月甲子（开日）宜祭祀、忌嫁娶；查漏补缺列出', () => {
  const d = days(2027).find((x) => dayFacts(x).monthNo === 1 && dayFacts(x).ganzhi === '甲子')!;
  const z = duizhaoOf(d, 'jiaqu');
  const xj = z.books.find((b) => b.id === 'xieji')!;
  expect(xj.verdict).toBe('忌');
  expect(z.gaps.some((g) => g.startsWith('《协纪辨方书》'))).toBe(true);
  expect(duizhaoOf(d, 'jisi').books.find((b) => b.id === 'xieji')!.verdict).toBe('宜');
});

it('臞仙只给等级；六部书都有（1.14.0 加董公、历学会通）', () => {
  const z = duizhaoOf('2027-03-15');
  expect(z.books.map((b) => b.id)).toEqual(['xieji', 'zhuji', 'aotou', 'quxian', 'dong', 'lixue']);
  expect(z.books[3].grade).toMatch(/（(上吉|中吉|凶)）$/);
});

it('别名表只用现有入口', () => {
  const ids = new Set(EVENT_LIST.map((e) => e.id));
  for (const k of Object.keys(ALIASES)) expect(ids.has(k as never), k).toBe(true);
});

it('依据接口带诸书对照', () => expect(basisOf('2027-03-15', 'banjia').duizhao?.mapped).toBe(true));

it('2027 年每天都查得到（720 格齐全）', () => {
  for (const d of days(2027)) expect(duizhaoOf(d).books[0].title, d).toBeTruthy();
});
