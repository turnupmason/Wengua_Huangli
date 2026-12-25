/**
 * 「回到刚才」「撤回」不盖东西（2026-12-24：十来个人报过它压住「放进手机日历」「换成这天」「放弃修改」……）。
 * 全站一屏一屏量字和按钮的是 e2e/pill-clear.cjs（jsdom 没有版面）；这里管那一条的上沿怎么算、什么时候该收着、什么时候该没。
 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Feel } from '../src/ui/Feel';
import { shelfAt, shelfTop, type Box } from '../src/ui/shelf';

const box = (top: number, bottom: number): Box => ({ left: 16, top, right: 380, bottom });

it('那一条的上沿落在两行中间：不切半行字、半颗按钮；一行挨一行的清单只退一行；碰上一大张图的不摆', () => {
  expect(shelfTop([], 738)).toBe(738);
  expect(shelfTop([box(700, 720), box(745, 765)], 738)).toBe(738);
  expect(shelfTop([box(700, 720), box(730, 750)], 738)).toBe(730);
  expect(shelfTop([box(715, 742), box(690, 718)], 738)).toBe(690); // 退到的那行又挨着上一行
  expect(shelfTop([box(638, 682), box(682, 726), box(726, 770), box(770, 814)], 738)).toBe(726);
  expect(shelfTop([box(400, 790)], 738)).toBeNaN();
});

it('底下正好是「就定这天」「下个月」这类能点的：整条让到它上面，下沿也不切字；让过了头就先收着', () => {
  const tap = (top: number, bottom: number): Box => ({ ...box(top, bottom), tap: true });
  expect(shelfAt([box(745, 765)], 790, 52, 400)).toEqual({ top: 738, bottom: 790 }); // 只有字的照旧贴着底栏
  expect(shelfAt([tap(730, 780)], 790, 52, 400)).toEqual({ top: 672, bottom: 724 });
  expect(shelfAt([box(718, 737), tap(740, 784)], 790, 52, 400)).toEqual({ top: 666, bottom: 718 }); // 按钮上面那行不切
  expect(shelfAt([tap(738, 782), tap(690, 734), tap(642, 686)], 790, 52, 400)).toEqual({ top: 584, bottom: 636 });
  expect(shelfAt(Array.from({ length: 10 }, (_, i) => tap(740 - i * 44, 784 - i * 44)), 790, 52, 400)).toBeNull();
});

describe('什么时候出来、什么时候收', () => {
  const shown = () => document.querySelector('.feel-box')!.classList.contains('is-on') && !!document.querySelector('.feel-pill');
  const pass = (ms: number) => { for (let i = 0; i < ms; i += 100) act(() => { vi.advanceTimersByTime(100); }); };
  const slide = (y: number) => { vi.stubGlobal('scrollY', y); fireEvent.scroll(window); };
  const jump = () => { slide(2000); fireEvent.click(screen.getByText('点')); pass(500); };
  beforeEach(() => {
    vi.useFakeTimers(); localStorage.clear(); location.hash = '#/pick?e=titou';
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    vi.stubGlobal('innerHeight', 800); vi.stubGlobal('innerWidth', 402); vi.stubGlobal('scrollY', 0);
    vi.stubGlobal('scrollTo', vi.fn((o: { top: number }) => slide(o.top)));
    render(<>
      <button onClick={() => slide(100)}>点</button><button>等</button><button aria-label="去掉理发" onClick={() => localStorage.removeItem('huangli.picked.v1')}>×</button>
      <input aria-label="备注" /><p className="bar">一周没来，Safari 会清掉</p><Feel />
    </>);
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); Reflect.deleteProperty(document, 'elementsFromPoint'); });
  /** 底栏上面贴着一条别的：高 60；铺满屏的弹层 top 给 0。 */
  const bar = (top: number) => {
    const el = document.querySelector<HTMLElement>('.bar')!;
    el.style.position = 'fixed'; el.getBoundingClientRect = () => ({ top, bottom: 800, left: 0, right: 402, width: 402, height: 800 - top }) as DOMRect;
    document.elementsFromPoint = (_x, y) => (y >= top ? [el] : []);
    return () => { document.elementsFromPoint = () => []; };
  };

  it('跳远了出来，看得见 3 秒就收', () => {
    jump(); expect(shown()).toBe(true); expect(screen.getByText('↓ 回到刚才')).toBeTruthy();
    pass(2000); expect(shown()).toBe(true);
    pass(1500); expect(screen.queryByText(/回到刚才/)).toBeNull();
  });
  it('一滑就收着，停稳了再出来；自己滑回去了就没了', () => {
    jump(); slide(140); expect(shown()).toBe(false);
    pass(400); expect(shown()).toBe(true);
    act(() => slide(1900)); expect(screen.queryByText(/回到刚才/)).toBeNull();
  });
  it('点了回到原来那儿，也不再冒一颗反方向的', () => {
    jump(); fireEvent.click(screen.getByText(/回到刚才/));
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 2000, behavior: 'instant' });
    pass(4000); expect(screen.queryByText(/回到刚才/)).toBeNull();
  });
  it('慢网上资料回来才跳的（点了一秒多以后），也给', () => {
    slide(2000); fireEvent.click(screen.getByText('等')); pass(1700); slide(100); pass(800); expect(shown()).toBe(true);
  });
  it('没跳远的那一下还在等，又点了回去：上一下不再冒一颗反方向的', () => {
    jump(); fireEvent.click(screen.getByText('等')); pass(200); fireEvent.click(screen.getByText(/回到刚才/));
    pass(3000); expect(screen.queryByText(/回到刚才/)).toBeNull();
  });
  it('有别的浮条时先收着，浮条走了再出来，那 3 秒从看得见算起', () => {
    const leave = bar(640); jump(); expect(shown()).toBe(false);
    pass(5000); expect(shown()).toBe(false);
    leave(); pass(200); expect(shown()).toBe(true);
    pass(2000); expect(shown()).toBe(true);
  });
  it('弹层开着、正在打字，都不出来', () => {
    screen.getByLabelText('备注').focus(); jump(); expect(shown()).toBe(false);
    (document.activeElement as HTMLElement).blur(); pass(200); expect(shown()).toBe(true);
    bar(0); pass(200); expect(shown()).toBe(false);
  });
  it('「撤回」等不得：有别的浮条时摆在它上面，看得见 7 秒', () => {
    localStorage.setItem('huangli.picked.v1', '{"titou":["2026-12-27"]}');
    bar(640); fireEvent.click(screen.getByLabelText('去掉理发')); pass(500);
    expect(shown()).toBe(true); expect(document.querySelector<HTMLElement>('.feel-box')!.style.bottom).toBe('160px');
    pass(6000); expect(screen.getByText('撤回')).toBeTruthy();
    pass(1500); expect(screen.queryByText('撤回')).toBeNull();
  });
});
