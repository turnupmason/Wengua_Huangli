/** 第三十三批第 8 组：整个 App 开着走一遍的（过零点、隔天回来、地址、连点）。不清模块：App 按需取的页面还没取完就清，下一条会一直等。 */
import { act, cleanup, fireEvent, render, renderHook, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { useNow } from '../src/services/now';
import { App } from '../src/ui/App';
import Tools from '../src/ui/dianji/Tools';
import { loadCommissions, newCommission, saveCommission } from '../src/domain/pro';
import { ProView } from '../src/ui/ProView';
import { Feel } from '../src/ui/Feel';
import { SharePreview } from '../src/ui/ShareButtons';
import { PREVIEW_EVENT } from '../src/domain/shareDelivery';

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); vi.restoreAllMocks(); localStorage.clear(); });
afterAll(() => new Promise((r) => { setTimeout(r, 60); })); // 等 Feel 点按后 30 毫秒的那次回看走完，再拆环境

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
    fireEvent.click(r.getByRole('button', { name: '后一天' /* 下面还有一行「明天 周五：…」 */ }));
    expect(location.hash).toBe('#/today?d=2027-01-01');
    fireEvent.click(r.getByRole('button', { name: '回到今天' }));
    expect(document.activeElement?.tagName).toBe('H1'); // 8.09：按钮没了，焦点不丢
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

describe('8.02 同一张日课单开在两个标签页', () => {
  const base = { ...newCommission('marriage', '2027-01'), office: '某某堂', master: '某师傅', client: '甲先生' };
  const view = () => render(<ProView query={`c=${base.id}`} entitlement="free" onRetryEntitlement={() => {}} />);
  /** 另一个标签页存了一笔 */
  const other = (f: () => void) => act(() => { f(); window.dispatchEvent(new StorageEvent('storage', { key: 'huangli.pro.v1' })); });
  it('那边刚填的，这边再改一笔不会盖掉', () => {
    saveCommission(base);
    const r = view();
    other(() => { saveCommission({ ...base, office: '那边改的堂' }); });
    const box = r.getByDisplayValue('甲先生');
    fireEvent.change(box, { target: { value: '乙先生' } });
    fireEvent.blur(box);
    expect(loadCommissions().map((c) => [c.client, c.office])).toEqual([['乙先生', '那边改的堂']]);
  });
  it('那边把它删了：这边正开着的不会一下没了', () => {
    saveCommission(base);
    const r = view();
    other(() => { localStorage.setItem('huangli.pro.v1', '[]'); });
    expect(r.getByDisplayValue('甲先生')).toBeTruthy();
  });
});

describe('8.09 只用键盘', () => {
  it('分享图关了，焦点回到点开它的那颗按钮（画图时按钮变灰，焦点先掉过一回）', async () => {
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL() {} }));
    const r = render(<><button type="button">分享这天</button><SharePreview /></>);
    const b = r.getByText('分享这天');
    b.focus(); b.blur();
    expect(document.activeElement).toBe(document.body);
    act(() => { window.dispatchEvent(new CustomEvent(PREVIEW_EVENT, { detail: new File(['x'], 'x.png', { type: 'image/png' }) })); });
    const box = await r.findByRole('dialog', {}, { timeout: 20_000 }); // 里面那块点了分享才取（第三十三批第 11 组），晚一拍出来
    expect(box.getAttribute('aria-label')).toBeTruthy();
    fireEvent.keyDown(box, { key: 'Escape' });
    expect(r.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(b);
  });
});

describe('8.07 手快连点两下', () => {
  const tap = (el: Element, y = 100) => fireEvent.click(el, { detail: 1, clientX: 50, clientY: y });
  function List() {
    const [xs, setXs] = useState(['理发', '搬家', '装修']);
    const [n, setN] = useState(0);
    return <><Feel /><label data-testid="tick"><input type="checkbox" />清单里的一项</label>{xs.map((x) => <button key={x} type="button" aria-label={`去掉${x}`} onClick={() => setXs(xs.filter((v) => v !== x))}>×</button>)}<button key={`k${n}`} type="button" aria-label="后一天" onClick={() => setN(n + 1)}>{n}</button></>;
  }
  it('「去掉」连点只去掉一行；挪开手指、隔一会儿、用键盘，照样能接着去掉', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    const r = render(<List />), left = () => r.getAllByRole('button').map((b) => b.getAttribute('aria-label')).filter((x) => x?.startsWith('去掉'));
    tap(r.getByLabelText('去掉理发')); tap(r.getByLabelText('去掉搬家')); tap(r.getByLabelText('去掉搬家'));
    expect(left()).toEqual(['去掉搬家', '去掉装修']);
    await new Promise((ok) => { setTimeout(ok, 400); });
    tap(r.getByLabelText('去掉搬家')); tap(r.getByLabelText('去掉装修'), 160);
    expect(left()).toEqual([]);
  });
  it('第二下落在补上来的勾选框上，也不算；头一下就点勾选框的照常', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    const r = render(<List />), box = r.getByRole('checkbox') as HTMLInputElement;
    tap(r.getByLabelText('去掉理发')); tap(r.getByTestId('tick'));
    expect(box.checked).toBe(false);
    await new Promise((ok) => { setTimeout(ok, 400); });
    tap(r.getByTestId('tick'));
    expect(box.checked).toBe(true);
  });
  it('连点 › 翻月，按钮自己挪走了：后面几下仍算翻月，不点中底下的日子；看一眼、隔一秒多再点的也算', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    const next = vi.fn(), day = vi.fn();
    const r = render(<><Feel /><button type="button" className="alm-nav" aria-label="下个月" onClick={next}>›</button><button type="button" onClick={day}>8日</button></>);
    tap(r.getByLabelText('下个月')); tap(r.getByText('8日')); tap(r.getByText('8日')); await new Promise((ok) => { setTimeout(ok, 1500); }); tap(r.getByText('8日'));
    expect([next.mock.calls.length, day.mock.calls.length]).toEqual([4, 0]);
  });
  it('同一颗按钮（翻日子）连点多少下都算，哪怕它重画成新的一颗', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    const r = render(<List />);
    for (let i = 0; i < 9; i++) tap(r.getByLabelText('后一天'));
    expect(r.getByLabelText('后一天').textContent).toBe('9');
  });
});

