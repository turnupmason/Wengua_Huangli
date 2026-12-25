/** 第三十三批第 6 组（iPhone App 和桌面小组件）：没选过字号跟着手机走、存储满照实说、恢复购买的回话写在按钮旁、头一屏不问换没换手机、原生工程里几处写死的字。 */
import { readFileSync } from 'node:fs';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const src = (p: string) => readFileSync(p, 'utf8');
const native = (on: boolean) => { (window as { Capacitor?: unknown }).Capacitor = on ? { isNativePlatform: () => true } : undefined; };

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  Element.prototype.scrollIntoView = vi.fn();
  vi.resetModules();
});
afterEach(() => { cleanup(); native(false); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.resetModules(); document.documentElement.className = ''; delete document.documentElement.dataset.fs; });

describe('6.06 系统字体大小（index.html 开头那段）', () => {
  const boot = /<script data-boot-settings>([\s\S]*?)<\/script>/.exec(src('index.html'))![1];
  const run = (px: number, app: boolean, picked?: string) => {
    document.documentElement.className = app ? 'native' : '';
    if (picked) localStorage.setItem('huangli.fs', picked);
    const real = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el, p) => (el === document.documentElement ? { fontSize: `${px}px` } as CSSStyleDeclaration : real(el, p)));
    new Function(boot)();
    return document.documentElement.dataset.fs;
  };
  it.each([[14, '0'], [17, '0'], [19, '1'], [21, '2'], [23, '2'], [28, '3'], [53, '3']])('App 里没选过：手机正文 %i → 第 %s 档', (px, fs) => { expect(run(px, true)).toBe(fs); });
  it('自己选过的不跟；网页版不跟；量完不留样式、不写进本机记录', () => {
    expect(run(28, true, '标准')).toBe('0');
    expect(run(17, true, '特大')).toBe('2');
    localStorage.clear();
    expect(run(28, false)).toBe('0');
    expect(run(28, true)).toBe('3');
    expect([document.documentElement.style.font, localStorage.getItem('huangli.fs')]).toEqual(['', null]);
  });
});

describe('6.07 存储满：自己那一处没写的，底栏上面冒一句', () => {
  const heard = () => { const got: string[] = []; const on = (e: Event) => { got.push(String((e as CustomEvent).detail)); }; window.addEventListener('huangli:said', on); return { got, off: () => window.removeEventListener('huangli:said', on) }; };
  it.each([[true, /^没能存下来，手机存储空间可能满了/], [false, /^没能存下来，请检查浏览器/]] as const)('在 App 里：%s', async (app, say) => {
    native(app);
    await import('../src/services/platform'); // 先装它：真壳的标记早就在；测试里 @capacitor/core 一装就把假标记换掉
    const [{ saveRemind }, { useJia }] = [await import('../src/services/remind'), await import('../src/services/jia')];
    const h = heard();
    saveRemind({ moon: true });
    expect(h.got).toEqual([]);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); });
    saveRemind({ picked: true });
    let put!: (j: { birth: string }) => void;
    const Probe = () => { const [, save] = useJia(); put = save; return null; };
    render(<Probe />);
    act(() => put({ birth: '1998-05-16' }));
    h.off();
    expect(h.got).toHaveLength(2);
    for (const x of h.got) expect(x).toMatch(say);
  });
});

describe('6.08 恢复购买', () => {
  it('回话写在按钮上面，不写在弹层最顶上；开通的回话还在套餐上面；没办成的不用红底', async () => {
    const { AccountSheet } = await import('../src/ui/AccountSheet');
    const { purchaseProvider: store } = await import('../src/services/store');
    Object.assign(store, { available: true, isTest: false, buy: vi.fn(async () => ({ ok: false, error: 'product-not-found' })), restore: vi.fn(async () => false), manage: vi.fn(), manageable: vi.fn(async () => false) });
    const free = { status: 'free', signedIn: true } as const;
    render(<AccountSheet reason="join" user={{ id: 'r40', name: '测试', phone: null, email: 'test@example.test', provider: 'email', anonymous: false, avatar: null }} onClose={vi.fn()} entitlement={{ state: 'free', detail: free, refresh: vi.fn(async () => free) }} />);
    const after = (a: Element, b: Element) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    const plans = document.querySelector('.acct-plans')!, acts = document.querySelector('.acct-actions')!;
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: '恢复购买' })); });
    let alert = screen.getByRole('alert');
    expect(alert.textContent).toMatch(/没有找到可恢复的购买。请换回开通时用的问卦账号再试。/);
    expect([after(plans, alert), alert.nextElementSibling === acts]).toEqual([true, true]);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /年度会员/ })); });
    alert = screen.getByRole('alert');
    expect([alert.textContent, after(alert, plans)]).toEqual([expect.stringContaining('未扣款'), true]);
    expect(src('src/ui/AccountContent.css')).not.toMatch(/is-(bad|error)[^{]*\{[^}]*--xiong/);
    expect(src('src/ui/remind.css')).not.toMatch(/remind-warn[^{]*\{[^}]*--xiong/);
  });
});

describe('6.02 头一屏', () => {
  it('没填过的，今日页上不问换没换手机；点开填生日才有这一句', async () => {
    native(true);
    const { ForMe, AskBirth } = await import('../src/ui/ForMe');
    const line = () => document.querySelector('.keep-line');
    const home = render(<ForMe date="2026-12-24" />);
    await act(async () => { await new Promise((r) => setTimeout(r, 300)); });
    expect(line()).toBeNull();
    home.unmount();
    render(<AskBirth onDone={() => {}} />);
    await waitFor(() => expect(line()).not.toBeNull());
    expect([line()!.textContent, line()!.getAttribute('href')]).toEqual(['换了手机？把以前存的拿回来 ›', '#/cunfen']);
  });
});

describe('6.07 提醒页往下滑着点开一样、系统问时点了不允许', () => {
  it('页顶那句「没允许通知」和「打开手机设置」自己滑到眼前；允许了的不动', async () => {
    let perm = 'prompt', answer = 'denied';
    vi.doMock('@capacitor/local-notifications', () => ({ LocalNotifications: { checkPermissions: async () => ({ display: perm }), requestPermissions: async () => { perm = answer; return { display: perm }; }, getPending: async () => ({ notifications: [] }), cancel: async () => {}, schedule: async () => ({ notifications: [] }) } }));
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Load failed'); }));
    native(true);
    const seen: string[] = [];
    Element.prototype.scrollIntoView = function () { seen.push(`${this.className}${this.textContent!.includes('打开手机设置') ? '' : '（还是上一句）'}`); };
    const { RemindView } = await import('../src/ui/RemindView');
    const tap = async () => { const r = render(<RemindView />); fireEvent.click(await waitFor(() => { const x = [...document.querySelectorAll('label.remind-switch')].find((l) => l.textContent!.startsWith('初一、十五')); expect(x).toBeTruthy(); return x!.querySelector('input')!; }, { timeout: 5000 })); return r; };
    const r = await tap();
    await waitFor(() => expect(seen).toEqual(['remind-warn']), { timeout: 5000 });
    expect(document.querySelector('.remind-warn')!.textContent).toContain('打开手机设置');
    r.unmount(); localStorage.clear(); seen.length = 0; perm = 'prompt'; answer = 'granted';
    await tap();
    await act(async () => { await new Promise((ok) => setTimeout(ok, 200)); });
    expect(seen).toEqual([]);
    vi.doUnmock('@capacitor/local-notifications');
  });
});

describe('原生工程里写死的几处（没有 Xcode 也查得到）', () => {
  it('网址名没填也合法：空的、不以字母开头的，上传时会被退；占位的不当成真的微信登录', () => {
    const ids = [...src('ios/App/App.xcodeproj/project.pbxproj').matchAll(/WECHAT_APP_ID = "?([^";]*)"?;/g)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThan(0);
    for (const x of ids) { expect(x).toMatch(/^[A-Za-z][A-Za-z0-9+.-]*$/); expect(x.startsWith('wx')).toBe(false); }
    expect(src('ios/App/App/AppleSignIn.swift')).toContain('hasPrefix("wx")');
  });
  it('小组件库里那句介绍一行写得下（真机上一行约 24 字，折行会拆词）', () => {
    const say = /\.description\("([^"]+)"\)/.exec(src('ios/App/HuangliWidget/HuangliWidget.swift'))![1];
    expect(say.length).toBeLessThanOrEqual(24);
  });
  it('点通知的监听在启动时就挂上，不跟着提醒那一包等首屏画完', () => {
    const main = src('src/main.tsx');
    expect(main).toContain("'localNotificationActionPerformed'");
    expect(src('src/services/remind.ts')).not.toContain('localNotificationActionPerformed');
    expect(main.slice(0, main.indexOf("'localNotificationActionPerformed'"))).not.toMatch(/afterFirstView\(\(\) => \{[^}]*$/);
  });
});

describe('6.12 没网打开今日页', () => {
  it('说断网、一颗「重试」、存过的最近那天点得过去；没存过的不写；翻不到别的规则集存的', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Load failed'))));
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const { RULESET_TAG } = await import('../src/domain/almanacShared'), at = (d: string, tag = RULESET_TAG) => `rules=${encodeURIComponent(tag)}|${d}`;
    const { AlmanacLeaf } = await import('../src/ui/AlmanacLeaf');
    const kept = (days: Record<string, string>) => localStorage.setItem('huangli.days.v2', JSON.stringify(Object.fromEntries(Object.entries(days).map(([k, d]) => [k, { date: d, ganzhi: '壬申', yi: [], ji: [] }]))));
    kept({ [at('2026-12-18')]: '2026-12-18', [at('2026-12-21')]: '2026-12-21', [at('2026-12-23', 'old@1')]: '2026-12-23' });
    const a = render(<AlmanacLeaf date="2026-12-24" brief />);
    await waitFor(() => expect(a.container.querySelector('.leaf-kept')).toBeTruthy());
    expect(a.container.textContent!.replace(/[\u200b\u2060]/g, '')).toMatch(/网络断了，黄历暂时打不开；连上网会自动再试。重试12月21日（周一）的存过，还能看/);
    expect(a.container.querySelector('.leaf-kept')!.getAttribute('href')).toBe('#/today?d=2026-12-21');
    expect(a.container.querySelectorAll('.leaf-retry')).toHaveLength(1);
    a.unmount();
    localStorage.clear();
    const b = render(<AlmanacLeaf date="2026-12-25" brief />);
    await waitFor(() => expect(b.container.querySelector('.leaf-retry')).toBeTruthy());
    expect(b.container.querySelector('.leaf-kept')).toBeNull();
  });
});

describe('6.07 日历点了不允许', () => {
  it.each([['denied', 0, /^手机没允许加日历.*打开手机设置$/], ['', 1, /^2 个日子都加到日历了/]] as const)('回来是「%s」：不允许的不算放过了，不记，也不改口说「都放进手机日历了」', async (code, times, say) => {
    native(true);
    vi.doMock('@capacitor/core', () => ({ registerPlugin: () => ({ addMany: async () => { if (code) throw Object.assign(new Error('x'), { code }); } }), Capacitor: { isNativePlatform: () => true } }));
    const { CalendarButton } = await import('../src/ui/AddToCalendar');
    const done = vi.fn(), day = (date: string) => ({ title: '妈妈的农历生日', date });
    const { container } = render(<CalendarButton label="放进手机日历" name="家里的日子" done={done} days={() => [day('2027-01-05'), day('2028-01-24')]} />);
    fireEvent.click(container.querySelector('button')!);
    await waitFor(() => expect(container.querySelector('[role=status]')?.textContent!.replace(/[\u200b\u2060]/g, '')).toMatch(say));
    expect(done).toHaveBeenCalledTimes(times);
    vi.doUnmock('@capacitor/core');
  });
});

describe('允许通知以后马上离开 App', () => {
  /** 接口一直没答上（answer 前）的手机；schedule 排进 kept。 */
  const phone = async () => {
    type N = { id: number; title: string; body: string; schedule: { at: Date } };
    const kept: N[] = [];
    vi.doMock('@capacitor/local-notifications', () => ({ LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }), getPending: async () => ({ notifications: kept }), cancel: async (o: { notifications: { id: number }[] }) => { for (const x of o.notifications) kept.splice(kept.findIndex((n) => n.id === x.id), 1); }, schedule: async (o: { notifications: N[] }) => { kept.push(...o.notifications); return o; } } }));
    let answer = () => {};
    const { digestOf } = await import('../server/digest');
    const day = (n: number) => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    vi.stubGlobal('fetch', vi.fn((u: string) => (String(u).includes('/digest') ? new Promise((ok) => { answer = () => ok(new Response(JSON.stringify({ days: digestOf(day(0), 35) }), { headers: { 'content-type': 'application/json' } })); }) : Promise.reject(new TypeError('Load failed')))));
    localStorage.setItem('huangli.picked.v1', JSON.stringify({ banjia: day(12) }));
    native(true);
    return { kept, day, answer: () => answer() };
  };
  it('网慢，每天一句还没取到：定好的日子先排进手机；取到了再把每天一句补上，不重', async () => {
    const { kept, answer } = await phone();
    const { turnOn } = await import('../src/services/remind');
    expect(await turnOn({ picked: true, daily: '08:00' })).toBe(true);
    await waitFor(() => expect(kept.some((n) => /搬家/.test(n.title))).toBe(true), { timeout: 8000 });
    expect(kept.some((n) => /农历/.test(n.title))).toBe(false);
    answer();
    await waitFor(() => expect(kept.filter((n) => /农历/.test(n.title)).length).toBeGreaterThan(20), { timeout: 15000 });
    expect(new Set(kept.map((n) => +new Date(n.schedule.at))).size).toBe(kept.length);
    vi.doUnmock('@capacitor/local-notifications');
  }, 40_000);
  it('改完一秒内就切出去：等着的那一趟当场排，不等 1.2 秒', async () => {
    const { answer } = await phone();
    localStorage.setItem('huangli.remind.v1', JSON.stringify({ picked: true }));
    const { startRemind } = await import('../src/services/remind');
    const asks = () => vi.mocked(fetch).mock.calls.filter(([u]) => String(u).includes('/digest')).length;
    const hide = (on: boolean) => { vi.spyOn(document, 'hidden', 'get').mockReturnValue(on); document.dispatchEvent(new Event('visibilitychange')); };
    startRemind();
    expect(asks()).toBe(0);
    hide(true);
    await act(async () => { await new Promise((ok) => setTimeout(ok, 300)); });
    expect(asks()).toBe(1);
    hide(true); // 没有等着的，再切出去不多排一趟
    await act(async () => { await new Promise((ok) => setTimeout(ok, 100)); });
    expect(asks()).toBe(1);
    answer();
    vi.doUnmock('@capacitor/local-notifications');
  });
});
