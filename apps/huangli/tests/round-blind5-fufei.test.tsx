/** @vitest-environment jsdom
 * 盲审第五轮「账号与会员、开通页」（w39f、w41m）：先说能多得什么再说价钱；付过款的不催再付；恢复成了说一声。 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EntitlementAnswer } from '../src/domain/almanacShared';
import type { CloudUser } from '../src/services/accounts';
import { purchaseProvider as store } from '../src/services/store';
import { AccountSheet } from '../src/ui/AccountSheet';

vi.mock('../src/services/native', async (orig) => ({ ...(await orig<typeof import('../src/services/native')>()), isNative: () => !!(window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.() /* 网页上装载了 Capacitor 也有这个对象，回 false */, wechatReady: async () => false }));
const original = { ...store };
const free: EntitlementAnswer = { status: 'free', signedIn: true }, paid: EntitlementAnswer = { status: 'member', signedIn: true };
beforeEach(() => { Object.assign(store, { available: true, isTest: false, buy: vi.fn(async () => ({ ok: true })), restore: vi.fn(async () => false), manageable: vi.fn(async () => false) }); });
afterEach(() => { cleanup(); Object.assign(store, original); localStorage.clear(); });
let n = 0;
const user = (): CloudUser => ({ id: `fufei-${n++}`, email: 'jia@example.com', phone: null, name: '', avatar: null, anonymous: false, provider: 'email' });
const sheet = (u: CloudUser | null, a = free, reason: 'account' | 'join' = 'account', refresh: () => Promise<EntitlementAnswer | null> = async () => a) =>
  <AccountSheet reason={reason} user={u} entitlement={{ state: a.status as 'free' | 'member', detail: a, refresh }} onClose={() => {}} />;
const text = () => document.body.textContent!.replace(/[\u2060\u200b]/g, '').replace(/\u00a0/g, ' ');
const click = (name: string) => act(async () => { fireEvent.click(screen.getByRole('button', { name })); });
const before = (a: Element, b: Element) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

it('我的账号：价钱上面先说会员有什么；哪些免费拆成几条（w39f-3、11、12）', async () => {
  render(sheet(user())); await act(async () => {});
  expect(before(document.querySelector('.acct-perks')!, document.querySelector('.acct-plans')!)).toBe(true);
  expect(text()).toContain('圈出来排先后');
  const fold = [...document.querySelectorAll('.acct-help')].find((d) => /哪些免费/.test(d.querySelector('summary')!.textContent!))!;
  expect(fold.querySelectorAll('.acct-perks > li')).toHaveLength(7); // 盲审七 y21m：「每天的等级」和「哪天最好」分两条
});

it('商店收到过记录的：不给「没付过款」，「恢复购买」是唯一一颗实底的；不知道付成没有的，两样都给，「恢复购买」在前（w39f-4）', async () => {
  const v = render(sheet(user())); await click('开通会员');
  expect(text()).toContain('已收到订阅记录');
  expect(screen.queryByRole('button', { name: /我没有付过款/ })).toBeNull();
  expect([...document.querySelectorAll('.acct-primary')].map((x) => x.textContent)).toEqual(['恢复购买']);
  v.unmount();
  store.buy = vi.fn(async () => { throw Error('offline'); });
  render(sheet(user())); await click('开通会员');
  expect(before(screen.getByRole('button', { name: '恢复购买' }), screen.getByRole('button', { name: /我没有付过款/ }))).toBe(true);
});

it('恢复成了说一声，框里写「会员 已开通」；为开通来的说在外面（w39f-5、w41m）', async () => {
  const u = user(), refresh = async () => paid, said = vi.fn();
  const v = render(sheet(u, free, 'account', refresh)); await click('恢复购买');
  v.rerender(sheet(u, paid, 'account', refresh));
  expect(text()).toContain('已恢复，会员开通着。');
  expect(document.querySelector('.acct-status')!.textContent).toMatch(/^会员\s*已开通$/);
  v.unmount();
  window.addEventListener('huangli:said', said);
  const w = user(), j = render(sheet(w, free, 'join', refresh)); await click('恢复购买');
  j.rerender(sheet(w, paid, 'join', refresh));
  window.removeEventListener('huangli:said', said);
  expect(said.mock.calls.map(([e]) => (e as CustomEvent).detail)).toEqual(['已恢复，会员开通着。']);
});

it('取消了付款：「没有扣钱」单独一行（w39f-10）；会员页一直写着最晚哪天取消，过了那天不说（w39f-6）', async () => {
  store.buy = vi.fn(async () => ({ ok: false, cancelled: true }));
  const v = render(sheet(user())); await click('开通会员');
  expect(document.querySelector('.acct-bar [role=status]')!.textContent!.replace(/\u2060/g, '')).toBe('已取消，没有扣钱。');
  v.unmount();
  const till = (d: number): EntitlementAnswer => ({ ...paid, source: 'huangli', plan: 'yearly', until: new Date(Date.now() + d * 864e5).toISOString() });
  const m = render(sheet(user(), till(7)));
  expect(text()).toMatch(/不想续，\d+月\d+日以前取消。/);
  m.rerender(sheet(user(), till(1)));
  expect(text()).not.toContain('不想续，');
});

it('用密码登录时，回验证码那颗写「改用验证码登录」（w39f-8）', async () => {
  render(sheet(null)); await click('已设过密码的账号，用密码登录'.replace('用密码登录', (m) => [...m].join('\u2060')));
  await click('改用验证码登录');
  expect(screen.getByRole('button', { name: '获取验证码' })).toBeTruthy();
});

describe('App 里没登录的（w21f-1、4）', () => {
  beforeEach(() => { (window as { Capacitor?: unknown }).Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: {} }; });
  afterEach(() => { delete (window as { Capacitor?: unknown }).Capacitor; });
  it.each([free, paid])('%o：删记录的按钮一个叫法，删前说清手机里填的还在、订阅要自己停；换手机写「同一个苹果账户点恢复购买」', async (a) => {
    render(sheet(null, a, 'join')); await act(async () => {});
    expect(text()).toContain('换了设备，用同一个苹果账户点「恢复购买」就有'); expect(text()).not.toContain('这台手机'); // iPad 上也用（盲审五）
    await click('删除会员记录');
    const ask = screen.getByRole('alertdialog').textContent!.replace(/[\u2060\u200b]/g, '');
    expect(ask).toContain('「我家」、定好的日子、家里的日子和日课单都还在这台设备上'); expect(ask).toContain('开着的订阅不会跟着停');
  });
});
it('「我家」填之前、填好后写的发什么是同一句（w21f-2）', () => {
  const jia = readFileSync(resolve(__dirname, '../src/ui/JiaCard.tsx'), 'utf8');
  expect(jia.match(/查日子时只把\$\{SENT\}发给服务器/g)).toHaveLength(3); expect(jia).not.toContain('只送出生那年的干支');
});

describe('存资料、收费的低条（第二批）', () => {
  it('存在哪：我的账号、登录单、删账号列的是同一份', async () => {
    const all = '「我家」、定好的日子、家里的日子和日课单';
    const v = render(sheet(user())); await act(async () => {});
    expect(text()).toContain(`${all}，都只存在这台设备上。换手机前先存一份资料；日课单要另外存`);
    await click('删除账号');
    expect(screen.getByRole('alertdialog').textContent!.replace(/[\u2060\u200b]/g, '')).toContain(`${all}都还在这台设备上。`);
    v.unmount(); render(sheet(null)); expect(text()).toContain(`${all}，都只存在这台设备上。换设备前先存一份`);
  });
  it('「我家·2」的标题不叠成「我家·我家·2」；起了别的名字的照旧带「我家·」（w22m-7）', async () => {
    const { JiaCard } = await import('../src/ui/JiaCard');
    const set = (name: string) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 1, sets: [{ name: '我家', birth: '1990-05-05' }, { name, birth: '1991-05-05' }] }));
    const title = () => document.querySelector('.alm-jia summary b')!.textContent!.replace(/[\u2060\u200b]/g, '');
    set('我家·2'); const v = render(<JiaCard />); expect(title()).toBe('我家·2'); expect(text()).not.toMatch(/我家·2(?:属|）的生日)/); v.unmount(); // 也不当人名叫
    set('爸妈家'); render(<JiaCard />); expect(title()).toBe('我家·爸妈家');
  });
  it('存一份资料：预览带钟点，旧文件没有的照旧；推算里临时填的不在文件里，说一声；日课单文件说去哪导入（w22m-8、10）', async () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '1990-05-05' }] }));
    const { exportAll, readKeepFile } = await import('../src/services/keep'), { KeepPanel } = await import('../src/ui/KeepPanel');
    const raw = JSON.parse(exportAll());
    expect(readKeepFile(JSON.stringify(raw))!.tm).toMatch(/^\d\d:\d\d$/);
    expect(readKeepFile(JSON.stringify({ ...raw, tm: '<b>' }))!.tm).toBeUndefined();
    const v = render(<KeepPanel />); expect(text()).not.toContain('推算里临时填的'); v.unmount();
    localStorage.setItem('huangli.toolTrial.last', JSON.stringify({ hehun: { a: '1990-05-05' } }));
    render(<KeepPanel />); expect(text()).toContain('推算里临时填的生日不在里面，要留的记进「我家」。');
    const pick = async (body: string) => { await act(async () => { fireEvent.change(document.querySelector('input[type=file]')!, { target: { files: [Object.assign(new File([body], 'a.json'), { text: async () => body })] } }); }); };
    await pick(JSON.stringify({ ...raw, at: '2026-12-31', tm: '16:20' }));
    expect(text()).toMatch(/2026年12月31日（周四）16:20 ?存的，里面有：/);
    await pick(JSON.stringify([{ id: 'x', finals: [] }]));
    expect(text()).toContain('这是日课单的文件，到「日课单」页底下导入。');
  });
  it('iPad 上不写「手机」，量方位要另拿手机的那几句不动（w30f-5）', async () => {
    const ua = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)');
    try {
      vi.resetModules();
      const { tidy } = await import('../src/ui/tidy'), say = (s: string) => { const v = render(<p>{tidy(s)}</p>), t = v.container.textContent!.replace(/[\u2060\u200b]/g, '').replace(/\u00a0/g, ' '); v.unmount(); return t; };
      expect(say('存一份，换手机不丢')).toBe('存一份，换设备不丢');
      expect(say('换了手机？把以前存的找回来')).toBe('换了设备？把以前存的找回来');
      expect(say('手机没允许加日历，现在加不进去。到手机「设置」里找到它。')).toMatch(/^iPad 没允许加日历，现在加不进去。到「设置」里/);
      expect(say('手机日历里那条还会响，记得删掉。')).toMatch(/^日历里那条/);
      expect(say('打开手机指南针，把看到的度数填进来。')).toContain('手机指南针');
      expect(say('绑定的手机号，换手机号要重新验证。')).toContain('换手机号');
    } finally { ua.mockRestore(); vi.resetModules(); }
  });
});
