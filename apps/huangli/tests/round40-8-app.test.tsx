/** 第三十三批第 8 组：整个 App 开着走一遍的（过零点、隔天回来、地址、连点）。不清模块：App 按需取的页面还没取完就清，下一条会一直等。 */
import { act, cleanup, fireEvent, render, renderHook, waitFor } from '@testing-library/react';
import { useNow } from '../src/services/now';
import { App } from '../src/ui/App';
import Tools from '../src/ui/dianji/Tools';

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); vi.restoreAllMocks(); localStorage.clear(); });

describe('8.04 半夜一直开着、从后台过了一天再回来', () => {
  const open = async (hash: string, at: string) => {
    location.hash = hash;
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(at) });
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    vi.stubGlobal('scrollTo', () => {});
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('offline'))));
    const r = render(<App />);
    await waitFor(() => expect(r.container.querySelector('.today-main')).toBeTruthy(), { timeout: 15000 });
    return r;
  };
  const wake = (at: string) => { vi.setSystemTime(new Date(at)); act(() => { document.dispatchEvent(new Event('visibilitychange')); }); };
  const day = (r: ReturnType<typeof render>) => r.container.querySelector('.leaf-day')?.textContent;
  it('今日页开着过了零点、放后台第二天再回来：马上换成今天，地址不写死是哪天', async () => {
    const r = await open('#/today', '2026-12-31T23:59:30');
    expect(day(r)).toBe('31');
    wake('2027-01-01T00:00:20');
    await waitFor(() => expect(day(r)).toBe('1'));
    expect(location.hash).toBe('#/today');
    wake('2027-01-04T08:00:00');
    await waitFor(() => expect(day(r)).toBe('4'));
  });
  it('昨晚翻到明天看的，过了两天再回来：不停在过去的那天', async () => {
    const r = await open('#/today?d=2027-01-01', '2026-12-31T20:00:00');
    wake('2027-01-01T08:00:00');
    expect(day(r)).toBe('1');
    wake('2027-01-03T08:00:00');
    await waitFor(() => expect(day(r)).toBe('3'));
  });
  it.each(['2027-05-01', '1990-06-15'])('特意翻到 %s 看的，隔天回来还在那天', async (d) => {
    const r = await open(`#/today?d=${d}`, '2026-12-31T20:00:00');
    wake('2027-01-01T08:00:00');
    expect([day(r), location.hash]).toEqual([String(Number(d.slice(8))), `#/today?d=${d}`]);
  });
  it('翻到明天再点「今天」：地址写的是今日，不是写死的日期（浏览器隔天重新载入，不会停在昨天）', async () => {
    const r = await open('#/today', '2026-12-31T10:00:00');
    fireEvent.click(r.getByRole('button', { name: /^(后一天|明天|下一天)/ }));
    expect(location.hash).toBe('#/today?d=2027-01-01');
    fireEvent.click(r.getByRole('button', { name: '回到今天' }));
    expect([day(r), location.hash]).toEqual(['31', '#/today']);
  });
  it('同一个钟头里不跟着重画；换了钟点、换了天才重画', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-31T22:10:00') });
    let n = 0;
    renderHook(() => { useNow('hour'); n++; });
    act(() => { vi.advanceTimersByTime(40 * 60_000); });
    expect(n).toBe(1);
    act(() => { vi.advanceTimersByTime(11 * 60_000); });
    expect(n).toBe(2);
  });
});

describe('8.04 推算里默认填今天、此刻的格子', () => {
  const box = (t: 'date' | 'time') => document.querySelector<HTMLInputElement>(`input[type=${t}]`)!;
  const at = (x: string) => vi.setSystemTime(new Date(x));
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-31T09:10:00') }); Element.prototype.scrollIntoView = () => {}; });
  it('小六壬写了一半走开，下午、隔天再来：起的是现在这一课；自己改过钟点的照他填的', () => {
    const r = render(<Tools id="xiaoliuren" />);
    fireEvent.change(r.getByPlaceholderText(/面试能不能过/), { target: { value: '钥匙丢哪了' } });
    expect(box('time').value).toBe('09:10');
    cleanup(); at('2027-01-01T15:20:00');
    const b = render(<Tools id="xiaoliuren" />);
    expect([(b.getByPlaceholderText(/面试能不能过/) as HTMLInputElement).value, box('date').value, box('time').value]).toEqual(['钥匙丢哪了', '2027-01-01', '15:20']);
    fireEvent.click(b.getByRole('button', { name: '起一课' }));
    expect(b.container.querySelector('.dj-ans')!.textContent).toContain('申时');
    fireEvent.change(box('time'), { target: { value: '08:00' } });
    cleanup(); at('2027-01-02T20:00:00');
    render(<Tools id="xiaoliuren" />);
    expect([box('date').value, box('time').value]).toEqual(['2027-01-01', '08:00']);
  });
  it('小六壬起完课，同一个时辰里过几分钟不说「输入已改动」；换了时辰才说', () => {
    const r = render(<Tools id="xiaoliuren" />);
    fireEvent.change(r.getByPlaceholderText(/面试能不能过/), { target: { value: '面试能过吗' } });
    fireEvent.change(box('date'), { target: { value: '2026-12-31' } });
    fireEvent.click(r.getByRole('button', { name: '起一课' }));
    at('2026-12-31T10:50:00'); r.rerender(<Tools id="xiaoliuren" />);
    expect(r.container.textContent).not.toContain('输入已改动');
    fireEvent.change(r.getByPlaceholderText(/面试能不能过/), { target: { value: '面试能过吗？' } });
    expect(r.container.textContent).toContain('输入已改动');
  });
  it.each(['riqi', 'chuxing', 'shendan', 'zuoxiang'])('%s 默认的日子：隔天回来是新的今天', (id) => {
    render(<Tools id={id} />);
    const last = () => [...document.querySelectorAll<HTMLInputElement>('input[type=date]')].pop()!;
    expect(last().value).toBe('2026-12-31');
    cleanup(); at('2027-01-01T08:00:00');
    render(<Tools id={id} />);
    expect(last().value).toBe('2027-01-01');
    fireEvent.change(last(), { target: { value: '2027-03-08' } });
    cleanup(); at('2027-01-03T08:00:00');
    render(<Tools id={id} />);
    expect(last().value).toBe('2027-03-08');
  });
});

describe('8.17 浏览器标签上写的是哪一页', () => {
  it('选了事的写那件事，推算、典籍里写到哪一项；换来换去跟着换', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    vi.stubGlobal('scrollTo', () => {});
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('offline'))));
    Element.prototype.scrollIntoView = () => {};
    location.hash = '#/pick?e=titou';
    render(<App />);
    const go = async (h: string, t: string) => { act(() => { location.hash = h; window.dispatchEvent(new HashChangeEvent('hashchange')); }); await waitFor(() => expect(document.title).toBe(`${t} - 问卦•黄历`), { timeout: 15000 }); };
    await go('#/pick?e=titou', '理发哪天好');
    await go('#/pick?e=anzang', '安葬哪天好');
    await go('#/pick', '选日子');
    await go('#/tuisuan', '推算');
    await go('#/tuisuan/shendan', '神诞与斋日');
    await go('#/tuisuan', '推算');
    await go('#/wode', '我的');
  }, 40000);
});

