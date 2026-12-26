/** 第十一轮 L 组：「存一份资料」页、存到账号的开关、登出问一句、说法跟着变。服务器用同一个处理函数，资料放内存；全是假资料。 */
import { MineView } from '../src/ui/MineView';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleKeep } from '../server/keep';
import { memoryKeep } from '../server/keepDev';
import { setTokenProvider } from '../src/services/api';
import { stays } from '../src/services/stays';
import { KeepLine, KeepTip } from '../src/ui/KeepLine';
import { KeepView, LeaveAsk } from '../src/ui/KeepPanel';
import { AccountSheet } from '../src/ui/AccountSheet';
import { parseRoute } from '../src/ui/App';
import { whole } from './whole';

const set = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v));
const DEV = { id: 'dev-user', email: 'demo@example.com', phone: null, name: '', avatar: null, anonymous: false, provider: 'email' };
let cloud: ReturnType<typeof memoryKeep>;
let mode: 'on' | 'off' | 'net' = 'on';
const main = () => document.body.textContent!;
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
const ua = (s: string) => vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(s);
beforeEach(() => {
  localStorage.clear(); sessionStorage.clear(); location.hash = ''; mode = 'on';
  cloud = memoryKeep((a) => (a === 'Bearer dev-token' ? { sub: 'dev-user', anonymous: false } : null));
  setTokenProvider(async () => (localStorage.getItem('huangli.dev-account') ? 'dev-token' : null));
  vi.stubGlobal('fetch', vi.fn(async (u: string, i: RequestInit = {}) => {
    if (!String(u).includes('/api/keep')) return new Response('{}', { status: 404 });
    if (mode === 'net') throw new TypeError('offline');
    return handleKeep(new Request(`https://x${u}`, i), { ...cloud.env, KEEP_ON: mode === 'on' ? '1' : '' }, {}, cloud.verify);
  }));
  set('huangli.jia.v2', { cur: 0, sets: [{ name: '我家', birth: '1990-03-04' }] });
  set('huangli.picked.v1', { banjia: '2027-01-03' });
  set('huangli.dreams', [{ q: '梦见下雨', date: '2026-12-21', head: 'x' }]);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const turnOn = async () => { fireEvent.click(await screen.findByRole('switch', { name: '存到账号' })); fireEvent.click(await screen.findByRole('button', { name: '存上去' })); await screen.findByText(whole(/^上次存：/)); };

describe('存到账号的开关', () => {
  it('没登录：看不到开关，也不去问服务器；存成文件照样能用', async () => {
    render(<KeepView />);
    expect(screen.getByRole('button', { name: '存一份' })).toBeTruthy();
    await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
    expect(main()).not.toMatch(/存到账号/);
    expect(fetch).not.toHaveBeenCalled();
  });
  it('登录了、总开关没开：页面不出现这个开关，一个字不提', async () => {
    set('huangli.dev-account', DEV); mode = 'off';
    render(<KeepView />);
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
    expect(main()).not.toMatch(/存到账号|账号里/);
  });
  it('登录后默认关、不自动存；打开先给看存什么，梦和问过的事默认不勾；存好写几点', async () => {
    set('huangli.dev-account', DEV);
    render(<KeepView />);
    const sw = await screen.findByRole('switch', { name: '存到账号' });
    expect((sw as HTMLInputElement).checked).toBe(false);
    expect(cloud.boxes.get('dev-user')?.data.size).toBe(0);
    fireEvent.click(sw);
    const ask = await screen.findByRole('group', { name: '打开存到账号' });
    expect(within(ask).getAllByRole('checkbox').map((x) => (x as HTMLInputElement).checked)).toEqual([true, false]);
    expect(ask.textContent).toMatch(/我家的资料/); expect(ask.textContent).not.toMatch(/我的梦 1/);
    fireEvent.click(within(ask).getByRole('button', { name: '存上去' }));
    await screen.findByText(whole(/^上次存：今天 \d\d:\d\d$/));
    expect([...cloud.box('dev-user').data.keys()].sort()).toEqual(['home', 'seen', 'uid']);
    expect(stays('home', '生日')).toBe('生日存在这台设备上，你的账号里也有一份');
    expect(stays('own')).toBe('只存在这台设备上');
  });
  it('说清不是连我们也看不到的加密、什么不存、多久删', async () => {
    set('huangli.dev-account', DEV); render(<KeepView />); await screen.findByRole('switch', { name: '存到账号' });
    for (const x of [/不是「连我们也看不到」/, /日课单和客户资料永远不存/, /注销账号会一起删/, /一年没有设备来存取过也会自动删/, /备份最多再留 30 天/]) expect(main()).toMatch(x);
  });
  it('关掉时问账号里的那份删不删：删就马上没了，这台的还在', async () => {
    set('huangli.dev-account', DEV); render(<KeepView />); await turnOn();
    fireEvent.click(screen.getByRole('switch', { name: '存到账号' }));
    const ask = await screen.findByRole('group', { name: '关掉存到账号' });
    expect(ask.textContent).toMatch(/账号里的那份也删掉吗/);
    fireEvent.click(within(ask).getByRole('button', { name: '删掉' }));
    await screen.findByText(whole(/账号里已经没有这份/));
    expect(cloud.box('dev-user').data.size).toBe(0);
    expect(localStorage.getItem('huangli.picked.v1')).toContain('2027-01-03');
  });
  it('没连上时删：说没删成，开关还开着', async () => {
    set('huangli.dev-account', DEV); render(<KeepView />); await turnOn(); mode = 'net';
    fireEvent.click(screen.getByRole('switch', { name: '存到账号' }));
    fireEvent.click(await screen.findByRole('button', { name: '删掉' }));
    await screen.findByText(whole(/没删成/));
    expect(cloud.box('dev-user').data.has('home')).toBe(true);
  });
  it('这台上是另一个账号留下的：先说清，按钮写明「是我的」；清掉要点两下', async () => {
    set('huangli.dev-account', DEV); set('huangli.keep.v1', { uid: 'someone-else', parts: {}, base: {}, off: 0 });
    render(<KeepView />);
    fireEvent.click(await screen.findByRole('switch', { name: '存到账号' }));
    await screen.findByText(whole(/另一个账号的人留下的/));
    expect(screen.getByRole('button', { name: '是我的，存到我的账号' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '从这台设备清掉' }));
    expect(localStorage.getItem('huangli.jia.v2')).not.toBeNull();
    expect(screen.getByRole('button', { name: '确定清掉，找不回来' })).toBeTruthy();
  });
});

describe('登出、注销', () => {
  it('打开过的登出要问：没存上去的先列出来；留着，记下是谁留的', async () => {
    set('huangli.dev-account', DEV); const v = render(<KeepView />); await turnOn(); v.unmount();
    const out = vi.fn(async () => {});
    render(<LeaveAsk signOut={out} cancel={() => {}} />);
    await screen.findByText(whole(/这些没存到账号/));
    expect(main()).toMatch(/我的梦 1 个/);
    fireEvent.click(screen.getByRole('button', { name: /^留着/ }));
    await waitFor(() => expect(out).toHaveBeenCalled());
    expect(JSON.parse(localStorage.getItem('huangli.keep.v1')!)).toMatchObject({ uid: 'dev-user', parts: {}, base: {} });
    expect(localStorage.getItem('huangli.jia.v2')).not.toBeNull();
  });
  const sheet = () => render(<AccountSheet reason="account" user={DEV as never} entitlement={{ state: 'free', refresh: () => {} } as never} onClose={() => {}} />);
  it('没打开过的登出照旧，不多问', async () => {
    set('huangli.dev-account', DEV); sheet();
    fireEvent.click(screen.getByRole('button', { name: '退出登录' }));
    await waitFor(() => expect(localStorage.getItem('huangli.dev-account')).toBeNull());
  });
  it('注销账号：先删存到账号的资料；没连上就停下，账号不动', async () => {
    set('huangli.dev-account', DEV); const v = render(<KeepView />); await turnOn(); v.unmount(); sheet();
    mode = 'net';
    fireEvent.click(screen.getByRole('button', { name: '删除账号' }));
    expect(screen.getByRole('alertdialog', { name: '删除账号' }).textContent).toMatch(/存到账号的资料也一起删，这台设备上的还在/);
    fireEvent.click(screen.getByRole('button', { name: '确认删除' }));
    await screen.findByText(whole(/没连上，还没有删除/));
    expect(localStorage.getItem('huangli.dev-account')).not.toBeNull();
    mode = 'on';
    fireEvent.click(screen.getByRole('button', { name: '确认删除' }));
    await waitFor(() => expect(localStorage.getItem('huangli.dev-account')).toBeNull());
    expect(cloud.box('dev-user').data.size).toBe(0);
  });
});

describe('iPhone 的 Safari 只说一次', () => {
  it('存下东西才说；说过不再说；电脑、微信里、主屏幕图标打开的不说这句', async () => {
    vi.useFakeTimers();
    try {
      ua(IPHONE); localStorage.clear(); location.hash = '#/pick?e=banjia';
      const v = render(<KeepTip />);
      act(() => { vi.advanceTimersByTime(4000); });
      expect(document.querySelector('.keep-tip')).toBeNull();
      set('huangli.picked.v1', { banjia: '2027-01-03' });
      act(() => { vi.advanceTimersByTime(7000); }); // 看两眼才说，旁边那句可能还没出来（N16-14）
      expect(document.querySelector('.keep-tip')!.textContent).toMatch(/一周没来，Safari 会清掉/);
      v.unmount(); render(<KeepTip />);
      act(() => { vi.advanceTimersByTime(9000); });
      expect(document.querySelector('.keep-tip')).toBeNull();
      // 以前存过、只是打开来看的：不出（浮条原来每一页都盖着结论，2026-12-25 三份看图单子）
      cleanup(); localStorage.removeItem('huangli.keep.told'); render(<KeepTip />);
      act(() => { vi.advanceTimersByTime(30000); });
      expect(document.querySelector('.keep-tip')).toBeNull();
      // 在看结论、读书、办丧事的页上存的，在今日页顶上存的：也不出；往下翻了、换到别处才说，几秒自己收
      for (const h of ['#/tuisuan/zuoqi', '#/dianji/book?b=B013', '#/pick?e=anzang', '#/today']) {
        location.hash = h; set('huangli.picked.v1', { banjia: '2027-01-03', titou: '2027-01-04' });
        act(() => { vi.advanceTimersByTime(12000); });
        expect([h, document.querySelector('.keep-tip')]).toEqual([h, null]);
      }
      Object.defineProperty(window, 'scrollY', { value: 300, configurable: true });
      act(() => { vi.advanceTimersByTime(6100); });
      expect(document.querySelector('.keep-tip')).not.toBeNull();
      act(() => { vi.advanceTimersByTime(7500); });
      expect(document.querySelector('.keep-tip')).toBeNull();
      Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
      for (const x of ['Mozilla/5.0 (Windows NT 10.0) Chrome/140 Safari/537.36', IPHONE + ' MicroMessenger/8.0', IPHONE.replace('Version/26.0', 'CriOS/140')]) {
        cleanup(); vi.restoreAllMocks(); ua(x); localStorage.removeItem('huangli.keep.told'); render(<KeepTip />);
        act(() => { vi.advanceTimersByTime(7000); });
        expect([x, document.querySelector('.keep-tip')]).toEqual([x, null]);
      }
    } finally { vi.useRealTimers(); }
  });
  it('刚从主屏幕图标打开、里面空的：说怎么拿回来', () => {
    ua(IPHONE); localStorage.clear(); Object.defineProperty(navigator, 'standalone', { value: true, configurable: true });
    try { render(<KeepTip />); expect(document.querySelector('.keep-tip a')!.textContent).toBe('拿回来'); } finally { delete (navigator as { standalone?: boolean }).standalone; }
  });
  it('常驻的一行：Safari 上说会清掉，别处说存一份', () => {
    render(<KeepLine />); expect(main()).toMatch(/存一份、拿回来/); cleanup();
    ua(IPHONE); render(<KeepLine />); expect(main()).toMatch(/Safari 会清掉这些/);
  });
});

it('iPhone 的 Safari：「怎么加」那一页的网址带着资料，改了跟着变；别的浏览器不带（D-0042 第九节）', async () => {
  localStorage.clear(); set('huangli.jia.v2', { cur: 0, sets: [{ name: '我', birth: '1998-03-15', single: true }] });
  location.hash = '#/cunfen'; const v = render(<KeepView />);
  await new Promise((r) => setTimeout(r, 50)); expect(location.hash).toBe('#/cunfen'); v.unmount();
  ua(IPHONE); render(<KeepView />);
  await waitFor(() => expect(location.hash).toMatch(/^#\/cunfen\?z=[\w-]+$/));
  expect(parseRoute(location.hash).page).toBe('cunfen');
  const a = location.hash;
  act(() => { set('huangli.picked.v1', { banjia: '2027-01-03' }); window.dispatchEvent(new Event('huangli:picked')); });
  await waitFor(() => expect(location.hash).not.toBe(a));
  expect(main()).toMatch(/就在这一页，点.*分享按钮/);
});
it('「我的」空着：iPhone 的 Safari 里问一句是不是以前存过；别处不问（L01-K）', () => {
  localStorage.clear(); location.hash = '#/wode'; const say = /以前存过的，在这里拿回来/;
  const v = render(<MineView user={null} state="free" />); expect(v.container.textContent).not.toMatch(say); v.unmount();
  ua(IPHONE); expect(render(<MineView user={null} state="free" />).container.textContent).toMatch(say);
});
it('#/cunfen 有这一页', () => { expect(parseRoute('#/cunfen').page).toBe('cunfen'); });
