/** 第二十九批：30 天验收、界面和手感（2026-12-23） */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { see, setup } from './one-voice/kit';
import { bigLine } from '../src/domain/todayLead';
import type { Home } from '../src/domain/homeSay';

process.env.TZ = 'Asia/Shanghai';
beforeAll(setup);
const at = (d: string, h = 10) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${d}T${String(h).padStart(2, '0')}:00:00+08:00`)); };
const put = (o: Record<string, unknown>) => { localStorage.clear(); for (const [k, v] of Object.entries(o)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); };

describe('首页「理发改天」（N13g-4、N11g-9、N17g-7、N11g-12）', () => {
  const say = (date: string, titou: string, home?: Partial<Home>, h?: number) => bigLine({ date, ji: [] }, ['宴客'], { titou } as never, '', { home: { days: [], ...home } as unknown as Home, h });
  it('一件事都没问过的只在周六说；看过理发的照说；除夕到初三谁都不说', () => {
    expect(say('2026-12-23', '凶', { hairRare: true })).toBe('');
    expect(say('2026-12-26', '凶', { hairRare: true })).toMatch(/理发改天/);
    expect(say('2026-12-27', '凶', { hairRare: true }), '周日不再说一遍').toBe('');
    expect(say('2026-12-23', '凶', {})).toMatch(/理发改天/);
    for (const d of ['2027-02-05', '2027-02-06', '2027-02-08']) expect(say(d, '大凶', {}), d).toBe('');
  });
  it('能理的那天前面那句没提的，提一声，不靠前几天开没开过；不是吉日、下班以后不提', () => {
    expect(say('2026-12-29', '次吉', { hairRare: true })).toBe('理发可以。');
    expect(say('2026-12-29', '平')).toBe('');
    expect(say('2026-12-29', '次吉', {}, 19)).toBe('');
    expect(bigLine({ date: '2026-12-29', ji: [] }, ['理发'], { titou: '次吉' } as never, '今天宜理发。', {})).toBe('');
    expect(bigLine({ date: '2027-01-11', ji: [] }, ['宴客'], { titou: '平' } as never, '', { cut: '只有 7–9 点能用' })).toBe('理发只有 7–9 点能用。');
  });
  it('推的日子和「往后几天」一个叫法；最近的是「平」照实说能理，再给更好的', async () => {
    const { hairNext } = await import('../src/services/goodDays');
    const { weekday } = await import('../src/domain/forMe');
    at('2027-01-03'); put({ 'huangli.jia.v2': { cur: 0, sets: [{ name: '我', single: true, birth: '2003-05-19' }] } });
    const { aheadDay } = await import('../src/services/ahead');
    const x = await hairNext('2027-01-03'), first = (await aheadDay('2027-01-03', 'titou', { name: '我', single: true, birth: '2003-05-19' } as never, '2027-01-04'))!.d;
    expect(x).toMatch(/^(明天|下?周.|\d+月\d+日)( \d+–\d+ 点)?(可以|能理)/);
    if (first < '2027-01-11') expect(x).toContain(weekday(first, '2027-01-03'));
    at('2027-01-01', 21); put({ 'huangli.jia.v2': { cur: 0, sets: [{ name: '我', single: true, birth: '1993-11-08' }] } });
    const near = await aheadDay('2027-01-01', 'titou', { name: '我', single: true, birth: '1993-11-08' } as never, '2027-01-02');
    const y = await hairNext('2027-01-01');
    if (near && !/吉/.test(near.t)) expect(y).toMatch(/能理(，.+更好)?$/);
    else expect(y).toMatch(/可以/);
    // 只有清早能用的写明几点，再给一个白天的：2027-01-11 理发只有 7–9 点
    at('2027-01-10'); put({ 'huangli.jia.v2': { cur: 0, sets: [{ name: '我', single: true, birth: '1996-08-12' }] } });
    expect(await hairNext('2027-01-10')).toMatch(/^明天 7–9 点可以，下?周.也行$/);
  }, 60_000);
});

describe('排字（iPhone 上同一个字画两遍）', () => {
  it('断行点用零宽字符，不用 <wbr>；复制出来的字不变', async () => {
    at('2026-12-24');
    let n = [0, 0, 0];
    await see('#/today', { tag: '29-zw', ls: {}, act: async () => { const z = [...document.querySelectorAll('.zw')]; n = [[...document.querySelectorAll('wbr')].filter((w) => !w.nextElementSibling?.matches('.alm-nw, .leaf-week-fest') /* 后面整段不折行的两处，Zw 在 Safari 不断行，只能用 wbr */).length, z.length, z.filter((e) => e.textContent).length]; } });
    expect(n[0]).toBe(0);
    expect(n[1]).toBeGreaterThan(5);
    expect(n[2]).toBe(0);
  }, 60_000);
});
