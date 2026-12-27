// @vitest-environment jsdom
/**
 * 2026-12-26 iPhone 实拍走查：出行看日子荐的钟点和方向打架（荐巳时又说东北最顺，表里巳时东北不宜）。
 * 2026-12 到 2027-12 每一天 × 八个方向 × 不选方向，荐的都得在表里能用。
 */
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { answerFree, handleAlmanacRequest, oftenOf } from '../server/almanac';
import type { ZiliaoHour } from '../src/domain/almanacShared';
import { FANG8, bestFang, chuxing, fangTag, shiFang } from '../src/domain/chuxing';
import { farAvoid } from '../src/domain/hourSay';
import { hourRow, roadHours, tripWay } from '../src/domain/tripWay';
import { zhisIn } from '../src/domain/goodHours';
import { goSay, lateBad } from '../src/domain/drive';
import { cardBase, cardRows } from '../src/domain/pickCard';
import { plus, shyDay } from '../src/domain/familyDays';
import { aheadDay } from '../src/services/ahead';
import { KeepJi } from '../src/ui/OwnDays';
import ChuxingTool from '../src/ui/dianji/tools/ChuxingTool';

const plate = (d: string) => (answerFree('/api/almanac/ziliao', new URLSearchParams({ d })) as { body: { hours: ZiliaoHour[] } }).body.hours;
const spanZ = (s: string) => [...s.matchAll(/(\d+)–(\d+)/g)].flatMap(([, a, b]) => zhisIn(`${a}–${b} 点`)).join('');
const days = Array.from({ length: 396 }, (_, i) => plus('2026-12-01', i));
describe('荐的时辰 × 方向，在表里都能用', () => {
  it('每一天 × 八个方向 × 不选方向，0 处打架', () => {
    const bad: string[] = []; let moved = 0, none = 0;
    for (const d of days) {
      const hours = plate(d), tier = oftenOf(d, 1, [{ e: 'chuxing' }], undefined, true).days[0].tiers[0], base = tier.hour ?? '', only = tier.only ? spanZ(tier.only) : '';
      for (const off of [new Set<string>(), new Set(['午'])]) for (const f of ['', ...FANG8] as const) {
        const far = farAvoid(hours, off), w = tripWay(base, hours, off, f), v = (z: string) => hours.find((h) => h.zhi === z)!.verdict;
        const say = (x: string) => bad.push(`${d} ${f || '不选'} 冲${[...off]}：${x}（${w.say}）`);
        if (w.zs.length !== new Set(w.zs).size) say('重复');
        if (f) for (const z of w.zs) if (shiFang(z, f) === '凶') say(`${z}时不宜往这边`);
        if (w.was) { moved++; if (!off.has(w.was) && shiFang(w.was, f as never) !== '凶') say('没必要换'); if (!w.zs.length) none++; }
        if (w.was || off.size === 0) for (const z of w.zs) if (far.includes(z) || /凶/.test(v(z)) || (w.was && off.has(z))) say(`${z}时这天要避、是凶`);
        if (only && w.was && !w.calm) for (const z of w.zs) if (!only.includes(z)) say(`${tier.only}，却荐${z}时`);
        // 「十二个时辰出门往哪边」：话里说顺的，表里写着吉；表里写着这边吉的白天时辰，话里都列了；用不上的，话和表同一个缘由
        for (const x of f ? [f] : []) { const { ok, lost } = roadHours(x, w); for (const z of '卯辰巳午未申酉戌') { const row = hourRow(z, w), ji = shiFang(z, x) === '吉'; if (ok.includes(z) !== (ji && !row.off)) say(`${z}时话和表对不上`); if (ji && row.off !== lost.includes(`${z}时（`)) say(`${z}时用不上没说`); } }
        for (const z of w.able) if (far.includes(z) || off.has(z) || /凶/.test(v(z))) say(`能用的里有${z}时`);
        if (!f && w.zs.length) { const r = { ...chuxing(d), hour: w.zs.join('') }, b = bestFang(r); if (b && w.zs.some((z) => shiFang(z, b) === '凶')) say(`${b}最顺，可这个钟点不宜`); for (const x of FANG8) if (fangTag(r, x).v !== '不宜' && w.zs.some((z) => shiFang(z, x) === '凶')) say(`图上${x}`); }
      }
    }
    expect(bad.slice(0, 20)).toEqual([]);
    expect(moved).toBeGreaterThan(500); // 真的走到了要换的
    expect(none).toBeLessThan(moved / 2);
  }, 600_000);
});

describe('页面上每一处同一份', () => {
  beforeEach(() => {
    localStorage.clear(); sessionStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 24, 10, 5));
    vi.stubGlobal('scrollTo', vi.fn());
    Element.prototype.scrollIntoView = vi.fn();
    vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
      const url = new URL(u, 'http://x');
      const a = await handleAlmanacRequest(
        { method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) },
        { supabaseUrl: '', supabaseAnonKey: '', member: async () => false },
      );
      return new Response(JSON.stringify(a.body), { status: a.status });
    }));
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '1996-06-15', single: true }] }));
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });
  const go = async (d: string, t = '', f = '') => {
    const { container: c } = render(<ChuxingTool />);
    fireEvent.change(c.querySelector('input[type=date]')!, { target: { value: d } });
    fireEvent.change(c.querySelector('input[type=time]')!, { target: { value: t } });
    fireEvent.change(c.querySelector('select')!, { target: { value: f } });
    fireEvent.click([...c.querySelectorAll('button')].find((b) => b.textContent === '看出行')!);
    await waitFor(() => { expect(c.querySelector('.dj-ans-head')?.textContent).toMatch(/：出行(大凶|凶|平|次吉|上吉)/); expect(c.textContent).not.toContain('正在取'); }, { timeout: 8000 });
    const say = (x?: Element | null) => (x?.textContent ?? '').replace(/[\u200b\u2060\ufeff\s]/g, '');
    // 换到哪天是随后查到的：等它说完
    await waitFor(() => { const t = c.querySelector('.dj-ans')!.textContent!; if (/老说法忌出远门|老说法大事避开/.test(t) && !/：出行(大凶|凶)/.test(t)) expect(t).toMatch(/换到|近处没有更合适/); if (/：出行(大凶|凶)/.test(t)) expect(t).toMatch(/改到|另挑|照常去/); }, { timeout: 8000 });
    return { c, ans: say(c.querySelector('.dj-ans')), all: say(c.querySelector('.dj-result')) };
  };
  it.each([['2026-12-24', ''], ['2026-12-29', ''], ['2026-12-31', ''], ['2026-12-31', '正东'], ['2026-12-30', '东北'], ['2027-03-05', '西南']])('%s %s：大字下荐的钟点，表里往那边不是不宜', async (d, f) => {
    const { ans, all, c } = await go(d, '', f);
    const z = /几点出发好(?:最好)?(.)时/.exec(ans)?.[1], best = f || /往哪边走(.{2})最顺/.exec(ans)?.[1];
    if (z && best) expect(shiFang(z, best as never), ans).not.toBe('凶');
    if (z && c.querySelector('.cx-plan')) expect(all).toMatch(new RegExp(`${z}时[^。]{0,8}出发，八个方向`)); // 图也按这个钟点
    const on = [...c.querySelectorAll('tr[aria-current]')].map((x) => x.textContent!.trim()[0]);
    if (z) expect(on).toContain(z); // 表里加粗的就是它
    expect(ans.includes('最顺') && !!f).toBe(false);
    expect(all).not.toContain('（这天要避）');
  });
  it('往那边换了钟点的写明缘由；整天哪边都有忌讳的不说「都一样」；卯时不宜只说卯时', async () => {
    expect((await go('2026-12-31', '', '正东')).ans).toContain('不看方向的话是辰时；往正东去，未时更合适'); cleanup(); sessionStorage.clear();
    const a = (await go('2099-12-31', '06:00')).ans; expect(a).toContain('没有特别顺的一边'); expect(a).not.toContain('哪边都一样'); cleanup(); sessionStorage.clear();
    const b = (await go('2099-12-31', '06:00', '正西')).ans; expect(b).toContain('卯时往这边不宜'); expect(b).not.toContain('本身不太顺');
  });
  it('大字说过的不再列一行；逢杨公忌的点名，也不当头一个叫人改过去；23 点以后说清算哪天', async () => {
    const e = (await go('2027-01-05', '23:30', '正北')).ans; expect(e.match(/几点上路都行/g)).toHaveLength(1); expect(e).toContain('算第二天的子时'); expect(e).toContain('1月6日'); cleanup(); sessionStorage.clear();
    const y = (await go('2026-12-29')).ans; expect(y).toContain('逢杨公忌'); expect(y).not.toContain('没有大忌'); cleanup(); sessionStorage.clear();
    const c = (await go('2026-12-27')).c.querySelector('.dj-ans-head')!.textContent!; expect(c).not.toContain('12月29日');
  });
  // 荐的那天点进去，不许又劝人换（iPhone 看图 A中6、F中8）
  it('凶日叫人改到的那天，点进去不再劝换；大字只写日期和等级；近处只有逢忌的，直说', async () => {
    const bad: string[] = []; let moved = 0;
    for (const d of [...days.filter((x) => shyDay(x) && x > '2026-12-26').map((x) => plus(x, -2)), '2026-12-27']) {
      const { c, ans } = await go(d), head = c.querySelector('.dj-ans-head')!.textContent!.replace(/[\u200b\u2060]/g, ''), m = /改到(\d+)月(\d+)日（(..?)）$/.exec(head);
      cleanup(); sessionStorage.clear();
      if (/改到/.test(head) && !m) bad.push(`${d} ${head}`);
      if (!m) continue;
      moved++;
      const y = [2026, 2027, 2028].map((n) => `${n}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`).sort((a, b) => Math.abs(Date.parse(a) - Date.parse(d)) - Math.abs(Date.parse(b) - Date.parse(d)))[0];
      if (shyDay(y)) { if (!ans.includes('近处只有')) bad.push(`${d} → ${y} 逢忌没说：${ans}`); }
      const p = (await go(y)).ans; cleanup(); sessionStorage.clear();
      if (/换到|换一天|改到|另挑/.test(p)) bad.push(`${d} → ${y}：${p.slice(0, 160)}`);
    }
    expect(bad).toEqual([]); expect(moved).toBeGreaterThan(5);
    // 逢忌的那天本身：要么说换到哪天，要么说近处没有更合适的，不空口劝人换
    for (const d of days.filter((x) => shyDay(x) && x > '2026-12-26')) { const { ans } = await go(d); cleanup(); sessionStorage.clear(); if (/老说法/.test(ans) && !/出行(大凶|凶)/.test(ans)) expect(ans).toMatch(/可以换到\d+月\d+日（(平|次吉|上吉)）|近处没有更合适的/); }
  }, 600_000);
  it('几件事 × 一年：荐的头一天逢杨公忌、四离四绝的，往后一个星期里没有一样好又不逢的', async () => {
    const bad: string[] = [], R = ['上吉', '次吉', '平']; let n = 0;
    for (const e of ['chuxing', 'banjia', 'qiyue', 'kaiye', 'dongtu', 'anmen', 'zhuangxiu', 'dinghun'] as const) for (const s of days.filter((x) => shyDay(x) && x > '2026-12-26')) {
      const t = plus(s, -2); vi.setSystemTime(new Date(`${t}T10:05:00`));
      const r = await aheadDay(t, e, { birth: '1996-06-15', single: true } as never); if (!r) continue; n++;
      if (!shyDay(r.d)) continue;
      const x = oftenOf(plus(r.d, 1), 7, [{ e }]).days.find((y) => R.includes(y.tiers[0].tier) && R.indexOf(y.tiers[0].tier) <= R.indexOf(r.t) && !y.tiers[0].none && !shyDay(y.date));
      if (x) bad.push(`${e} ${t}：荐 ${r.d}（${r.t}），可 ${x.date}（${x.tiers[0].tier}）不逢忌`);
    }
    expect(bad).toEqual([]); expect(n).toBeGreaterThan(100);
  }, 900_000);
  it('做七、百日都过了的，写「记下每年忌日」', () => {
    expect(render(<KeepJi death="2015-05-01" who="" />).container.textContent!.replace(/[\u200b\u2060]/g, '')).toContain('记下每年忌日');
    cleanup(); expect(render(<KeepJi death="2026-12-20" who="" />).container.textContent!.replace(/[\u200b\u2060]/g, '')).toContain('记下这些日子');
  });
});

it('23 点以后走：看第二天那张盘的子时避不避', () => {
  expect(lateBad('23:30', '23–1、15–17 点', '')).toBe('');
  expect(goSay('23:30', lateBad('23:30', '', '23–3、9–11 点'))).toContain('正赶上要避开的 23–3 点');
  expect(lateBad('22:30', '21–23 点', '23–3 点')).toBe('21–23 点');
});
describe('选日子那张卡', () => {
  const day = (date: string, tier = '平') => ({ date, tier, hour: '9–11 点' }) as never, o = (e: string) => ({ month: '2026-12', today: '2026-12-24', weekend: (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay() % 6 === 0, ...cardBase(e, '2026-12-24') });
  it('签约：更近的上班日只因逢杨公忌没推的，说出来，不把后一天叫「最近」', () => {
    const office = (d: string) => !['2026-12-26', '2026-12-27', '2027-01-01'].includes(d);
    const rows = cardRows({ top: 0, flat: 2, days: [day('2026-12-29'), day('2026-12-30')], best: day('2026-12-29'), year: { near: day('2027-01-01', '次吉'), lead: day('2027-01-01', '次吉'), office: day('2027-03-09', '次吉') } } as never, { ...o('qiyue'), office });
    const r = rows.find((x) => x.day.date === '2026-12-30')!;
    expect(r.tags.join()).not.toContain('最近这天'); expect(r.note).toContain('12月29日更近');
  });
  it('出行：头一个是杨公忌那天的，七天里有一样好的先给不逢的', () => {
    const rows = cardRows({ top: 0, flat: 2, days: [day('2026-12-29'), day('2026-12-31')], best: day('2026-12-29'), year: { near: day('2027-01-20', '次吉'), lead: day('2027-01-20', '次吉') } } as never, o('chuxing'));
    expect(rows[0].day.date).toBe('2026-12-31');
  });
});
