import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { eventMonth } from '../server/almanac';
import { MONTH_TOPICS, monthPage } from '../server/zeriMonth';
import { EVENT_LIST } from '../src/domain/almanacShared';
import { sayYear, thatYear, tuneShan } from '../src/domain/calendarShare';
import { dayReason, leadReason, rowWhy } from '../src/domain/decisive';
import { plainXz } from '../src/domain/plain';
import { notThisYear } from '../src/ui/PickView';
import { YearResults } from '../src/ui/YearResults';
import { dayYear, yearSay } from '../src/ui/common';
import { setPageCut } from '../src/ui/tidy';
import { see, settle, setup } from './one-voice/kit';
import { gzOfYear } from '../src/services/jia';

const RAW = '房子坐向（酉山）今年逢坐三煞（丁未年三煞在申酉戌、坐煞丙丁）';
const at = (iso: string) => vi.setSystemTime(new Date(`${iso}T04:00:00Z`));
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe('整年的忌写明是哪一年', () => {
  it('12月30日看明年三月写 2027年；1月1日看当年三月写今年；1月里看立春前的写上一年', () => {
    const say = (d: string, today: string) => thatYear(plainXz(RAW), d, today);
    expect(say('2027-03-10', '2026-12-30')).toContain('2027年犯三煞');
    expect(say('2027-03-10', '2026-12-30')).not.toContain('今年');
    expect(say('2027-03-10', '2027-01-01')).toContain('今年犯三煞');
    expect(say('2027-01-10', '2026-12-30')).toContain('今年犯三煞');
    expect(say('2027-01-10', '2027-01-01')).toContain('2026年犯三煞');
  });
  it('选日子整页换的那一道、今日页那一道，同一个说法', () => {
    expect(notThisYear(plainXz(RAW), 2027)).toContain('2027年犯三煞');
    expect(notThisYear('今年、本月、这天的地支凑齐了', 2027)).toBe('2027年、本月、这天的地支凑齐了');
    expect(notThisYear('今年剩下的日子', 2027)).toBe('今年剩下的日子');
    at('2026-12-30'); expect(yearSay(plainXz(RAW), '2027-03-10', gzOfYear(2027))).toContain('2027年犯三煞');
    at('2027-01-01'); expect(yearSay(plainXz(RAW), '2027-03-10', gzOfYear(2027))).toContain('今年犯三煞');
  });
  it('认字用的原话没跟着变', () => {
    const days = eventMonth('2027-03', 'anmen', undefined, { shan: '酉' }).days;
    expect(days.every((d) => d.zonghe!.xz!.veto.some((v) => /^房子坐向（酉山）今年逢坐三煞/.test(v)))).toBe(true);
    expect(tuneShan(days)).toBe('另立坐向');
  });
  it('全年单子跨年：今年的几天写今年，明年的写哪一年', () => {
    const d = (date: string) => ({ ...eventMonth(date.slice(0, 7), 'anmen').days.find((x) => x.date === date)! });
    const un = (date: string) => { const x = d(date); return { ...x, zonghe: { ...x.zonghe!, unYear: { tier: '平', why: [RAW] } } }; };
    const html = renderToStaticMarkup(<YearResults data={{ days: [], tuiyibu: [un('2027-01-10'), un('2027-03-10')] } as never} all={[]} days={[]} event="anmen" today="2026-12-30" label="安门" span="这 12 个月" wkWord="周末" weekend={false} tw={false} onPick={() => {}} fix={(x) => x} />).replace(/<[^>]+>/g, '');
    expect(html.match(/(今年|\d{4}年)犯三煞/g)).toEqual(['今年犯三煞', '2027年犯三煞']);
  });
  it('官网按月页不出「今年」说整年的忌', () => {
    const bad = new Set<string>();
    for (const t of MONTH_TOPICS) for (const m of ['2027-03']) for (const x of monthPage(t, m, '2026-12-30').body?.match(/[^>。；]*今年[^<。；]*/g) ?? []) bad.add(`${t.ev} ${m} ${x}`);
    expect([...bad]).toEqual([]);
    expect(monthPage(MONTH_TOPICS[0], '2027-03', '2026-12-30').body).toContain('3月');
  });
  it('各事每天的理由里，「今年」都换得到', () => {
    const got = new Map<string, string>();
    for (const e of EVENT_LIST) for (const m of ['2027-03', '2027-07']) for (const j of eventMonth(m, e.id, e.id === 'jiaqu' ? { bride: '丑', groom: '巳' } : undefined, e.id === 'jiaqu' ? undefined : { shan: '酉' }).days) for (const s of [dayReason(j), leadReason(j), rowWhy(j)]) for (const x of s.match(/今年.{0,8}/g) ?? []) got.set(x, `${e.id} ${j.date}`);
    for (const [x] of got) { expect(sayYear(x, '2027-03-10')).not.toContain('今年'); expect(notThisYear(x, 2027), x).not.toContain('今年'); }
  });
});

describe('2 月里 1–3 日还算上一年，按那天自己的日期写', () => {
  beforeAll(async () => { vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }); await setup(); });
  it('整页换成 2027 年时，2 月 2 日那行写 2026年、20 日写 2027年；没换时照旧', () => {
    at('2026-12-30');
    setPageCut((t) => notThisYear(t, 2027), true); expect(['2027-02-02', '2027-02-20'].map((d) => dayYear('今年逢岁破', d))).toEqual(['2026年逢岁破', '2027年逢岁破']);
    setPageCut(null); expect(['2027-02-02', '2027-02-20'].map((d) => dayYear('今年逢岁破', d))).toEqual(['今年逢岁破', '2027年逢岁破']);
    at('2027-02-01'); expect(['2027-02-02', '2027-02-20'].map((d) => dayYear('今年逢岁破', d))).toEqual(['2026年逢岁破', '今年逢岁破']);
  });
  it('坐子山修房子，选了 2 月 20 日，圈 2 月 1 到 5 日：头三天写 2026年逢岁破，后两天不写', async () => {
    vi.useRealTimers(); vi.useFakeTimers({ toFake: ['Date'] }); at('2026-12-30');
    const rows: string[] = [];
    await see('#/pick?e=xiuzao&m=2027-02&d=2027-02-20', { member: true, tag: 'C4二月', ls: { 'huangli.jia.v2': { cur: 0, sets: [{ shan: '子' }] } }, act: async (el) => {
      const btn = (re: RegExp) => [...el.querySelectorAll('button')].find((b) => re.test(b.textContent!))!;
      for (let i = 0; i < 30 && !btn(/我只有这几天能办/); i++) await settle(el);
      fireEvent.click(btn(/我只有这几天能办/)); await settle(el);
      const [a, b] = el.querySelectorAll<HTMLInputElement>('.pick-range input'); fireEvent.change(a, { target: { value: '2027-02-01' } }); fireEvent.change(b, { target: { value: '2027-02-05' } }); await settle(el);
      fireEvent.click(btn(/整段圈上/)); for (let i = 0; i < 30 && el.querySelectorAll('.pick-mine li').length < 5; i++) await settle(el);
      rows.push(...[...el.querySelectorAll('.pick-mine li')].map((x) => x.textContent!.replace(/[\u200b\u2060]/g, '')));
    } });
    expect(rows).toHaveLength(5);
    for (const r of rows) { expect(r).not.toContain('今年'); if (/2月[45]日/.test(r)) expect(r).not.toContain('2026年逢'); expect(r).not.toContain('2027年逢岁破'); }
    expect(rows.filter((r) => r.includes('2026年逢岁破')).length).toBeGreaterThan(0);
  });
});
