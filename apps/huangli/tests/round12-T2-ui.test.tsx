// @vitest-environment jsdom
/** 30 天验收第二次 T 组，今日页看得见的那些。生日、称呼虚构。 */
process.env.TZ = 'Asia/Shanghai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { answerOften, handleAlmanacRequest } from '../server/almanac';
import { digestOf } from '../server/digest';
import type { Jia } from '../src/services/jia';
import { afterCare, TodayView } from '../src/ui/TodayView';
import { useAsk } from '../src/ui/TodayExtras';

const at = (d: string, hm = '12:10') => vi.setSystemTime(new Date(`${d}T${hm}:00`));
beforeEach(() => {
  localStorage.clear();
  location.hash = '#/today';
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal('fetch', vi.fn(async (u: string | URL, init?: RequestInit) => {
    const url = new URL(String(u), 'http://x');
    if (url.pathname === '/api/almanac/often') { const r = answerOften(JSON.parse(String(init!.body))); return new Response(JSON.stringify(r.body), { status: r.status }); }
    if (url.pathname === '/api/almanac/digest') return new Response(JSON.stringify({ days: digestOf(url.searchParams.get('d')!, 35) }));
    const r = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body)) }, { supabaseUrl: '', supabaseAnonKey: '' });
    return new Response(JSON.stringify(r.body), { status: r.status });
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });
const jia = (j: Partial<Jia>) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我', single: true, ...j }] }));
const picked = (o: object, info?: object) => { localStorage.setItem('huangli.picked.v1', JSON.stringify(o)); if (info) localStorage.setItem('huangli.picked.info.v1', JSON.stringify(info)); };
const page = (d: string, hm?: string, onPick = vi.fn()) => { at(d, hm); return Object.assign(render(<TodayView date={d} onDate={() => {}} onPick={onPick} />).container, { onPick }); };
const T = (c: Element, s: string) => [...c.querySelectorAll(s)].map((x) => x.textContent ?? '').join('|').replace(/[\s\u2060\u200b]/g, '');
const until = (f: () => void) => waitFor(f, { timeout: 25000 });

describe('只填了坟向（19-D）', () => {
  it('写「按坟的朝向」，不写「我家」', async () => {
    localStorage.setItem('huangli.fen', '"子"');
    const c = page('2026-12-24', '09:00');
    // 第三十三批第 1 组：这句挪进「其余 N 件事」里头，点开才看
    await until(() => expect(c.querySelector('.leaf-rest')).not.toBeNull());
    const more = c.querySelector<HTMLDetailsElement>('.leaf-rest')!;
    more.open = true; fireEvent(more, new Event('toggle'));
    await until(() => expect(T(c, '.leaf-rest')).toMatch(/扫墓祭墓，按坟的朝向不算吉日/));
  }, 60_000);
});

describe('首句', () => {
  it('日子吉利、自己三件缓一缓：首句跟着说缓的那格，不说诸事顺（N08-2、D-0044）', async () => {
    jia({ birth: '1998-03-08' });
    const c = page('2026-12-30', '06:15'); // 1.43.0 换例：原例 2002-05-20 生的人 12月24日，请客从上吉降成凶，那天没有宜的事了
    await until(() => expect(T(c, '.leaf-sum')).toMatch(/^今天理发、请客吃饭不错，挑13–15点。只是花钱缓一缓：/));
    expect(T(c, '.fm-four').match(/缓一缓/g)!.length).toBeGreaterThanOrEqual(3);
  }, 60_000);
  it('胎神在厨房那天，宜里不举修厨房（L05-A）', async () => {
    jia({ single: undefined, birth: '1993-10-12', nvBirth: '1995-04-09', self: '女', pregnant: true, kids: [{ name: '宝宝', birth: '2027-02-03' }] } as Partial<Jia>);
    const c = page('2026-12-23', '08:10');
    await until(() => expect(T(c, '.leaf-tai')).toMatch(/厨/));
    await until(() => expect(T(c, '.leaf-yiji')).toMatch(/买房置产/));
    expect(T(c, '.leaf-yiji')).not.toMatch(/修厨房/);
    expect(T(c, '.leaf-sum')).not.toMatch(/安床/);
  }, 60_000);
});

describe('办完以后', () => {
  it('手术后首屏说一次，接「约了复查，记一下」；理发、洗头先养着（r10-A、r10-C）', async () => {
    jia({ birth: '1993-07-19' });
    picked({ qiuyi: ['2027-01-18', '2027-01-19'] }, { 'qiuyi|2027-01-18': { n: '近视手术', t: '平' }, 'qiuyi|2027-01-19': { n: '复查', t: '平' } });
    const c = page('2027-01-21', '10:30');
    await until(() => expect(T(c, '.today-quick')).toMatch(/理发先养着/));
    expect(afterCare('2027-01-21')).toBe('这阵子眼睛别进水，哪天能洗头问医院。'); // 首页不写是什么手术（N23g-1）
    await until(() => expect(c.textContent!.match(/这阵子眼睛别进水/g)).toHaveLength(1)); // 日子牌出来以后才有
    expect(T(c, '.leaf')).not.toMatch(/近视手术/);
    expect(T(c, '.leaf-yiji > .is-yi')).toMatch(/^宜/);
    expect(T(c, '.leaf-yiji > .is-yi')).not.toMatch(/理发|洗头/);
    await until(() => expect(T(c, '.leaf-ahead')).toMatch(/明天周五，十五。/));
    await until(() => expect(c.textContent!.match(/拜神的先备好|拜神、上香、吃斋的先备好/g)).toHaveLength(1)); // L04-B，只说一回
    await until(() => expect(T(c, '.fm-ahead')).toMatch(/往后几天/));
    expect(T(c, '.fm-ahead')).not.toMatch(/理发/);
    fireEvent.click([...c.querySelectorAll('button')].find((b) => /约了下回/.test(b.textContent!))!);
    expect(c.onPick).toHaveBeenCalledWith('qiuyi', '');
  }, 60_000);
});

describe('常看', () => {
  it('没有好时辰的不说「不合适」，和选日子「平，可以签」一致（L01-C）；除夕到初三不推理发、签约（N03-5）', async () => {
    jia({ birth: '1996-08-17' });
    localStorage.setItem('huangli.often', JSON.stringify(['titou', 'qiyue']));
    const c = page('2027-01-05');
    await until(() => expect(T(c, '.today-often-head')).toMatch(/^最近的一天/) /* 交节那天上面刚说「照原来的时间就行」，标题不叫人改天（r14-7） */);
    await until(() => { const x = T(c, '.today-quick button'); expect(x).not.toMatch(/…/); expect(x).toMatch(/日(上吉|次吉|平)/); });
    expect(T(c, '.today-quick button')).not.toMatch(/2月[5-8]日/);
  }, 60_000);
  it('出远门没有好钟点的「平」照常走：写「平」，不写「另挑」，也不说今天都不合适（32i-2）', async () => {
    jia({ birth: '1996-08-17' });
    const c = page('2027-01-05');
    await until(() => expect(T(c, '.today-quick button')).toMatch(/出远门平/));
    expect(T(c, '.today-often-head')).toMatch(/^今天常看/);
    expect(T(c, '.today-quick')).not.toMatch(/出远门这天没有合适的时辰/);
  }, 60_000);
  it('考试就是今天：不挂在「都不合适」底下，首句说（N01-7）', async () => {
    picked({ kaoshi: ['2026-12-25'] });
    localStorage.setItem('huangli.often', JSON.stringify(['chuxing', 'titou', 'kaoshi', 'banjia']));
    const c = page('2026-12-25', '08:15');
    await until(() => expect(T(c, '.today-often-head')).toMatch(/最近的一天/));
    expect(T(c, '.today-often-head')).not.toMatch(/都不合适/); // 考试就在今天，不泼冷水（第十五轮 C1）
    expect(T(c, '.today-quick button')).not.toMatch(/考试/);
    expect(T(c, '.today-hero')).not.toMatch(/考试/);
    await until(() => expect(T(c, '.leaf-sum')).toMatch(/考试/));
  }, 60_000);
});

describe('时辰盘', () => {
  it('头一次没取到，自己再试一次，不先说连不上（L02-E）', async () => {
    const real = globalThis.fetch;
    let n = 0;
    vi.stubGlobal('fetch', vi.fn(async (u: string | URL, init?: RequestInit) => (String(u).includes('/ziliao') && !n++ ? new Response('{}', { status: 503 }) : real(u, init))));
    const c = page('2027-03-09');
    let seen = false;
    await until(() => { seen ||= /暂时连不上/.test(T(c, '.today-hours')); expect(T(c, '.zl-clock')).toMatch(/子时/); });
    expect(n).toBeGreaterThan(1);
    expect(seen).toBe(false);
  }, 60_000);
  it('好时辰都要避开跑长途的，照实说还有哪几个（L03-E）；晚上还有亥时的写「白天的好时辰已过」（N01-6）', async () => {
    let c = page('2026-12-29', '14:00');
    await until(() => expect(T(c, '.today-hours .zl-sum')).toMatch(/最好.*挑申时.*出远门.*避开 ?15–19 ?点/));
    expect(T(c, '.today-hours')).not.toMatch(/好时辰都已过/);
    expect(T(c, '.zl-clock')).toMatch(/长途避/);
    cleanup();
    c = page('2026-12-23', '21:15');
    await until(() => expect(T(c, '.today-hours .zl-sum')).toMatch(/白天的好钟点过了/));
  }, 60_000);
});

describe('一次只问一件', () => {
  const Q = ({ id, on = true, before }: { id: string; on?: boolean; before?: string[] }) => (useAsk(id, on, before) ? <i>{id}</i> : null);
  const All = ({ picked = false, daily = true }) => <><Q id="picked" on={picked} /><Q id="daily" on={daily} before={['picked', 'back']} /><Q id="shun" before={['back', 'daily']} /></>;
  it('每晚说一声问着，顺不顺让着；答完了轮到它；昨天那件事问着，每晚说一声也让着', () => {
    const { container: c, rerender } = render(<All />);
    expect(c.textContent).toBe('daily');
    rerender(<All daily={false} />);
    expect(c.textContent).toBe('shun');
    rerender(<All picked />);
    expect(c.textContent).toBe('pickedshun'); // 一个在最上面，一个在第二屏
  });
  it('定在今天理发的：宜忌里照样列理发，首句先说这件事', async () => {
    picked({ titou: ['2027-01-21'] });
    const c = page('2027-01-21', '10:30');
    await until(() => expect(T(c, '.leaf-sum')).toMatch(/理发/));
    await until(() => expect(T(c, '.leaf-yiji > .is-yi')).toMatch(/理发/));
  }, 60_000);
});
