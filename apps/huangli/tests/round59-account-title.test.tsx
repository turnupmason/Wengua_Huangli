/** @vitest-environment jsdom
 * 账号弹层的标题和里面放的是同一样：开通页写「开通会员」，登录单写「登录问卦」，账号页写「我的账号」。真 iPhone 上出过开通页顶着「登录问卦」。 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountSheet } from '../src/ui/AccountSheet';
import { purchaseProvider as store } from '../src/services/store';
import type { AccountReason } from '../src/ui/AccountFrame';
import type { CloudUser } from '../src/services/accounts';
import type { EntitlementState } from '../src/services/entitlement';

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
    if (user === null) expect(title()).toBe(reason === 'join' ? '开通会员' : '登录问卦');
    if (user) expect(title()).toBe(reason === 'join' && state === 'free' ? '开通会员' : '我的账号');
    if (user !== null || reason !== 'join') return;
    // 点「免费试」去登录，再退回来
    fireEvent.click(document.querySelector('.acct-primary')!); expect([title(), inside()]).toEqual(['登录问卦', '登录问卦']);
    fireEvent.click(screen.getByRole('button', { name: /会员有什么/ })); expect([title(), inside()]).toEqual(['开通会员', '开通会员']);
  });
  it('试过了的：没有「免费试」，标题照样对得上；付完在核对的写「我的账号」', async () => {
    store.offers = vi.fn(async () => ({ 'huangli.member.yearly': { price: '$29.99', trialDays: 0 }, 'huangli.member.monthly': { price: '$5.99', trialDays: 0 } }));
    render(sheet('join', { ...USER, id: `tried-${where}` }, 'free')); await screen.findByRole('button', { name: '开通会员' });
    expect([title(), inside()]).toEqual(['开通会员', '开通会员']);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: '开通会员' })); });
    expect(document.body.textContent).toContain('正在同步会员状态'); expect([title(), inside()]).toEqual(['我的账号', '我的账号']);
  });
  it('开着的时候登录上、退出，标题跟着换', async () => {
    const v = render(sheet('join', null, 'free')); fireEvent.click(document.querySelector('.acct-primary')!);
    v.rerender(sheet('join', USER, 'free')); await act(async () => {}); expect([title(), inside()]).toEqual(['开通会员', '开通会员']);
    v.rerender(sheet('join', USER, 'member')); await act(async () => {}); expect([title(), inside()]).toEqual(['我的账号', '我的账号']);
    v.rerender(sheet('account', null, 'member')); await act(async () => {}); expect([title(), inside()]).toEqual(['登录问卦', '登录问卦']);
  });
});
