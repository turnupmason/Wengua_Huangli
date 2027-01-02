// @vitest-environment jsdom
/** 第十一轮 T 组，首页收尾：忌栏和一句话同一份、办事地只管一件事、一天只问一句、左右滑换天、「去填」停在表单。资料虚构。 */
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { answerOften, handleAlmanacRequest, leafAnswer } from '../server/almanac';
import { digestOf } from '../server/digest';
import { chosenZone, EVENT_LIST, eventWhere, setEventWhere, showLabel, type EventId } from '../src/domain/almanacShared';
import { leafSummary, smallBad, smallMissing } from '../src/domain/plain';
import { dayTip, plainTip } from '../src/domain/dayTip';
import { nice } from '../src/domain/digest';
import { leafDay } from '../src/domain/leafDay';
import { nianOf, pubSay, talkOf } from '../src/domain/talk';
import { homeNow } from '../src/services/digest';
import { dayLead } from './lead-help';
import { fetchOften } from '../src/services/api';
import { AlmanacLeaf } from '../src/ui/AlmanacLeaf';
import { EventZoneNote, WhereLine } from '../src/ui/common';
import { TodayView } from '../src/ui/TodayView';

const TODAY = '2026-12-22';
const add = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
let often: { items: unknown[] }[] = [];
beforeAll(() => import('../src/services/homePlan').then(() => {})); // 几块同时头一回取它，vitest 会交出没装齐的（它们互相引用；真浏览器不会）
beforeEach(() => {
  localStorage.clear(); often = [];
  location.hash = '#/today';
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${TODAY}T10:00:00`) });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal('fetch', vi.fn(async (u: string | URL, init?: RequestInit) => {
    const url = new URL(String(u), 'http://x');
    if (url.pathname === '/api/almanac/often') { const b = JSON.parse(String(init!.body)); often.push(b); const r = answerOften(b); return new Response(JSON.stringify(r.body), { status: r.status }); }
    if (url.pathname === '/api/almanac/digest') return new Response(JSON.stringify({ days: digestOf(url.searchParams.get('d')!, 35) }));
    const r = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body)) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
    return new Response(JSON.stringify(r.body), { status: r.status });
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });
const page = (date: string, onDate = () => {}) => render(<TodayView date={date} onDate={onDate} onPick={() => {}} member />);

describe('宜搬家那天晚上再看', () => {
  it('2027-01-23 晚上 8 点：不再叫人搬家挑中午，写好时辰已过；上午看照旧给钟点', async () => {
    vi.setSystemTime(new Date('2027-01-23T20:00:00'));
    const r = page('2027-01-23');
    await waitFor(() => expect(r.container.querySelector('.leaf-hours')?.textContent).toMatch(/搬家的好时辰已过/), { timeout: 15000 });
    expect(r.container.querySelector('.today-hours')!.textContent).toMatch(/搬家今天的好时辰已过。/);
    cleanup();
    vi.setSystemTime(new Date('2027-01-23T08:00:00'));
    const m = page('2027-01-23');
    await waitFor(() => expect(m.container.querySelector('.leaf-hours')?.textContent).toMatch(/搬家挑\S+时/), { timeout: 15000 });
  }, 40000);
});

describe('一句话说不宜的，忌栏里都有（r27-7）', () => {
  const NAME: Record<string, string> = { 理发: '理发剃头', 洗澡: '洗头沐浴' };
  it('逐天 60 天：理发、洗澡判不宜的，补进忌栏；看病、考试日子改不了，不补、也不说不宜，书上已列的不重复', () => {
    for (let i = 0; i < 60; i++) {
      const f = leafAnswer(add(TODAY, i));
      const add2 = smallMissing(f.ji, f.tiers);
      for (const x of smallBad(f.tiers).filter((y) => NAME[y])) expect([...f.ji, ...add2].some((j) => j.startsWith(NAME[x].slice(0, 2))), `${f.date} ${x}`).toBe(true);
      expect(add2.filter((x) => f.ji.includes(x) || /^(求医|考试)/.test(x)), f.date).toEqual([]);
      for (const day of ['今天', '这天'] as const) expect(leafSummary(f.huangHei, f.yi, f.ji, day, f.tiers, [], { smallWhy: f.smallWhy }).text, f.date).not.toMatch(/(看病|考试|求医|出行)[^；。]*(不宜|都忌)/);
    }
  });
  // D-0042 第二节第 3 条（30 天验收 L02-6）：洗澡天天洗，不当一件忌说：不进首句，忌栏收进「展开」
  it('2027-01-23 照原步骤：一句话不说洗澡，忌栏先列的也没有它；考试照常去；诸事不宜的 12-22，忌栏只说理发', async () => {
    const r = render(<AlmanacLeaf date="2027-01-23" brief member home={homeNow(TODAY)} />);
    await waitFor(() => expect(r.container.querySelector('.leaf-sum')?.textContent).toMatch(/^这天日子吉利，[^。]*理发、请客吃饭/) /* 1.43.0：宴客也成了上吉，排到搬家前面； 这天尾牙，没有店、不拜神的不拿它打头（N23g-7） */, { timeout: 8000 });
    expect(r.container.querySelector('.leaf-sum')!.textContent).not.toContain('洗澡');
    expect([...r.container.querySelectorAll('.is-ji li')].map((x) => x.textContent).join()).not.toMatch(/洗头沐浴/);
    cleanup();
    const b = render(<AlmanacLeaf date={TODAY} brief member />);
    await waitFor(() => expect(b.container.querySelector('.leaf-ji-lead')?.textContent).toMatch(/大事都不宜，理发也改天。/), { timeout: 8000 });
  }, 20_000);
  it('没有大事可办的日子，先给书里当天点名的一件小事，和小组件同一件；没有的才按建除说', () => {
    let named = 0;
    for (let i = 0; i < 60; i++) {
      const f = leafAnswer(add(TODAY, i)), x = leafDay(f);
      const s = dayLead(f);
      if (dayTip(f).q) named += 1;
      if (nice(x.yi).length || nianOf(x)) continue; // 过年四天；有平常人会办的宜，先说它（N09-新2）
      expect(s, f.date).toContain(talkOf(x, undefined).tip!.t); // 收拾、清东西的两周只说两回，那天换一件，小组件也换（D-0044）
    }
    expect(named).toBeGreaterThan(15);
  });
});

describe('按北京时间只管选的那件事（r12-3）', () => {
  beforeEach(() => { vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({ timeZone: 'America/Los_Angeles', locale: 'zh-CN' } as Intl.ResolvedDateTimeFormatOptions); });
  afterEach(() => vi.restoreAllMocks());
  it('婚嫁单选北京，别的事和今日页照旧；坏数据、清掉都跟回全部的', () => {
    setEventWhere(['jiaqu'], 'cn');
    expect(chosenZone('jiaqu')).toBe('Asia/Shanghai');
    expect(chosenZone('banjia')).toBeUndefined();
    expect(chosenZone('')).toBeUndefined();
    location.hash = '#/pick?e=jiaqu&m=2027-03&d=2027-03-06';
    expect(chosenZone()).toBe('Asia/Shanghai');
    location.hash = '#/today';
    expect(chosenZone()).toBeUndefined();
    setEventWhere(['jiaqu'], null);
    expect(eventWhere('jiaqu')).toBeUndefined();
    localStorage.setItem('huangli.where.event.v1', '["坏"');
    expect(chosenZone('jiaqu')).toBeUndefined();
  });
  it('常看的几件分开问：搬家按北京、别的按当地，结果还是照原来的次序', async () => {
    setEventWhere(['banjia'], 'cn');
    const r = await fetchOften('2026-12-24', 1, (['banjia', 'chuxing', 'titou'] as EventId[]).map((e) => ({ e })));
    expect(often).toHaveLength(2);
    expect(often.map((x) => x.items.length).sort()).toEqual([1, 2]);
    expect(r.days[0].tiers).toHaveLength(3);
    expect(r.days[0].tiers.every((t) => !!t.tier)).toBe(true);
  });
  it('选日子那天上说清只改这件事；今日页上的写「以后全部」；改了能退回', () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { ...location, hash: '#/pick?e=jiaqu&m=2027-03&d=2027-03-06', reload });
    const a = render(<WhereLine />);
    expect(a.container.textContent).toMatch(/这件事按北京时间/);
    expect(a.container.textContent).not.toMatch(/以后全部/);
    cleanup();
    vi.stubGlobal('location', { ...location, hash: '#/today', reload });
    const b = render(<WhereLine />);
    expect(b.container.textContent).toMatch(/以后全部按北京时间/);
    cleanup();
    setEventWhere(['jiaqu'], 'cn');
    const c = render(<EventZoneNote events={['jiaqu', 'banjia']} names="婚嫁" />);
    expect(c.container.textContent).toMatch(/婚嫁按北京时间算，别的照你这边的钟点.*改回/);
    fireEvent.click(c.container.querySelector('button')!);
    expect(eventWhere('jiaqu')).toBeUndefined();
  });
});

describe('一天只问一句（r39-2）', () => {
  const asks = JSON.stringify([{ q: '今天面试顺不顺', date: '2026-12-21', time: '10:00', gong: '小吉', at: '2026-12-21', head: '和和气气，好商量' }]);
  it('没有事情要问：问昨天那一课；标了就记下、不再问', async () => {
    localStorage.setItem('huangli.asks', asks);
    const r = page(TODAY);
    await waitFor(() => expect(r.container.querySelector('.today-ask-back')?.textContent).toMatch(/昨天问的考试/), { timeout: 8000 });
    fireEvent.click([...r.container.querySelectorAll('.today-ask-back button')].find((b) => b.textContent === '准')!);
    expect(JSON.parse(localStorage.getItem('huangli.asks')!)[0].hit).toBe(true);
  }, 15_000);
  it('昨天搬了家：先问搬家，占问那句当天不出（答完也不出），第二天再问', async () => {
    localStorage.setItem('huangli.asks', asks);
    localStorage.setItem('huangli.picked.v1', JSON.stringify({ banjia: ['2026-12-21'] }));
    const r = page(TODAY);
    expect(r.container.querySelector('.today-picked')?.textContent).toMatch(/昨天搬家，顺利吗/);
    await act(async () => { await new Promise((x) => setTimeout(x, 300)); });
    expect(r.container.querySelector('.today-ask-back')).toBeNull();
    cleanup();
    localStorage.setItem('huangli.after.v1', JSON.stringify({ '搬家|2026-12-21': 'good' }));
    const again = page(TODAY);
    await act(async () => { await new Promise((x) => setTimeout(x, 300)); });
    expect(again.container.querySelector('.today-ask-back')).toBeNull();
    cleanup();
    vi.setSystemTime(new Date('2026-12-23T10:00:00'));
    const next = page('2026-12-23');
    await waitFor(() => expect(next.container.querySelector('.today-ask-back')?.textContent).toMatch(/前天问的/), { timeout: 8000 });
  }, 20_000);
});

describe('手势和「去填」', () => {
  it('日卡上左右滑换天，竖着滑、在别处滑不换（r40-10）', async () => {
    const r = page(TODAY);
    await waitFor(() => expect(r.container.querySelector('.leaf-sum')).not.toBeNull(), { timeout: 8000 });
    const h = () => r.container.querySelector('h1')!.textContent;
    const drag = (el: Element, dx: number, dy: number) => { fireEvent.touchStart(el, { touches: [{ clientX: 300, clientY: 300 }] }); fireEvent.touchEnd(el, { changedTouches: [{ clientX: 300 + dx, clientY: 300 + dy }] }); };
    const leaf = r.container.querySelector('.leaf-sum')!;
    drag(leaf, 10, -200); drag(r.container.querySelector('.today-nav')!, -150, 0);
    expect(h()).toMatch(/12月22日/);
    drag(leaf, -150, 5);
    expect(h()).toMatch(/12月23日/);
    drag(r.container.querySelector('.leaf')!, 150, 5);
    expect(h()).toMatch(/12月22日/);
  }, 15_000);
  it('提醒页「去填」：上面陆续长高，表单滚回来；手一碰就不再动（r37-3）', async () => {
    const on = new Set<() => void>(); const grow = () => on.forEach((f) => f());
    vi.stubGlobal('ResizeObserver', class { constructor(public f: () => void) {} observe(el: Element) { if (el === document.body) on.add(this.f); } unobserve() {} disconnect() { on.delete(this.f); } });
    const { useStay } = await import('../src/ui/stay'); // 停在哪由 App 外壳的 useStay 管，这里单画今日页，替它挂上
    const Stay = () => { useStay({ current: document.body }); return null; };
    location.hash = '#/today?jia=1';
    await new Promise((x) => setTimeout(x, 20)); // 换地址那一下过去了，再画页面
    render(<Stay />);
    const clock = vi.spyOn(performance, 'now').mockReturnValue(1); // 只留十秒，电脑忙时画一屏就过了
    const r = page(TODAY);
    await waitFor(() => expect(r.container.querySelector('.today-jia')).not.toBeNull());
    const roll = Element.prototype.scrollIntoView as ReturnType<typeof vi.fn>;
    await act(async () => { await new Promise((x) => setTimeout(x, 60)); });
    const n = roll.mock.calls.length;
    expect(n).toBeGreaterThan(0);
    await act(async () => { grow(); await new Promise((x) => setTimeout(x, 60)); });
    expect(roll.mock.calls.length).toBeGreaterThan(n);
    fireEvent(window, new Event('touchstart'));
    const m = roll.mock.calls.length;
    await act(async () => { grow(); await new Promise((x) => setTimeout(x, 60)); });
    expect(roll.mock.calls.length).toBe(m);
    clock.mockRestore();
  }, 15_000);
});
describe('首屏那句和分享同一句', () => {
  it('60 天：没大事可办的日子，分享开头就是首屏「今天适合……」；节日、冲家里人的日子不加', async () => {
    const { leafAnswer } = await import('../server/almanac');
    const { todayShare, westOf } = await import('../src/domain/todayShare');
    let n = 0;
    for (let i = 0; i < 60; i++) {
      const d = new Date(Date.UTC(2026, 11, 22 + i)).toISOString().slice(0, 10);
      const f = leafAnswer(d);
      const page = dayLead(f);
      const s = todayShare(f, undefined, undefined, false, undefined, { say: pubSay(leafDay(f), talkOf(leafDay(f), undefined).tip) }).summary;
      if (!page || /^[^，。]{2,5}：/.test(s) || westOf(d)) continue; // 圣诞、情人节发出去的先说节日（38h-4）
      n++;
      // 宜哪几件、那件小事，和首屏同一个说法，只是「今天」写成「这天」（N25g-1）；「出远门另挑日子」那半句分享里另有「别的大事另挑」
      const plain = (t: string) => t.split(/[。；]|，也适合/)[0].replace(/今天|这天/g, '');
      expect([d, plain(s)]).toEqual([d, plain(page)]);
      expect(s, d).not.toMatch(/今天|吉利[^。]*。吉利的一天，宜|(理发|请客)[^。]*。宜[^。]*理发/);
    }
    expect(n).toBeGreaterThan(30); // 六十天里去掉过节、冲家里人的
  });
});
describe('同一天同一件小事', () => {
  it('60 天：按我家把几件小事降成凶，首屏说的小事仍和小组件同一件；只有这件自己不宜才换', () => {
    for (let i = 0; i < 60; i++) {
      const d = new Date(Date.UTC(2026, 11, 22 + i)).toISOString().slice(0, 10);
      const f = leafAnswer(d);
      const x = digestOf(d, 1)[0], w = x.p;
      const mine = { ...f.tiers, titou: '凶', qiuyi: '凶', ruxue: '凶', yanke: '凶' } as typeof f.tiers;
      const say = dayLead(f, { tiers: mine });
      if (nianOf(x) || x.e) continue; // 过年四天、有节俗的先说节俗
      const off = EVENT_LIST.some((e) => showLabel(e.label) === w.k && /凶/.test(mine?.[e.id] ?? ''));
      const p = talkOf({ ...x, yi: [], p: off ? plainTip(d, f.jianchu) : w }, undefined).tip!; // 小组件大字也取这一件
      expect([d, say]).toEqual([d, expect.stringContaining(p.t)]);
    }
  });
});
describe('出门先朝哪边、出门是「平」怎么说', () => {
  it('60 天：方位那句只照服务器的 step；两边都不宜的不叫人走（r27-3）', async () => {
    const { todayZiliao } = await import('../server/today-extra');
    const by = { 喜神: 0, 财神: 0, 不说: 0 };
    for (let i = 0; i < 60; i++) {
      const d = new Date(Date.UTC(2026, 11, 22 + i)).toISOString().slice(0, 10);
      by[todayZiliao(d).sections.find((x) => x.id === 'fangwei')!.step?.by ?? '不说']++;
    }
    expect(Object.values(by).every((n) => n > 5)).toBe(true);
    for (const f of ['TodayView', 'DayDetail']) {
      const src = (await import('node:fs')).readFileSync(`src/ui/${f}.tsx`, 'utf8');
      expect(src).not.toMatch(/domain\/chuxing'/); // 带历法库，不进首屏
      expect(src).toMatch(/朝(?:<span className="alm-nw">)?\$?\{(f\.)?step\.to\}/); // 2026-12-24：方位和小图包在一块不拆行，取的还是服务器的 step
    }
  });
});

describe('婚嫁没选新人生肖', () => {
  it('撕页头一句说要选生肖，「去选生肖」叫得动；通用说法降成小字；没定论不用好坏的颜色', async () => {
    const go = vi.fn();
    const { container } = render(<AlmanacLeaf date="2027-10-01" event="jiaqu" member needCouple={go} />);
    const p = await waitFor(() => { const x = container.querySelector('p.leaf-sum button'); if (!x) throw new Error('还没出'); return x.closest('p')!; });
    expect(p.textContent).toMatch(/^选上两位新人的生肖，才知道这天好不好；只知道一方也行。去选生肖/);
    expect(p.className).toContain('is-mid');
    expect(p.querySelector('small')?.textContent).toMatch(/^不论办什么事：/);
    fireEvent.click(p.querySelector('button')!);
    expect(go).toHaveBeenCalledTimes(1);
  });
});
