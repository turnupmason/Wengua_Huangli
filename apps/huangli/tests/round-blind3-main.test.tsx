// @vitest-environment jsdom
/** 盲审第三轮「今日、出行、搬家、选日子通用」改过的几处（t01f、t02m、t06f、t20m）。资料虚构。 */
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { calCells, leafOf } from '../server/almanac';
import { digestOf } from '../server/digest';
import { lateCall, nextCall } from '../src/domain/callHome';
import { mineHours } from '../src/services/digest';
import { homeYear } from '../src/services/homeYear';
import { farRowSay } from '../src/domain/hourSay';
import { cardRows } from '../src/domain/pickCard';
import { leafTags } from '../src/domain/plain';
import { PickSum } from '../src/ui/PickSum';
import { tierSay } from '../src/ui/common';

afterEach(cleanup);
const flat = (t?: string | null) => (t ?? '').replace(/[\u200b\u2060\u00a0 ]/g, '');

it('月历的红点和点开那句对得上：写「大事另挑」的都标（t20m-3）', () => {
  const xs = ['2027-01', '2027-04'].flatMap((m) => calCells(m));
  expect(xs.find((c) => c.date === '2027-01-04')!.baishi).toBe(false); // 宜里有买房，标签不再写「大事另挑」，红点跟着没有（盲审七 y31m-2）
  for (const d of ['06', '09', '10', '22', '27']) expect(xs.find((c) => c.date === `2027-01-${d}`)!.baishi, d).toBe(true);
  for (const c of xs) if (leafTags(leafOf(c.date))[0].text.endsWith('：大事另挑')) expect(c.baishi, c.date).toBe(true);
}, 60_000);

it('今天剩下的时辰都是凶，不叫人「避开标凶的」（t01f-4、t02m-11）', () => {
  expect(farRowSay('', true)).not.toContain('避开');
  expect(farRowSay('')).toBe('避开标「凶」的时辰就行。');
});

it('约饭写「照常约」，点进去也说平常约饭照常（t01f-3）', () => {
  expect(tierSay('凶', 'yanke')).toContain('平常约饭照常');
  expect(tierSay('凶', 'titou')).toBe('改天就行');
});

it('收着的是最好那天，不写「也行」（t01f-7）', () => {
  const row = (d: string, say: string) => ({ date: `2027-01-${d}`, day: `1月${Number(d)}日（周五）`, tier: '上吉', say });
  const top = (say: string) => { const { container } = render(<PickSum title="一月" good rows={[row('11', '近')]} more={[row('15', say)]} go={() => {}} say="" foot="">{null}</PickSum>); const t = flat(container.querySelector('summary')?.textContent); cleanup(); return t; };
  expect(top('1月最好的一天，还有 16 天')).toContain('1月15日更好');
  expect(top('也能办')).toContain('1月15日也行');
});

describe('人在国外（t18m、t19m）', () => {
  const eve = [{ who: '家里', why: '除夕', date: '2027-02-05', eve: true as const, ask: '' }, { who: '家里', why: '大年初一', date: '2027-02-06', ask: '' }];
  it('除夕上午 11 点那通过了，中午就说下一通', () => {
    expect(nextCall(eve, '2027-02-05', 11, 'America/Toronto')!.why).toBe('除夕');
    expect(nextCall(eve, '2027-02-05', 12, 'America/Toronto')!.why).toBe('大年初一');
  });
  it('国内过了零点，生日刚过，不说今晚打还赶得上；没过零点的照旧', () => {
    expect(lateCall('2027-02-05', 12, 'America/Toronto')!.note).toContain('生日刚过');
    expect(lateCall('2027-02-05', 10, 'America/Toronto')!.note).toContain('国内已经夜里了');
  });
  it('除夕当天排一年，明年的除夕、初一也在表上', () => {
    const rows = homeYear('2027-02-05', {}).flatMap((m) => m.rows).filter((r) => r.kind === 'fest').map((r) => `${r.date} ${r.title}`);
    expect(rows.filter((x) => x.includes('除夕')).length).toBe(2);
    expect(rows.some((x) => x.startsWith('2028-01-26'))).toBe(true);
    expect(new Set(rows).size).toBe(rows.length);
  });
});

it('按我家算过钟点的那天，周几还在（提醒样句开头成了 undefined）', () => {
  for (const d of digestOf('2026-12-30', 14)) expect(mineHours(d).w, d.d).toBe(d.w);
}, 60_000);

it('换一天：「1月最好的一天」同一行只说一遍', () => {
  const best = { date: '2027-01-23', tier: '上吉' } as never;
  const [r] = cardRows({ best, days: [best] } as never, { month: '2027-01', today: '2026-12-30', weekend: () => false, away: '2027-01-22' } as never);
  expect(r.tags.filter((t) => t.includes('最好的一天'))).toEqual(['除了原定那天，1月最好的一天']);
});
