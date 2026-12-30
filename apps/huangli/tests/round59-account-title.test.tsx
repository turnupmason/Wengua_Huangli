/** @vitest-environment jsdom
 * 账号弹层的标题和里面放的是同一样：开通页写「开通会员」，登录单写「登录问卦」，账号页写「我的账号」。真 iPhone 上出过开通页顶着「登录问卦」。 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountSheet } from '../src/ui/AccountSheet';
import { purchaseProvider as store } from '../src/services/store';
import type { AccountReason } from '../src/ui/AccountFrame';
import type { CloudUser } from '../src/services/accounts';
import type { EntitlementState } from '../src/services/entitlement';

// Capacitor 装载时就认定了是不是 App，后面再塞宿主标记它不看：跟着标记走，「App」那一组才真按 App 跑（2026-12-29）
vi.mock('../src/services/native', async (orig) => ({ ...(await orig<typeof import('../src/services/native')>()), isNative: () => !!(window as { Capacitor?: unknown }).Capacitor, wechatReady: async () => false }));
const USER: CloudUser = { id: 'u', email: 'jia@example.com', phone: null, name: '', avatar: null, anonymous: false, provider: 'email' };
const STATES: EntitlementState[] = ['checking', 'free', 'member', 'error'];
const original = { ...store };
beforeEach(() => { Object.assign(store, { available: true, isTest: false, buy: vi.fn(async () => ({ ok: true })), restore: vi.fn(async () => false), manageable: vi.fn(async () => false) }); });
afterEach(() => { cleanup(); delete store.offers; Object.assign(store, original); delete (window as { Capacitor?: unknown }).Capacitor; localStorage.clear(); });
const sheet = (reason: AccountReason, user: CloudUser | null | undefined, state: EntitlementState) => <AccountSheet reason={reason} user={user} entitlement={{ state, detail: null, refresh: vi.fn(async () => null) }} onClose={() => {}} />;
const title = () => document.querySelector('.acct-head h2')!.textContent;
/** 里面放的是哪一样，照屏上的东西认。 */
const inside = () => { const has = (s: string) => !!document.querySelector(`.acct-body ${s}`); return has('.acct-ask') && has('.acct-plans') ? '开通会员' : has('input[type=email]') ? '登录问卦' : '我的账号'; };

describe.each(['网页', 'App'])('%s', (where) => {
  beforeEach(() => { if (where === 'App') (window as { Capacitor?: unknown }).Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: {} }; });
  it.each((['account', 'join'] as const).flatMap((r) => [undefined, null, USER].flatMap((u) => STATES.map((s) => [r, u === undefined ? '正在读' : u ? '登录了' : '没登录', s, u] as const))))('%s、%s、%s', async (reason, _who, state, user) => {
    render(sheet(reason, user, state)); await act(async () => {});
    if (user !== undefined) expect(title()).toBe(inside());
    const guest = where === 'App' && user === null && reason === 'join'; // App 里不登录也能开通：直接是开通那一屏
    if (user === null) expect(title()).toBe(where === 'App' && state === 'member' ? '我的账号' /* 没登录就开通过的，点进来就是取消续费、恢复购买那屏（盲审三 t02m-4） */ : reason !== 'join' ? '登录问卦' : guest && state !== 'free' ? '我的账号' : '开通会员');
    if (user) expect(title()).toBe(reason === 'join' && state === 'free' ? '开通会员' : '我的账号');
    if (user !== null || reason !== 'join') return;
    // 网页点「免费试」去登录，App 点「已有账号，登录」；再退回来
    const was = title(); fireEvent.click(guest ? screen.getByRole('button', { name: '已有账号，登录' }) : document.querySelector('.acct-primary')!); expect([title(), inside()]).toEqual(['登录问卦', '登录问卦']);
    fireEvent.click(screen.getByRole('button', { name: /‹ 会员有什么/ })); expect([title(), inside()]).toEqual([was, was]);
  });
  it('没登录就开通了的：App 里「我的账号」写着会员，能恢复、能去登录，没有退出登录；点了付款又取消的，去登录还是登录页', async () => {
    const guest = (state: EntitlementState) => <AccountSheet reason="account" user={null} entitlement={{ state, detail: { status: state === 'member' ? 'member' : 'free', signedIn: true, source: 'huangli', plan: 'yearly', until: '2099-01-01T00:00:00Z' }, refresh: vi.fn(async () => null) }} onClose={() => {}} />;
    const v = render(guest('free')); await act(async () => {}); expect(title()).toBe('登录问卦');
    const skip = screen.queryByRole('button', { name: '不登录，开通会员或恢复购买' }); expect(!!skip).toBe(where === 'App');
    if (skip) { fireEvent.click(skip); await act(async () => {}); expect([title(), inside()]).toEqual(['我的账号', '我的账号']); expect(screen.getByRole('button', { name: '恢复购买' })).toBeTruthy(); }
    v.rerender(guest('member')); await act(async () => {}); if (where === '网页') return expect(title()).toBe('登录问卦');
    expect([title(), inside()]).toEqual(['我的账号', '我的账号']); expect(document.body.textContent).toMatch(/年度会员（到2099年1月1日）[\s\S]*登录以后跟着账号走/);
    expect(screen.queryByRole('button', { name: '退出登录' })).toBeNull(); expect(screen.getByRole('button', { name: '删除会员记录' })).toBeTruthy(); expect(screen.getByRole('button', { name: '恢复购买' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '已有账号，登录' })); expect(title()).toBe('登录问卦'); fireEvent.click(screen.getByRole('button', { name: '‹ 返回' })); expect(title()).toBe('我的账号');
  });
  it('试过了的：没有「免费试」，标题照样对得上；付完在核对的写「我的账号」', async () => {
    store.offers = vi.fn(async () => ({ 'huangli.member.yearly': { price: '$29.99', trialDays: 0 }, 'huangli.member.monthly': { price: '$5.99', trialDays: 0 } }));
    render(sheet('join', { ...USER, id: `tried-${where}` }, 'free')); await screen.findByRole('button', { name: '开通会员' });
    expect([title(), inside()]).toEqual(['开通会员', '开通会员']);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: '开通会员' })); });
    expect(document.body.textContent).toContain('正在同步会员状态'); expect([title(), inside()]).toEqual(['我的账号', '我的账号']);
  });
  it('开着的时候登录上、退出，标题跟着换', async () => {
    const v = render(sheet('join', null, 'free')); await act(async () => {}); fireEvent.click(where === 'App' ? screen.getByRole('button', { name: '已有账号，登录' }) : document.querySelector('.acct-primary')!);
    v.rerender(sheet('join', USER, 'free')); await act(async () => {}); expect([title(), inside()]).toEqual(['开通会员', '开通会员']);
    v.rerender(sheet('join', USER, 'member')); await act(async () => {}); expect([title(), inside()]).toEqual(['我的账号', '我的账号']);
    v.rerender(sheet('account', null, 'member')); await act(async () => {}); expect([title(), inside()]).toEqual(['登录问卦', '登录问卦']);
  });
});
