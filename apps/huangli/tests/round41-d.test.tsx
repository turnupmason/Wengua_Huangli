// @vitest-environment jsdom
/** 第十一轮桃子、晴晴两份走查的毛病，整页打开看。资料全是虚构的。 */
import { cleanup, fireEvent, render } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { askToReview, readAsks, seenAsk } from '../src/domain/asks';
import { setAnswer } from '../src/services/homeLine';
import { calSays } from '../src/services/nextAsk';
import { anyKept, wasWiped } from '../src/services/stays';
import { Feel } from '../src/ui/Feel';
import { Together } from '../src/ui/Nexts';
import { land } from '../src/ui/stay';
import { see, settle, setup, tap } from './one-voice/kit';
process.env.TZ = 'Asia/Shanghai';
beforeAll(setup);

let k = 0;
const plain = (s = '') => s.replace(/[\u2060\u200b\u00a0\s]/g, '');
const open = (at: string, hash: string, ls: Record<string, unknown> = {}, act?: (c: HTMLElement) => Promise<void> | void) => { vi.setSystemTime(new Date(at)); return see(hash, { member: true, tag: `r41d${k++}`, ls, act }); };
const EXAM = '#/pick?e=kaoshi&m=2026-12&d=2026-12-27&n=考研&from=cal';

it('首页问占问准不准：一件只问一天，没答也不再念（r06h-4）', () => {
  localStorage.setItem('huangli.asks', JSON.stringify([{ q: '考研能不能过', date: '2026-12-23', time: '22:50', gong: '空亡', at: '2026-12-23' }]));
  const day = ['2026-12-29', '2026-12-30', '2026-12-31'].map((d) => { const x = askToReview(d); if (x) { seenAsk(x.ask, d); expect(askToReview(d)).not.toBeNull(); /* 当天再开还在 */ } return !!x; });
  expect(day).toEqual([true, false, false]);
  expect(readAsks()).toHaveLength(1);
});

it('放进日历前说有几条：三天以内一条条写，不让人对着「上面列的」去数（06i-4）', () => {
  vi.setSystemTime(new Date('2026-12-23T22:30'));
  const pick = (ds: string[]) => { localStorage.clear(); localStorage.setItem('huangli.picked.v1', JSON.stringify({ kaoshi: ds })); localStorage.setItem('huangli.picked.info.v1', JSON.stringify(Object.fromEntries(ds.map((d) => [`kaoshi|${d}`, { n: '考研' }])))); };
  pick(['2026-12-26', '2026-12-27']);
  const at = (d: string) => ({ name: '考研', date: d, event: 'kaoshi' as const });
  expect(plain(calSays([at('2026-12-26'), at('2026-12-27')], true))).toMatch(/^会放进去2天：12月26日（周六）考研；12月27日（周日）考研。12月28日（周一）还会提醒/);
  pick([26, 27, 28, 29].map((d) => `2026-12-${d}`));
  expect(plain(calSays([26, 27, 28, 29].map((d) => at(`2026-12-${d}`)), true))).toMatch(/^上面这4天都放进去。12月30日（周三）还会提醒/);
});

describe('从日历点「考研」那条进来', () => {
  it('还没出：说哪天再问，跟着一颗放进手机日历（06i-2）', async () => {
    const p = await open('2027-02-22T10:05', EXAM, {}, tap(/^还没出$/));
    expect(plain(p.txt)).toMatch(/好，2月25日（周四）再问一声。现在出了放进手机日历，到时提醒/);
  });
  it('出了、后面还有面试：问哪所学校，不问哪家公司（06i-5）', async () => {
    const p = await open('2027-02-22T10:05', `#/pick?e=kaoshi&m=2027-03&d=2027-03-20&n=${encodeURIComponent('面试')}`, { 'huangli.nextask.v1': { '考研|2026-12-27': 'x' } }, (c) => { ask = c.innerHTML; });
    expect(p.where).toBeTruthy(); expect(plain(ask)).toMatch(/哪所学校/); expect(plain(ask)).not.toMatch(/哪家面试|某某公司/);
  });
});
let ask = '';

describe('考完回过家的（06i-3、晴晴的建议）', () => {
  const LS = { 'huangli.picked.v1': { kaoshi: '2026-12-27', chuxing: '2027-01-08' }, 'huangli.picked.info.v1': { 'kaoshi|2026-12-27': { n: '考研', a: '2026-12-23' }, 'chuxing|2027-01-08': { n: '回家', a: '2026-12-27' } }, 'huangli.after.v1': { '考研|2026-12-27': 'seen' }, 'huangli.nextask.v1': { '考研|2026-12-27': 'x' } };
  it('到家了，接着只问开学哪天', async () => {
    const p = await open('2027-01-09T12:00', '#/today', LS, tap(/^(到家了|顺利|都顺)$/));
    expect(p.txt).toMatch(/开学哪天？/); expect(p.txt).not.toMatch(/哪天回家/);
  });
});

it('定了哪天表白：没到、没说成了的不问「哪天在一起的」；成了的日子替他填好（05i-2、05i-3）', () => {
  vi.setSystemTime(new Date('2026-12-24T21:00'));
  localStorage.clear();
  localStorage.setItem('huangli.ta.v1', JSON.stringify({ name: '学长', mate: true }));
  localStorage.setItem('huangli.kept.v1', JSON.stringify({ meet: [{ name: '表白', date: '2026-12-25' }] }));
  const text = () => { const r = render(<Together name="学长" />), t = r.container.innerHTML; cleanup(); return t; };
  expect(text()).toBe('');
  vi.setSystemTime(new Date('2026-12-27T21:00'));
  expect(text()).toBe('');
  setAnswer({ name: '表白', date: '2026-12-25' }, 'ok');
  const r = render(<Together name="学长" />);
  expect(plain(r.container.innerHTML)).toMatch(/哪天在一起的/); expect(r.container.textContent).not.toMatch(/对象吗/);
  fireEvent.click([...r.container.querySelectorAll('button')].find((b) => /哪天在一起/.test(b.textContent!))!);
  expect([...r.container.querySelectorAll('input')].map((x) => x.value).join()).toMatch(/2026\D*12\D*25/); cleanup();
});

it('资料被 Safari 清掉的：同一个标签页回来说得出原因，新开的、资料还在的不说（05i-1）', async () => {
  localStorage.clear(); history.replaceState({ mine: true }, '', '#/today');
  expect(wasWiped()).toBe(true);
  localStorage.setItem('huangli.jia.v2', '{}');
  expect([anyKept(), wasWiped()]).toEqual([true, false]);
  localStorage.clear(); history.replaceState(null, '', '#/today');
  expect(wasWiped()).toBe(false);
});

it('存文件时代码自己点的那条链接在页底，不当成人点的，页面不往下滑', async () => {
  const by = vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
  let tall = 1000; const h = vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockImplementation(() => tall);
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  render(<Feel />); await settle(document.body);
  const click = async (dl: boolean) => {
    by.mockClear(); tall = 1000;
    const a = document.createElement('a'); a.href = '#x'; if (dl) a.download = 'x.ics'; a.getBoundingClientRect = () => ({ top: 3000, bottom: 3020, left: 0, right: 9, width: 9, height: 20 }) as DOMRect;
    a.addEventListener('click', (e) => e.preventDefault()); document.body.append(a); a.click(); a.remove(); tall = 1200;
    await new Promise((r) => setTimeout(r, 700)); return by.mock.calls.some(([x]) => (x as ScrollToOptions).top! > 1000);
  };
  expect([await click(true), await click(false)]).toEqual([false, true]);
  by.mockRestore(); h.mockRestore(); cleanup(); vi.unstubAllGlobals();
});

it('从日历点进来停的那块：上面的字晚到，照着再停一次；手一碰就放开（06i-1）', async () => {
  let fire = () => {};
  vi.stubGlobal('ResizeObserver', class { constructor(f: () => void) { fire = f; } observe() {} disconnect() {} unobserve() {} });
  const { useStay } = await import('../src/ui/stay');
  const Box = () => { const r = { current: document.body }; useStay(r); return null; };
  const v = render(<Box />), go = vi.fn();
  await settle(document.body);
  land(go); expect(go).toHaveBeenCalledTimes(1);
  fire(); expect(go).toHaveBeenCalledTimes(2);
  dispatchEvent(new Event('touchstart')); fire(); expect(go).toHaveBeenCalledTimes(2);
  v.unmount(); vi.unstubAllGlobals();
});
