/** 第 15 组：跟着手机转的罗盘（2026-12-24，30 天走查 p04）。 */
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FANG8, aligned, degOf, fangOf, follow, readingOf, shanOf, turnSay, turnTo, type Orient } from '../src/domain/compass';
import { SHAN_RING, menXiang } from '../src/domain/almanacShared';
import { Compass, type Aim } from '../src/ui/Compass';
import { CompassGo } from '../src/ui/CompassGo';
import { samePage } from '../src/ui/layer';
import { Direction } from '../src/ui/JiaCard';

const iphone = (h: number, off = 10) => ({ alpha: 0, beta: 0, gamma: 0, absolute: false, webkitCompassHeading: h, webkitCompassAccuracy: off }) as Orient;

/** 另算一遍：真的把一部手机摆成「面朝 h、竖起 p 度、左右歪 r 度、屏幕横过来 screen」，再照 W3C 拆回 alpha、beta、gamma。 */
type M = number[][];
const mul = (a: M, b: M): M => a.map((r) => b[0].map((_, j) => r.reduce((s, x, k) => s + x * b[k][j], 0)));
const R = Math.PI / 180;
const rx = (d: number): M => [[1, 0, 0], [0, Math.cos(d * R), -Math.sin(d * R)], [0, Math.sin(d * R), Math.cos(d * R)]];
const ry = (d: number): M => [[Math.cos(d * R), 0, Math.sin(d * R)], [0, 1, 0], [-Math.sin(d * R), 0, Math.cos(d * R)]];
const rz = (d: number): M => [[Math.cos(d * R), -Math.sin(d * R), 0], [Math.sin(d * R), Math.cos(d * R), 0], [0, 0, 1]];
function android(h: number, p: number, r = 0, screen = 0): Orient {
  const m = mul(mul(mul(rz(-h), rx(p)), ry(r)), rz(screen));
  const s = m[2][2] < 0 ? -1 : 1; // W3C：gamma 只在 ±90 之间，屏幕朝下的那半边由 beta 转过去
  return { absolute: true, alpha: Math.atan2(-s * m[0][1], s * m[1][1]) / R, beta: Math.atan2(m[2][1], s * Math.hypot(m[0][1], m[1][1])) / R, gamma: Math.atan2(-s * m[2][0], s * m[2][2]) / R };
}

describe('手机读数 → 面朝哪边', () => {
  it('iPhone：磁北起顺时针照用；横过来补上屏幕转的角度', () => {
    expect(readingOf(iphone(87))).toEqual({ deg: 87, shaky: false });
    expect(readingOf(iphone(300), 90)!.deg).toBe(30); // 手机往左倒，顶边朝左：面朝的在顶边右手 90°
    expect(readingOf(iphone(60), 270)!.deg).toBe(330);
  });

  it('iPhone 没校准时系统给 0 度、误差 −1：不当成正北；误差过半方的算不稳', () => {
    expect(readingOf(iphone(0, -1))).toEqual({ deg: null, shaky: true });
    expect(readingOf(iphone(-1, 0))).toEqual({ deg: null, shaky: true });
    expect(readingOf(iphone(90, 30))).toEqual({ deg: 90, shaky: true });
  });

  it('安卓：拿平、斜着、竖着、横着，都等于人面朝的方向', () => {
    for (const screen of [0, 90, 180, 270]) for (const p of [0, 10, 35, 52, 60, 68, 75, 85, 90]) for (const h of [0, 37, 92, 181, 268, 359]) {
      const { deg } = readingOf(android(h, p, 0, screen), screen)!;
      expect(Math.abs(turnTo(deg!, h)), `面朝 ${h}、竖起 ${p}、屏幕 ${screen}`).toBeLessThan(0.01);
    }
  });

  it('安卓：拿平时左右歪一点不带偏；只有相对角度、没有磁力计的不算罗盘', () => {
    for (const r of [-25, -10, 10, 25]) expect(Math.abs(turnTo(readingOf(android(92, 20, r))!.deg!, 92))).toBeLessThan(0.01);
    expect(readingOf({ ...android(92, 0), absolute: false })).toBeNull();
    expect(readingOf({ absolute: true, alpha: null, beta: null, gamma: null })).toBeNull();
  });
});

describe('度数 → 方位、怎么转', () => {
  it('八方、二十四山和现成的表对得上', () => {
    expect(FANG8.map((_, i) => fangOf(i * 45))).toEqual([...FANG8]);
    expect([fangOf(22), fangOf(23), fangOf(338), fangOf(-10)]).toEqual(['正北', '东北', '正北', '正北']);
    expect([shanOf(92), shanOf(97.4), shanOf(97.6), shanOf(359)]).toEqual(['卯', '卯', '乙', '子']);
    for (const s of SHAN_RING) expect(shanOf(degOf(s))).toBe(s);
    // 门朝向的细方向（menXiang 收的是坐山）正好在对面
    for (const s of SHAN_RING) expect((menXiang(s).from + 7.5) % 360).toBe((degOf(s) + 180) % 360);
    expect(['正东', '东', '东北', '申'].map(degOf)).toEqual([90, 90, 45, 240]);
  });

  it('平滑：350 转到 20 一路往右过 0，不倒着转；走一阵就到', () => {
    let at = 350, last = -10;
    for (let i = 0; i < 60; i++) {
      at = follow(at, 20, 16);
      const x = turnTo(0, at);
      expect(x).toBeGreaterThanOrEqual(last);
      last = x;
    }
    expect(Math.abs(turnTo(at, 20))).toBeLessThan(0.1);
  });

  it('往哪边转、对上与离开', () => {
    expect([turnTo(50, 90), turnTo(90, 50), turnTo(350, 10), turnTo(10, 350)]).toEqual([40, -40, 20, -20]);
    expect([turnSay(40), turnSay(-42), turnSay(12), turnSay(179), turnSay(-180)]).toEqual(['往右转 40°', '往左转 40°', '往右转一点', '转过身去', '转过身去']);
    // 进 8° 才算对上，出 12° 才算离开：在 10° 上来回抖，不变
    expect([aligned(false, 10), aligned(false, 8), aligned(true, 10), aligned(true, -12), aligned(true, 13)]).toEqual([false, true, true, true, false]);
  });
});

const $ = (q: string) => document.querySelector(q);
const say = () => $('.luo-say')?.textContent;
const sr = () => $('.luo [role=status]')?.textContent;
/** 派一下 iPhone 的读数。 */
const tilt = (h: number, off = 10) => act(() => void window.dispatchEvent(Object.assign(new Event('deviceorientation'), { webkitCompassHeading: h, webkitCompassAccuracy: off })));
/** 装成手机：有方向事件、用手指；ask 是点了以后系统怎么回。 */
const phone = (ask?: 'granted' | 'denied') => {
  const requestPermission = vi.fn(() => Promise.resolve(ask));
  vi.stubGlobal('DeviceOrientationEvent', Object.assign(class extends Event {}, ask && { requestPermission }));
  vi.stubGlobal('matchMedia', (media: string) => ({ media, matches: /pointer: coarse/.test(media), addEventListener() {}, removeEventListener() {} }));
  return requestPermission;
};
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('盘面', () => {
  const CAI: Aim = { mark: '财', name: '财神', at: '正东', done: '面朝这边坐' };
  let on = 0, felt: string[] = [];
  /** 一直朝着 h 站 ms 毫秒，每帧来一次读数。 */
  const face = (h: number, ms = 900, off?: number) => { for (let t = 0; t < ms; t += 16) { tilt(h, off); act(() => void vi.advanceTimersByTime(16)); } };
  const open = (p: Partial<Parameters<typeof Compass>[0]> = {}) => render(<Compass title="罗盘" aims={[CAI]} grant={null} onClose={() => {}} {...p} />);
  beforeEach(() => {
    vi.useFakeTimers();
    on = 0; felt = [];
    for (const [name, n] of [['addEventListener', 1], ['removeEventListener', -1]] as const) {
      const real = window[name].bind(window) as (...a: unknown[]) => void;
      vi.spyOn(window, name).mockImplementation(((...a: unknown[]) => { if (/orientation/.test(String(a[0]))) on += n; real(...a); }) as never);
    }
    vi.stubGlobal('Capacitor', { nativePromise: (_: string, __: string, o: { kind: string }) => { felt.push(o.kind); return Promise.resolve(); } });
  });

  it('转着找：说往哪边转多少；对上换成「这边就是」、轻震一下、读屏只说一次；离开 12 度以上才收回', () => {
    open();
    face(50);
    expect([say(), sr(), $('.luo-mid')!.textContent]).toEqual(['财神在正东，往右转 40°', '', '东北艮 · 50°']);
    face(87);
    expect([say(), sr(), felt]).toEqual(['这边就是正东，面朝这边坐', '这边就是正东，面朝这边坐', ['off']]);
    face(100); // 差 10 度：还算对上，不再震
    expect([say(), felt.length]).toEqual(['这边就是正东，面朝这边坐', 1]);
    face(104);
    expect([say(), sr()]).toEqual(['财神在正东，往左转一点', '']);
  });

  it('头一下读数就写对，不先闪「正北 0°」；要找正北时不误报对上、不误震', () => {
    open({ aims: [{ mark: '财', name: '财神', at: '正北' }] });
    tilt(180);
    expect([say(), $('.luo-mid')!.textContent]).toEqual(['财神在正北，转过身去', '正南午 · 180°']);
    face(180);
    expect([sr(), felt]).toEqual(['', []]);
  });

  it('350 转到 20：盘一路顺着转，不倒着转一大圈', () => {
    open();
    face(350);
    const at = () => -Number(/rotate\((.*)deg/.exec(($('.luo-dial svg') as SVGSVGElement).style.transform)![1]);
    let last = turnTo(0, at());
    expect(last).toBeCloseTo(-10, 1);
    for (let i = 0; i < 40; i++) { face(20, 16); const x = turnTo(0, at()); expect(x).toBeGreaterThanOrEqual(last); last = x; }
    expect(Math.abs(last - 20)).toBeLessThan(1);
  });

  it('没校准：满一秒才说，教画 8 字；「离开铁器」那句一直在；校准好了接着用', () => {
    open();
    face(0, 500, -1);
    expect(say()).toBe('正在读方向…');
    face(0, 700, -1);
    expect(say()).toBe('还读不准方向');
    expect($('.luo-tip')!.textContent).toBe('读数不稳，拿着手机在空中画几个 8 字。手机拿平，离开铁器一米以上。');
    face(90);
    expect([say(), $('.luo-tip')!.textContent]).toEqual(['这边就是正东，面朝这边坐', '手机拿平，离开铁器一米以上。']);
  });

  it('一秒半没读数：说读不到，给上北下南的小图；量方向的没有「就是这个朝向」，换成关掉自己点', () => {
    open({ aims: undefined, onPick: vi.fn() });
    act(() => void vi.advanceTimersByTime(1600));
    expect([say(), $('.luo-mid')!.textContent]).toEqual(['这台设备读不到方向', '上北下南']);
    expect($('.luo-go')!.textContent).toBe('关掉，自己点方向'); expect($('.luo-go')).toHaveProperty('disabled', false);
  });

  it('不允许：不听事件，说清怎么再开', async () => {
    await act(async () => void open({ grant: Promise.resolve(false) }));
    expect(on).toBe(0);
    expect([say(), $('.luo-tip')!.textContent]).toEqual(['没让用方向，罗盘转不了', '想再开：把浏览器从后台划掉，重新打开这一页，再点一次，它会再问，选「允许」。']);
  });

  it('安卓听绝对方向的那个事件；不允许的，说到网站设置里开', async () => {
    vi.stubGlobal('ondeviceorientationabsolute', null);
    const { unmount } = open();
    act(() => { window.dispatchEvent(Object.assign(new Event('deviceorientationabsolute'), android(88, 40))); vi.advanceTimersByTime(900); });
    expect(say()).toBe('这边就是正东，面朝这边坐');
    unmount();
    await act(async () => void open({ grant: Promise.resolve(false) }));
    expect($('.luo-tip')!.textContent).toBe('想再开：在浏览器的网站设置里，允许这个网站用传感器，再点一次。');
  });

  it('切到后台、关掉都停止监听，回来接着听', () => {
    const { unmount } = open();
    const hide = (hidden: boolean) => { vi.spyOn(document, 'hidden', 'get').mockReturnValue(hidden); act(() => void document.dispatchEvent(new Event('visibilitychange'))); };
    expect(on).toBe(1);
    hide(true); expect(on).toBe(0);
    hide(false); expect(on).toBe(1);
    unmount(); expect(on).toBe(0);
  });
});

describe('打开罗盘的钮', () => {
  const link = () => $('button.dj-inline') as HTMLButtonElement;

  it('电脑上不出；写在句子里的换成「用手机指南针」', () => {
    expect(render(<><CompassGo title="罗盘">打开罗盘</CompassGo>站在正中，<CompassGo title="罗盘" or="用手机指南针">打开罗盘</CompassGo>找。</>).container.textContent).toBe('站在正中，用手机指南针找。');
    vi.stubGlobal('DeviceOrientationEvent', class extends Event {}); // 桌面 Chrome 有这个事件，没有手指
    expect(render(<CompassGo title="罗盘">打开罗盘</CompassGo>).container.textContent).toBe('');
  });

  it('iPhone 的许可在点的那一下里问；按 Esc、按返回都关掉罗盘，不离开这一页', async () => {
    const ask = phone('granted');
    render(<CompassGo title="罗盘">打开罗盘</CompassGo>);
    expect(ask).not.toHaveBeenCalled();
    for (const shut of [() => fireEvent.keyDown($('.luo')!, { key: 'Escape' }), () => act(() => history.back())]) {
      ask.mockClear();
      const here = location.href;
      fireEvent.click(link());
      expect(ask).toHaveBeenCalledTimes(1); // 没等下载，也没等别的
      await waitFor(() => expect($('.luo')).toBeTruthy());
      shut();
      await waitFor(() => expect($('.luo')).toBeNull());
      await waitFor(() => expect(history.state?.luopan).toBeUndefined());
      expect(location.href).toBe(here);
    }
  });

  it('开着时底下那页改了地址：按返回、点关闭都留在新地址，不当换页；真的换页照旧', async () => {
    phone();
    history.replaceState(null, '', '#/pick?e=banjia');
    render(<CompassGo title="罗盘">打开罗盘</CompassGo>);
    const same: boolean[] = [], on = (e: HashChangeEvent) => void same.push(samePage(e));
    window.addEventListener('hashchange', on);
    for (const [i, shut] of [() => fireEvent.keyDown($('.luo')!, { key: 'Escape' }), () => act(() => history.back())].entries()) {
      fireEvent.click(link());
      await waitFor(() => expect($('.luo')).toBeTruthy());
      history.replaceState(history.state, '', `#/pick?e=banjia&d=2026-12-2${i}`);
      shut();
      await waitFor(() => expect(same).toEqual(Array(i + 1).fill(true)));
      expect([location.hash, history.state?.under, $('.luo')]).toEqual([`#/pick?e=banjia&d=2026-12-2${i}`, 1, null]);
    }
    location.hash = '#/today';
    await waitFor(() => expect(same).toEqual([true, true, false]));
    act(() => history.back()); // 从别的页退回来，要照常重建
    await waitFor(() => expect(same).toEqual([true, true, false, false]));
    window.removeEventListener('hashchange', on);
  });

  it('刚关就再点：晚到的后退不把新开的关掉', async () => {
    phone();
    render(<CompassGo title="罗盘">打开罗盘</CompassGo>);
    fireEvent.click(link());
    await waitFor(() => expect($('.luo')).toBeTruthy());
    fireEvent.keyDown($('.luo')!, { key: 'Escape' });
    fireEvent.click(link());
    await waitFor(() => expect(history.state?.luopan).toBe(1));
    await act(() => new Promise((ok) => setTimeout(ok, 60)));
    expect($('.luo')).toBeTruthy();
    act(() => history.back());
    await waitFor(() => expect($('.luo')).toBeNull());
  });

  it('「看方位怎么来的」：退完才过去，只去一次；写不进历史（Safari 限次）也去得了', async () => {
    phone();
    const from = vi.fn(() => expect(history.state?.luopan).toBeUndefined());
    render(<CompassGo title="罗盘" from={from}>财神</CompassGo>);
    const go = async () => {
      fireEvent.click(screen.getByRole('button', { name: '财神' }));
      await waitFor(() => expect($('.luo-from')).toBeTruthy());
      fireEvent.click($('.luo-from')!);
    };
    await go();
    await waitFor(() => expect(from).toHaveBeenCalledTimes(1));
    const full = vi.spyOn(history, 'pushState').mockImplementation(() => { throw new Error('SecurityError'); });
    await go();
    await waitFor(() => expect(from).toHaveBeenCalledTimes(2));
    full.mockRestore();
    act(() => void window.dispatchEvent(new PopStateEvent('popstate'))); // 以后别处的返回不再把它叫出来
    await act(() => new Promise((ok) => setTimeout(ok, 30)));
    expect([from.mock.calls.length, $('.luo')]).toEqual([2, null]);
  });

  it('量大门：填进去的是朝向背后那一山，八个大方向里那一方亮着', async () => {
    phone();
    const put = vi.fn();
    const { rerender } = render(<Direction onChange={put} />);
    fireEvent.click(link());
    await waitFor(() => expect($('.luo')).toBeTruthy());
    expect($('.luo-how')!.textContent).toMatch(/面朝门外。\s公寓量自家入户门/);
    await waitFor(() => { tilt(108); expect(say()).toBe('大门朝东偏南'); }, { timeout: 3000 });
    fireEvent.click($('.luo-go')!);
    expect(put).toHaveBeenCalledWith('辛');
    await waitFor(() => expect($('.luo')).toBeNull());
    rerender(<Direction value="辛" onChange={put} />);
    expect($('.alm-jia-eight [aria-pressed=true]')!.textContent).toBe('东');
  });
});
