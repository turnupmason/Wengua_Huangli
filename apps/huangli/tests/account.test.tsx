/**
 * 账号与会员：服务器的会员来源与到期、网页付款的套餐对应、会员锁打开开通页、登录（开发假账号）与已登录各状态。
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { membershipOf } from '../server/almanac';
import { byProduct, isoDays } from '../src/services/store';
import { AccountSheet } from '../src/ui/AccountSheet';
import { AlmanacLock } from '../src/ui/common';
import type { CloudUser } from '../src/services/accounts';
import type { Package } from '@revenuecat/purchases-js';

const reply = (rows: unknown, user: unknown, comp: unknown = []) =>
  (async (url: string) => new Response(JSON.stringify(url.includes('/comp_members') ? comp : url.includes('/rest/') ? rows : user))) as unknown as typeof fetch;
const NOW = Date.parse('2026-12-06T00:00:00Z');
const long = '2026-10-01T00:00:00Z';

describe('membershipOf：会员来源与到期', () => {
  it('年度、月度订阅取最晚到期的一行', async () => {
    const rows = [{ expires_at: '2027-01-01T00:00:00Z', product_id: 'wengua.member.monthly' }, { expires_at: '2027-12-01T00:00:00Z', product_id: 'wengua.member.yearly' }];
    expect(await membershipOf('u', 'k', 'Bearer t', reply(rows, { created_at: long }), NOW)).toEqual({ member: true, plan: 'yearly', until: '2027-12-01T00:00:00Z' });
    expect((await membershipOf('u', 'k', 'Bearer t', reply([rows[0]], { created_at: long }), NOW)).plan).toBe('monthly');
  });
  it('内部会员永久，新账号三天体验，过期与游客不算', async () => {
    expect(await membershipOf('u', 'k', 'Bearer t', reply([], { created_at: long }, [{ user_id: 'u' }]), NOW)).toEqual({ member: true, plan: 'permanent', until: null });
    expect(await membershipOf('u', 'k', 'Bearer t', reply([], { created_at: '2026-12-05T00:00:00Z' }), NOW)).toEqual({ member: true, plan: 'trial', until: '2026-12-08T00:00:00.000Z' });
    expect((await membershipOf('u', 'k', 'Bearer t', reply([], { created_at: '2026-12-05T00:00:00Z', is_anonymous: true }), NOW)).member).toBe(false);
    expect(await membershipOf('u', 'k', 'Bearer t', reply([{ expires_at: '2026-12-01T00:00:00Z', product_id: 'wengua.member.yearly' }], { created_at: long }), NOW)).toEqual({ member: false, plan: null, until: null });
  });
  it('查询失败就报错（客户端显示「未取到、重试」）', async () => {
    const down = (async () => new Response('', { status: 500 })) as unknown as typeof fetch;
    await expect(membershipOf('u', 'k', 'Bearer t', down, NOW)).rejects.toThrow();
  });
});

describe('网页付款：套餐与问卦同一组商品', () => {
  it('按套餐认商品，Stripe 的 price_ ID 也能对上', () => {
    const pkg = (identifier: string, product: string) => ({ identifier, webBillingProduct: { identifier: product } }) as unknown as Package;
    const m = byProduct([pkg('$rc_annual', 'price_abc'), pkg('$rc_monthly', 'price_def'), pkg('single', 'wengua.reading.single')]);
    expect(m.get('wengua.member.yearly')?.identifier).toBe('$rc_annual');
    expect(m.get('wengua.member.monthly')?.identifier).toBe('$rc_monthly');
  });
  it('试用期折成天', () => {
    expect(isoDays('P3D')).toBe(3);
    expect(isoDays('P1W')).toBe(7);
    expect(isoDays(null)).toBe(0);
  });
});

it('会员锁的「开通会员」打开开通页', () => {
  const seen: string[] = [];
  const on = (e: Event) => seen.push((e as CustomEvent).detail);
  window.addEventListener('huangli:open-account', on);
  render(<AlmanacLock title="为搬家选日子" text="……" />);
  fireEvent.click(screen.getByRole('button', { name: '开通会员' }));
  window.removeEventListener('huangli:open-account', on);
  expect(seen).toEqual(['join']);
});

const ent = (state: 'checking' | 'free' | 'member' | 'error', detail: object | null = null) => ({ state, detail: detail as never, refresh: vi.fn() });
const sheet = (user: CloudUser | null, e = ent('free'), reason: 'account' | 'join' = 'account') => render(<AccountSheet reason={reason} user={user} entitlement={e} big={false} onBig={() => {}} onClose={() => {}} />);
const USER: CloudUser = { id: 'u', email: 'jia@example.com', phone: null, name: '', avatar: null, anonymous: false, provider: 'email' };

describe('登录（开发预览的本机假账号）', () => {
  afterEach(() => localStorage.clear());
  it('邮箱 → 验证码 → 登录，发出登录状态变化', async () => {
    const changed = vi.fn();
    window.addEventListener('huangli:auth-changed', changed);
    sheet(null, ent('free'), 'join');
    expect(screen.getByRole('heading', { name: '开通会员' })).toBeTruthy();
    expect(screen.getByText(/\$69\.99 \/ 年/)).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText('邮箱地址'), { target: { value: 'not-an-email' } });
    fireEvent.click(screen.getByRole('button', { name: '获取验证码' }));
    expect(screen.getByRole('alert').textContent).toContain('邮箱地址好像不对');
    fireEvent.change(screen.getByPlaceholderText('邮箱地址'), { target: { value: 'jia@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: '获取验证码' }));
    await screen.findByPlaceholderText('六位验证码');
    fireEvent.change(screen.getByPlaceholderText('六位验证码'), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: '登录' }));
    expect((await screen.findByRole('alert')).textContent).toContain('验证码不对');
    fireEvent.change(screen.getByPlaceholderText('六位验证码'), { target: { value: '000000' } });
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '登录' })));
    window.removeEventListener('huangli:auth-changed', changed);
    expect(changed).toHaveBeenCalled();
    expect(JSON.parse(localStorage.getItem('huangli.dev-account')!).email).toBe('jia@example.com');
  });
});

describe('已登录：四种会员状态', () => {
  it('免费：权益、包年包月、退出登录', () => {
    sheet(USER, ent('free'));
    expect(screen.getByText('jia')).toBeTruthy();
    expect(screen.getByText('免费版')).toBeTruthy();
    expect(screen.getByRole('button', { name: /年度会员/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /月度会员/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: '退出登录' })).toBeTruthy();
  });
  it('会员：显示到期日，不再推销', () => {
    sheet(USER, ent('member', { status: 'member', signedIn: true, plan: 'yearly', until: '2027-12-01T12:00:00Z' }));
    expect(screen.getByText(/年度会员 · 至 2027年12月1日/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /月度会员/ })).toBeNull();
  });
  it('永久会员不写日期', () => {
    sheet(USER, ent('member', { status: 'member', signedIn: true, plan: 'permanent', until: null }));
    expect(screen.getByText('永久会员')).toBeTruthy();
  });
  it('查询失败：给重试', () => {
    const e = ent('error');
    sheet(USER, e);
    fireEvent.click(screen.getByRole('button', { name: '重试' }));
    expect(e.refresh).toHaveBeenCalled();
  });
  it('查询中', () => {
    sheet(USER, ent('checking'));
    expect(screen.getByText('正在确认会员…')).toBeTruthy();
  });
  it('删除账号要再确认', async () => {
    sheet(USER, ent('free'));
    fireEvent.click(screen.getByRole('button', { name: '删除账号' }));
    expect(screen.getByRole('alertdialog').textContent).toContain('无法恢复');
  });
});

it('退出登录发出状态变化（开发假账号）', async () => {
  const { signOutAccount } = await import('../src/services/accounts');
  localStorage.setItem('huangli.dev-account', JSON.stringify(USER));
  const changed = vi.fn();
  window.addEventListener('huangli:auth-changed', changed);
  await signOutAccount();
  window.removeEventListener('huangli:auth-changed', changed);
  expect(changed).toHaveBeenCalled();
  expect(localStorage.getItem('huangli.dev-account')).toBeNull();
  await waitFor(() => true);
});
