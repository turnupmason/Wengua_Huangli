// @vitest-environment jsdom
/** 「换一天」全跑一遍（34h-1）：定 → 加到日历 → 换 → 只剩一条、是新的那天，叫法不变，提醒、日历文件都换了，旧的那条叫他删。资料全是虚构的。 */
import { cleanup, fireEvent, render } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { EVENT_LIST, HIDDEN_EVENTS, PICK_COUNT, showLabel, type EventId } from '../src/domain/almanacShared';
import { dayName } from '../src/domain/countdown';
import { oldDay, putAsk } from '../src/services/homeLine';
import { pickedPlan } from '../src/services/homePlan';
import { calIn } from '../src/services/nextAsk';
import { pickedIcs } from '../src/services/pickedIcs';
import { comingDates, markCal, readPicked, setPicked } from '../src/services/picked';
import { keepFromUrl } from '../src/ui/AddToCalendar';
import { PickThis } from '../src/ui/PickedDays';
import { see, setup, store, tap, tick } from './one-voice/kit';

const T = '2026-12-22', A = '2027-02-11', B = '2027-02-13', C = '2027-02-20';
beforeAll(async () => { await setup(); vi.setSystemTime(new Date(2026, 11, 22, 9, 20)); });
/** 这会儿记着的几天：叫法＋日期。 */
const now = () => comingDates(T).map((x) => `${x.name} ${x.date}`);
/** 提醒和日历文件里各是哪几天。 */
const out = async () => { const xs = comingDates(T); return { plan: (await pickedPlan(T)).map((x) => x.date), ics: (await pickedIcs(xs, {})).map((x) => x.date) }; };

describe('选日子里每件事各换一回', () => {
  const evs = EVENT_LIST.map((x) => x.id).filter((e) => !HIDDEN_EVENTS.includes(e));
  it('一件不落', () => expect(evs.length).toBe(PICK_COUNT));
  it.each(evs)('%s', async (e: EventId) => {
    store({});
    const label = showLabel(EVENT_LIST.find((x) => x.id === e)!.label), name = dayName(e, label);
    setPicked(e, A); markCal(e, A, '');
    const r = render(<PickThis event={e} date={B} label={label} from={e === 'kaoshi' ? A : undefined /* 考试没说要换的，当又一门，不给「换成」（盲审五 w55f-1） */} />);
    fireEvent.click([...r.container.querySelectorAll('button')].find((b) => /^换成\d/.test(b.textContent ?? ''))!);
    cleanup();
    expect(now()).toEqual([`${name} ${B}`]);
    expect(oldDay({ name, event: e, date: B })).toBe(A);
    expect(await out()).toEqual({ plan: [B], ics: [B] });
  });
});

/** 从那天的卡片点「换一天」，月历上点新的那天，再点「换成这天」。 */
const swap = (to: string) => async (c: HTMLElement) => {
  await tap(/^换一天$/)(c);
  for (let i = 0; i < 300 && !c.querySelector(`[data-date="${to}"]`); i++) await tick();
  fireEvent.click(c.querySelector(`[data-date="${to}"]`)!);
  await tap(/^换成\d/)(c);
};
describe('走自己那套的，从卡片点「换一天」走到底', () => {
  /** [叫法, 事项]：搜这几个字进来定的。 */
  const own: [string, EventId][] = [['回老家', 'chuxing'], ['返程', 'chuxing'], ['考试', 'kaoshi'], ['面试', 'kaoshi'], ['复查', 'qiuyi'], ['钓鱼', 'diaoyu'], ['领证', 'jiaqu'], ['签合同', 'qiyue'], ['过户', 'qiyue']];
  it.each(own)('%s', async (name, e) => {
    let got: unknown;
    const p = await see(`#/pick?e=${e}&m=2027-02&d=${A}${name === '领证' ? '&lz=1' : ''}`, {
      ls: { 'huangli.picked.v1': { [e]: [A] }, 'huangli.picked.info.v1': { [`${e}|${A}`]: { a: T, c: 1, h: '', ...(name === dayName(e, showLabel(EVENT_LIST.find((x) => x.id === e)!.label)) ? {} : { n: name }) } } },
      act: async (c) => { await swap(B)(c); got = [now(), comingDates(T).map(oldDay), await out()]; }, tag: name,
    });
    expect(got).toEqual([[`${name} ${B}`], [A], { plan: [B], ics: [B] }]);
    expect(p.txt).toContain('手机日历里还有原来2月11日那条，会照响，记得删掉。');
  }, 60000);
  it('去程换一天，返程照旧；返程换一天，去程照旧，叫法都不变', async () => {
    const ls = { 'huangli.picked.v1': { chuxing: [A, C] }, 'huangli.picked.info.v1': { [`chuxing|${A}`]: { a: T, n: '回老家' }, [`chuxing|${C}`]: { a: T, n: '返程' } } };
    let got: string[] = [];
    await see(`#/pick?e=chuxing&m=2027-02&d=${A}`, { ls, act: async (c) => { await swap(B)(c); got = now(); } });
    expect(got).toEqual([`回老家 ${B}`, `返程 ${C}`]);
    await see(`#/pick?e=chuxing&m=2027-02&d=${C}`, { ls, act: async (c) => { await swap('2027-02-21')(c); got = now(); } });
    expect(got).toEqual([`回老家 ${A}`, '返程 2027-02-21']);
    // 没说换哪趟的（直接翻到那天）：两趟各一颗，写明换掉哪天
    store({ ls });
    const r = render(<PickThis event="chuxing" date="2027-02-21" label="出行远行" />);
    expect([...r.container.querySelectorAll('.pick-this > button')].map((b) => b.textContent)).toEqual(['2月11日那天换成这天', '2月20日那天换成这天', '再加这天，记成返程', '不是回程，再出一趟']);
    cleanup();
  }, 60000);
});

describe('年后开工、辞职：记在自己那一格', () => {
  const kept = (name: string, date: string) => ({ [name]: [{ name, date, hash: `#/pick?e=${name === '辞职' ? 'shangren' : 'kaiye'}&n=${encodeURIComponent(name)}&d=${date}` }] });
  it('加到日历，不再另记一份', () => {
    store({ ls: { 'huangli.kept.v1': kept('年后开工', A) } });
    expect(keepFromUrl(`https://x/huangli/app#/pick?e=kaiye&n=${encodeURIComponent('年后开工')}&d=${A}&from=cal`, '年后开工')).toBe('');
    expect(readPicked()).toEqual({});
  });
  it('年后开工 初六换到初八：页上、「我的」只剩初八，说清手机日历里旧的那条；点「删好了」就收', async () => {
    let got: unknown;
    // 以前点过「加到日历」的，存着两份：两份一起换
    const p = await see(`#/pick?e=kaiye&n=${encodeURIComponent('年后开工')}&d=${A}`, {
      ls: { 'huangli.kept.v1': kept('年后开工', A), 'huangli.picked.v1': { kaiye: [A] }, 'huangli.picked.info.v1': { [`kaiye|${A}`]: { n: '年后开工', c: 1, h: '', a: T } }, 'huangli.nextask.v1': { [`历|年后开工|${A}`]: T } },
      act: async (c) => {
        await tap(/^换一天$/)(c);
        for (let i = 0; i < 300 && !/初八/.test(c.querySelector('.own-days li:nth-child(1)')?.textContent ?? '') && !/初八/.test(c.textContent ?? ''); i++) await tick();
        const row = [...c.querySelectorAll('.own-days li')].find((x) => /2月13日/.test(x.textContent ?? ''))!;
        fireEvent.click(row.querySelector('button')!);
        await tap(/^换成\d/)(c); // 34h-1：换日子时钮叫「换成这天」，和别的事一样
        got = [now(), comingDates(T).map((x) => calIn(x)), await out()];
      },
    });
    expect(got).toEqual([[`年后开工 ${B}`], [false], { plan: [B], ics: [B] }]);
    expect(p.txt).toContain('年后开工已定 2月13日（周六）');
    expect(p.txt).toContain('手机日历里还有原来2月11日那条，会照响，记得删掉。');
  }, 60000);
  it('没放进过日历的，不提旧的那条；再换一回，叫他删的还是放进去的那天', () => {
    store({ ls: { 'huangli.kept.v1': kept('辞职', A) } });
    putAsk(`旧|辞职|${A}`, '2027-02-08');
    expect(oldDay({ name: '辞职', date: A })).toBe('2027-02-08');
    putAsk(`旧|辞职|${A}`, '');
    expect(oldDay({ name: '辞职', date: A })).toBeUndefined();
  });
});
