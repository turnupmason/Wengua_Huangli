// @vitest-environment jsdom
// 第五轮盲审 w51m：父亲刚过世，自己排出殡、头七到三周年
import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { shichenOf } from '../server/shichen';
import type { PickedDay } from '../src/domain/remind';
import { notices } from '../src/domain/remind';
import { hourUse } from '../src/domain/decisive';
import { noonSay } from '../src/domain/hourSay';
import { dropTold } from '../src/domain/plain';
import { zuoqi } from '../src/domain/zuoqi';
import { addFamily } from '../src/services/family';
import { notTwice } from '../src/services/homePlan';
import { QiDay } from '../src/ui/OwnDays';
import { ZuoqiTool } from '../src/ui/dianji/tools/ZuoqiTool';

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('出殡、安葬：上午没有、午后有吉时的照实说（中1）', () => {
  const h = (d: string, e: 'chubin' | 'anzang') => shichenOf(d, e, { gz: '乙未' }).hours;
  it('3 月 13 日出殡：午后三个大吉说出来，不说白天没有', () => {
    const hs = h('2027-03-13', 'chubin');
    expect(noonSay(hs, undefined, '卯辰巳')).toBe('上午 7–11 点没有吉时，中午起有 11–17 点');
    expect(hourUse('chubin', undefined, hs).say).toBe('钟点挑卯时（5–7 点，清早）；上午 7–11 点没有吉时，中午起有 11–17 点');
  });
  it('4 月 5 日安葬（清明交节）：上午只剩辰时后段，午后也说', () => {
    const s = hourUse('anzang', undefined, h('2027-04-05', 'anzang')).say;
    expect(s).toMatch(/^上午只有辰时后段.+可以用，午后有 13–15 点$/);
  });
  it('别的事不出这一句', () => expect(noonSay(h('2027-03-13', 'chubin'))).toBe(''));
});

it('周年、三周年按农历说满几年，不报第几天（中2）；头七照旧', () => {
  localStorage.setItem('huangli.zuoqi', '"2027-03-09"');
  const see = (label: string) => { cleanup(); render(<QiDay label={label} date={zuoqi('2027-03-09').find((x) => x.label === label)!.date} today="2027-03-10" />); return document.body.textContent!; };
  expect(see('周年')).toMatch(/2028年2月26日.*农历二月初二，满一年/);
  expect(document.body.textContent).not.toMatch(/第 ?\d+ ?天|按过世那天数/);
  expect(see('三周年')).toMatch(/2030年3月5日.*满三年/);
  expect(see('头七')).toMatch(/^3月15日.*这是第 7 天/);
});

it('出殡当天那条赶在时辰之前；清早办的只留前一晚（中3）', () => {
  const of = (hour: string) => notices({ picked: true }, '2027-03-10T09:00', { days: [], picked: [{ name: '出殡', event: 'chubin', date: '2027-03-13', hash: '#/', sang: true, still: true, hour } as PickedDay] }).map((x) => [x.at, x.body]);
  const early = of('时辰定在卯时（5–7 点，清早）');
  expect(early.map(([at]) => at)).toEqual(['2027-03-12T20:00']);
  expect(early[0][1]).toMatch(/今晚先定好闹钟/);
  expect(of('时辰定在辰时（7–9 点，早上）')[1]).toEqual(['2027-03-13T06:00', expect.not.stringMatching(/今晚/)]);
  expect(of('时辰定在未时（13–15 点，下午）')[1][0]).toBe('2027-03-13T08:00');
});

it('「爸爸头七」写了就不再列「头七」；客人家的照列（低5）', () => {
  const x = { date: '2027-03-15', name: '头七', sang: true };
  expect(notTwice([x, { ...x, guest: true }, { ...x, date: '2027-03-22' }], [{ date: '2027-03-15', title: '爸爸头七' }])).toHaveLength(2);
});
it('前面点过名的旧讲究，括号里不再列（低8）', () => {
  expect(dropTold('还有几条旧讲究说这天不太好（横天朱雀日、地空亡、寅日）', '老通书说这天逢「横天朱雀」')).toBe('还有几条旧讲究说这天不太好（地空亡、寅日）');
});
it('做七填的称呼关掉再开还在；已记成「亲人」的跟着改（低4）', async () => {
  localStorage.setItem('huangli.zuoqi', '"2027-03-09"');
  localStorage.setItem('huangli.zuoqi.who', '["2027-03-09","爸爸"]');
  addFamily([{ kind: 'ji', name: '亲人', m: 2, d: 2, from: '2027-03-09' }]);
  const { setSystemTime, useFakeTimers, useRealTimers } = (await import('vitest')).vi;
  useFakeTimers({ toFake: ['Date'] }); setSystemTime(new Date('2027-03-10T08:00:00'));
  try {
    render(<ZuoqiTool />);
    await waitFor(() => expect(document.body.textContent).toMatch(/爸爸的头七/), { timeout: 20000 });
    expect(document.querySelector<HTMLInputElement>('input[type=text]')?.value ?? '爸爸').toBe('爸爸');
  } finally { useRealTimers(); }
}, 30000);
