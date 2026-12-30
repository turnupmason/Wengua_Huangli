// @vitest-environment jsdom
/** 第十一轮第 12 组：节气、节日的古书原话在各页上——一屏页抄走的字和屏上一字不差，首页、过年安排、典籍、检索都点得到。 */
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { setLang, toFan } from '../src/domain/fanti';
import { JIE, jieHash, jieText, quoted, srcOf } from '../src/domain/jieQuotes';
import { backLabel } from '../src/ui/dianji/DianjiBook';
import { JieFound, JieView } from '../src/ui/dianji/JieView';
import { JieMore } from '../src/ui/JieMore';
import { see, settle, setup, tick } from './one-voice/kit';

process.env.TZ = 'Asia/Shanghai';
let copied = '';
beforeAll(() => { setup(); vi.spyOn(navigator.clipboard, 'writeText').mockImplementation(async (t) => { copied = t; }); });
const at = (d: string) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${d}T10:05:00+08:00`)); };
afterEach(() => { cleanup(); setLang('jian'); localStorage.clear(); vi.useRealTimers(); });
const words = (e: Element | null) => (e?.textContent ?? '').replace(/\u2060/g, '').replace(/\u00a0/g, ' ');
const one = (k: string) => render(<JieView k={k} member={false} back={null} />).container;

describe('古书里的××', () => {
  it.each(Object.keys(JIE))('%s：日子、每条原话、出处，抄走的和屏上一字不差', async (k) => {
    at('2026-12-24');
    const c = one(k), li = [...c.querySelectorAll('.jie-list li')];
    fireEvent.click(c.querySelector('.jie-acts .is-main')!); await tick();
    for (const x of li) expect(copied).toContain(`${words(x.querySelector('blockquote'))}——${words(x.querySelector('a')).replace(' ›', '')}`);
    expect(copied).toBe(jieText(k, '2026-12-24'));
    expect(words(c.querySelector('h1'))).toBe(`古书里的${k}`);
    expect(words(c)).not.toMatch(/会员|免费|B\d{3}|整理|校勘|底本/); // 免费的人也看全，不放编号和校勘的话
  });
  it('看繁体原文、换回简体：抄走的跟着屏上走，下回还是这样', async () => {
    at('2026-12-24');
    let c = one('冬至');
    const btn = () => [...c.querySelectorAll<HTMLElement>('.jie-acts button')].find((b) => /繁体|简体/.test(b.textContent!))!;
    expect(btn().textContent).toBe('看繁体原文');
    fireEvent.click(btn());
    expect(words(c)).toContain('薦黍、羔');
    fireEvent.click(c.querySelector('.is-main')!); await tick();
    expect(copied).toBe(jieText('冬至', '2026-12-24', true));
    cleanup(); c = one('冬至');
    expect(btn().textContent).toBe('换成简体看');
    cleanup(); c = one('霜降'); // 库里就是简体的，不给这颗
    expect(btn()).toBeUndefined();
  });
  it('整页是繁体时：屏上给繁体原文，抄走的照样一字不差', async () => {
    at('2026-12-24'); setLang('fan');
    for (const k of ['七夕', '小年', '端午']) {
      const c = one(k); await tick(20);
      fireEvent.click(c.querySelector('.is-main')!); await tick();
      const all = [...c.querySelectorAll('.jie-list li')], says = all.map((x) => words(x.querySelector('blockquote')));
      expect([...says].sort()).toEqual(JIE[k].map((q) => toFan(quoted(q, true))).sort()); // 次序照成书先后（r28k）
      for (const x of all) expect(copied).toContain(`${words(x.querySelector('blockquote'))}——${words(x.querySelector('a')).replace(' ›', '')}`);
      cleanup();
    }
  });
  it('没写到的（元旦）说没有，照样能翻别的；从这里点进书里有路回来', () => {
    const c = one('元旦');
    expect(words(c)).toContain('没有写到');
    expect(c.querySelectorAll('.jie-all a')).toHaveLength(Object.keys(JIE).length);
    expect(backLabel(jieHash('小年'))).toBe('刚才那页');
    expect(backLabel('#/dianji/search?q=x')).toBe('检索结果');
  });
  it('检索：小年、祭灶、腊八先给这一屏；做梦的、别的不给', () => {
    const got = (q: string) => render(<JieFound q={q} />).container.querySelector('a')?.getAttribute('href');
    expect(['小年', '祭灶', '腊八', '花朝', '百花生日', '嫁娶', '梦见灶'].map(got)).toEqual([...['小年', '小年', '腊八', '花朝', '花朝'].map(jieHash), undefined, undefined]);
  });
  it('首页倒数点开：节日给一句带书名；日子对不上的（自己记的「小满生日」）不给', () => {
    const got = (name: string, date: string) => words(render(<JieMore name={name} date={date} />).container);
    expect(got('腊八', '2027-01-15')).toBe(`${JIE.腊八[0][3]}${quoted(JIE.腊八[0])}《玉匣记》古书里的腊八，2 条一屏看全 ›`);
    expect(got('小满生日', '2027-01-15')).toBe('');
  });
});

describe('真页面', () => {
  const HOME = { 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth: '1996-08-14' }] } };
  it('典籍首页「今天翻到这一页」；检索页；点进书里停在那一句（免费）', async () => {
    at('2027-01-12');
    const a = (await see('#/dianji', { tag: '40-12' })).el.querySelector('.jie-today')!;
    expect([a.getAttribute('href'), words(a)]).toEqual([jieHash('腊八'), `今天翻到这一页腊八还有 3 天 ›${quoted(JIE.腊八[0])}《玉匣记》`]);
    expect((await see('#/dianji/search?q=小年', { tag: '40-12' })).el.querySelector('.dj-continue')?.getAttribute('href')).toBe(jieHash('小年'));
    const page = (await see(jieHash('寒食'), { tag: '40-12' })).el, src = page.querySelector<HTMLAnchorElement>('.jie-list a')!;
    expect(JIE.清明.map((q) => `${srcOf(q)} ›`)).toContain(words(src));
    const book = (await see(src.getAttribute('href')!, { tag: '40-12' })).el;
    expect(book.querySelector('.dj-hit mark')?.textContent).toBeTruthy();
  }, 120_000);
  it('过年安排：节日名点得开，带一句原话；头一年有白事的，除夕初一不摆', async () => {
    at('2027-01-10');
    const p = (await see('#/guonian', { ls: HOME, tag: '40-12' })).el;
    const hrefs = [...p.querySelectorAll('.nian-more a')].map((x) => x.getAttribute('href'));
    expect(hrefs).toEqual(['腊八', '尾牙', '小年', '除夕', '春节', '人日', '正月初九', '元宵'].map(jieHash)); // 整页古书的在每一行点开以后（111：节日名有的能点有的不能，长得不一样
    expect(p.querySelector('.guonian-day a')).toBeNull();
    expect([...p.querySelectorAll('.jie-yuan')].map(words)).toEqual(['腊八', '尾牙', '小年', '除夕', '春节', '人日', '正月初九', '元宵'].map((k) => expect.stringContaining(quoted(JIE[k][0]))));
  }, 120_000);
  it('首页：过节当天和前两天那句是书里的，点开到一屏页', async () => {
    at('2027-01-14');
    const p = (await see('#/today', { ls: HOME, tag: '40-12' })).el; await settle(p);
    const a = [...p.querySelectorAll<HTMLAnchorElement>('.today-lore a')].find((x) => x.getAttribute('href') === jieHash('腊八')), row = a?.closest('details') ?? null;
    // 第三十三批第 1 组：从宜忌栏里挪到「今天的老讲究」，自己一行，点开是那句原话
    expect(words(row?.querySelector('summary') ?? null)).toBe('古书里的腊八《玉匣记》');
    expect(words(row)).toContain(`《玉匣记》说：${JIE.腊八[0][3]}`);
  }, 120_000);
});
