/**
 * 账号与会员：服务器的会员来源与到期、网页付款的套餐对应、会员锁打开开通页、登录（开发假账号）与已登录各状态。
 */
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { huangliOf, membershipOf, wenguaOf } from '../server/almanac';
import { byProduct, HUANGLI_ENTITLEMENT, HUANGLI_OFFERING, isoDays, purchaseProvider } from '../src/services/store';
import { AccountSheet } from '../src/ui/AccountSheet';
import { AlmanacLock } from '../src/ui/common';
import type { CloudUser } from '../src/services/accounts';
import type { Package } from '@revenuecat/purchases-js';

const reply = (rows: unknown, user: unknown, comp: unknown = []) =>
  (async (url: string) => new Response(JSON.stringify(url.includes('/comp_members') ? comp : url.includes('/rest/') ? rows : user))) as unknown as typeof fetch;
const NOW = Date.parse('2026-12-06T00:00:00Z');
const long = '2026-10-01T00:00:00Z';

describe('wenguaOf：梅花易数会员的来源与到期', () => {
  it('年度、月度订阅取最晚到期的一行', async () => {
    const rows = [{ expires_at: '2027-01-01T00:00:00Z', product_id: 'wengua.member.monthly' }, { expires_at: '2027-12-01T00:00:00Z', product_id: 'wengua.member.yearly' }];
    expect(await wenguaOf('u', 'k', 'Bearer t', reply(rows, { created_at: long }), NOW)).toEqual({ member: true, source: 'wengua', plan: 'yearly', until: '2027-12-01T00:00:00Z' });
    expect((await wenguaOf('u', 'k', 'Bearer t', reply([rows[0]], { created_at: long }), NOW)).plan).toBe('monthly');
  });
  it('内部会员永久；新账号不再送体验（D-0023 试用只在订阅时一次）；过期与游客不算', async () => {
    expect(await wenguaOf('u', 'k', 'Bearer t', reply([], { created_at: long }, [{ user_id: 'u' }]), NOW)).toEqual({ member: true, source: 'wengua', plan: 'permanent', until: null });
    expect(await wenguaOf('u', 'k', 'Bearer t', reply([], { created_at: '2026-12-05T00:00:00Z' }), NOW)).toEqual({ member: false, source: null, plan: null, until: null });
    expect((await wenguaOf('u', 'k', 'Bearer t', reply([], { created_at: '2026-12-05T00:00:00Z', is_anonymous: true }), NOW)).member).toBe(false);
    expect((await wenguaOf('u', 'k', 'Bearer t', reply([{ expires_at: '2026-12-01T00:00:00Z', product_id: 'wengua.member.yearly' }], { created_at: long }), NOW)).member).toBe(false);
  });
  it('查询失败就报错（客户端显示「未取到、重试」）', async () => {
    const down = (async () => new Response('', { status: 500 })) as unknown as typeof fetch;
    await expect(wenguaOf('u', 'k', 'Bearer t', down, NOW)).rejects.toThrow();
  });
});

/** 梅花易数（Supabase）与 RevenueCat 两边的假答复；rc 为 null 表示 RevenueCat 出错。 */
const both = (rows: unknown, user: unknown, rc: unknown | null, comp: unknown = []) => {
  const seen: string[] = [];
  const f = (async (url: string, init?: RequestInit) => {
    seen.push(url);
    if (url.startsWith('https://api.revenuecat.com/')) {
      expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer sk_test');
      return rc === null ? new Response('', { status: 500 }) : new Response(JSON.stringify(rc));
    }
    return new Response(JSON.stringify(url.includes('/comp_members') ? comp : url.includes('/rest/') ? rows : user));
  }) as unknown as typeof fetch;
  return { f, seen };
};
const rcEnt = (ent?: object) => ({ subscriber: { entitlements: ent ? { huangli_member: ent } : { member: { expires_date: '2027-12-01T00:00:00Z' } } } });
const env = (f: typeof fetch, revenueCatKey: string | undefined = 'sk_test') => ({ supabaseUrl: 'https://sb', supabaseAnonKey: 'k', revenueCatKey, fetcher: f });

describe('membershipOf：黄历会员 = 梅花易数会员 或 huangli_member（D-0009）', () => {
  it('只买黄历：huangli_member 有效即是会员，按 Supabase 用户 id 查', async () => {
    const { f, seen } = both([], { created_at: long }, rcEnt({ expires_date: '2027-01-05T00:00:00Z', purchase_date: '2026-12-05T00:00:00Z', product_identifier: 'price_abc' }));
    expect(await membershipOf('user-1', env(f), 'Bearer t', NOW)).toEqual({ member: true, source: 'huangli', plan: 'monthly', until: '2027-01-05T00:00:00Z' });
    expect(seen).toContain('https://api.revenuecat.com/v1/subscribers/user-1');
  });
  it('年度：商品 ID 或时长超过两个月', async () => {
    const yearly = both([], { created_at: long }, rcEnt({ expires_date: '2027-12-05T00:00:00Z', purchase_date: '2026-12-05T00:00:00Z', product_identifier: 'price_x' }));
    expect((await membershipOf('u', env(yearly.f), 'Bearer t', NOW)).plan).toBe('yearly');
  });
  it('梅花易数会员照样可用；权益 member（梅花易数）在 RevenueCat 里不算黄历会员', async () => {
    const w = both([{ expires_at: '2027-03-01T00:00:00Z', product_id: 'wengua.member.monthly' }], { created_at: long }, rcEnt());
    expect(await membershipOf('u', env(w.f), 'Bearer t', NOW)).toEqual({ member: true, source: 'wengua', plan: 'monthly', until: '2027-03-01T00:00:00Z' });
    const none = both([], { created_at: long }, rcEnt());
    expect((await membershipOf('u', env(none.f), 'Bearer t', NOW)).member).toBe(false);
  });
  it('过期的 huangli_member 不算；两边都有取到期晚的；永久优先', async () => {
    const old = both([], { created_at: long }, rcEnt({ expires_date: '2026-12-01T00:00:00Z' }));
    expect((await membershipOf('u', env(old.f), 'Bearer t', NOW)).member).toBe(false);
    const two = both([{ expires_at: '2027-01-01T00:00:00Z', product_id: 'wengua.member.monthly' }], { created_at: long }, rcEnt({ expires_date: '2027-06-01T00:00:00Z', product_identifier: 'huangli.member.yearly' }));
    expect((await membershipOf('u', env(two.f), 'Bearer t', NOW)).source).toBe('huangli');
    const comp = both([], { created_at: long }, rcEnt({ expires_date: '2027-06-01T00:00:00Z' }), [{ user_id: 'u' }]);
    expect((await membershipOf('u', env(comp.f), 'Bearer t', NOW)).plan).toBe('permanent');
    const trial = both([], { created_at: '2026-12-05T00:00:00Z' }, rcEnt({ expires_date: '2027-06-01T00:00:00Z', product_identifier: 'huangli.member.yearly' }));
    expect(await membershipOf('u', env(trial.f), 'Bearer t', NOW)).toMatchObject({ source: 'huangli', plan: 'yearly' });
  });
  it('没配 RevenueCat 密钥：只认梅花易数会员，不去问 RevenueCat', async () => {
    const { f, seen } = both([], { created_at: long }, rcEnt({ expires_date: '2027-06-01T00:00:00Z' }));
    expect((await membershipOf('u', env(f, ''), 'Bearer t', NOW)).member).toBe(false);
    expect(seen.some((u) => u.includes('revenuecat'))).toBe(false);
  });
  it('一边查不到：另一边已是付费会员就算；否则报查询失败', async () => {
    const paid = both([{ expires_at: '2027-03-01T00:00:00Z', product_id: 'wengua.member.yearly' }], { created_at: long }, null);
    expect((await membershipOf('u', env(paid.f), 'Bearer t', NOW)).member).toBe(true);
    const free = both([], { created_at: long }, null);
    await expect(membershipOf('u', env(free.f), 'Bearer t', NOW)).rejects.toThrow('revenuecat');
    const newAcct = both([], { created_at: '2026-12-05T00:00:00Z' }, null);
    await expect(membershipOf('u', env(newAcct.f), 'Bearer t', NOW)).rejects.toThrow();
    const newOk = both([], { created_at: '2026-12-05T00:00:00Z' }, rcEnt());
    expect((await membershipOf('u', env(newOk.f), 'Bearer t', NOW)).member).toBe(false); // 新注册不再自动是会员
    const sbDown = (async (url: string) => (url.includes('revenuecat') ? new Response(JSON.stringify(rcEnt({ expires_date: '2027-06-01T00:00:00Z' }))) : new Response('', { status: 500 }))) as unknown as typeof fetch;
    expect((await membershipOf('u', env(sbDown), 'Bearer t', NOW)).source).toBe('huangli');
  });
  it('沙盒（测试卡）买的：正式环境不算，开发环境算', async () => {
    const rc = { subscriber: { entitlements: { huangli_member: { expires_date: '2027-01-07T00:00:00Z', product_identifier: 'price_sb' } }, subscriptions: { price_sb: { is_sandbox: true } } } };
    const r = both([], { created_at: long }, rc);
    expect((await membershipOf('u', env(r.f), 'Bearer t', NOW)).member).toBe(false);
    expect(await membershipOf('u', { ...env(r.f), revenueCatSandbox: true }, 'Bearer t', NOW)).toMatchObject({ member: true, source: 'huangli', plan: 'monthly' });
  });
  it('huangliOf 只读 huangli_member', async () => {
    const r = both([], {}, rcEnt({ expires_date: null }));
    expect(await huangliOf('u', 'sk_test', r.f, NOW)).toEqual({ member: true, source: 'huangli', plan: 'permanent', until: null });
  });
});

describe('网页付款：只卖黄历自己的商品', () => {
  it('黄历 Offering 的套餐对到 huangli.member.*，Stripe 的 price_ ID 也能对上', () => {
    const pkg = (identifier: string, product: string) => ({ identifier, webBillingProduct: { identifier: product } }) as unknown as Package;
    const m = byProduct([pkg('$rc_annual', 'price_abc'), pkg('$rc_monthly', 'price_def')]);
    expect(m.get('huangli.member.yearly')?.identifier).toBe('$rc_annual');
    expect(m.get('huangli.member.monthly')?.identifier).toBe('$rc_monthly');
    expect(HUANGLI_ENTITLEMENT).toBe('huangli_member');
    expect(HUANGLI_OFFERING).toBe('huangli');
  });
  it('试用期折成天', () => {
    expect(isoDays('P3D')).toBe(3);
    expect(isoDays('P1W')).toBe(7);
    expect(isoDays(null)).toBe(0);
  });
});

it('会员锁的「免费试 7 天」打开开通页（第十一轮 J、D-0039：按钮照实写试用）', () => {
  const seen: string[] = [];
  const on = (e: Event) => seen.push((e as CustomEvent).detail);
  window.addEventListener('huangli:open-account', on);
  render(<AlmanacLock title="为搬家选日子" text="……" />);
  fireEvent.click(screen.getByRole('button', { name: '免费试 7 天' }));
  window.removeEventListener('huangli:open-account', on);
  expect(seen).toEqual(['join']);
});

const ent = (state: 'checking' | 'free' | 'member' | 'error', detail: object | null = null) => ({ state, detail: detail as never, refresh: vi.fn() });
const sheet = (user: CloudUser | null, e = ent('free'), reason: 'account' | 'join' = 'account') => render(<AccountSheet reason={reason} user={user} entitlement={e} onClose={() => {}} />);
const USER: CloudUser = { id: 'u', email: 'jia@example.com', phone: null, name: '', avatar: null, anonymous: false, provider: 'email' };

it('开通页标题带正在看的月份，剩不到一周的不带；超大字时登录、条款不压在底下那条里，好处先摆一条', () => {
  const now = new Date(), ym = (n: number) => { const d = new Date(now.getFullYear(), now.getMonth() + n, 1); return [`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, d.getMonth() + 1] as const; };
  const head = (hash: string) => { location.hash = hash; const { unmount } = sheet(null, ent('free'), 'join'); const s = document.querySelector('.acct-ask')!.textContent!.replace(/[\u2060\s]/g, ''); unmount(); return s; };
  expect(head(`#/pick?e=banjia&m=${ym(2)[0]}`)).toBe(`看搬家入宅${ym(2)[1]}月哪几天能用`);
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 26, 10) });
  expect(head('#/pick?e=banjia&m=2026-12')).toBe('看搬家入宅哪几天能用');
  expect(head('#/pick?e=banjia&m=2027-01')).toBe('看搬家入宅1月哪几天能用');
  vi.useRealTimers(); location.hash = '';
  document.documentElement.dataset.fs = '3';
  sheet(null, ent('free'), 'join');
  expect(document.querySelectorAll('.acct-pitch > .acct-perks > li')).toHaveLength(1);
  expect(document.querySelector('.acct-bar .acct-foot')).toBeNull(); expect(document.querySelector('.acct-pitch > .acct-foot')).toBeTruthy();
  delete document.documentElement.dataset.fs;
});

describe('登录（开发预览的本机假账号）', () => {
  afterEach(() => localStorage.clear());
  it('邮箱 → 验证码 → 登录，发出登录状态变化', async () => {
    const changed = vi.fn();
    window.addEventListener('huangli:auth-changed', changed);
    sheet(null, ent('free'), 'join');
    expect(screen.getByRole('heading', { name: '开通会员' })).toBeTruthy();
    expect(document.body.textContent).toMatch(/29\.99 美元 \/ 年/); // 数字连单位包在不断行的块里，文字分在几个元素
    // 试用报告 L：权益列上推算工具；D-0023：试用只一句、不再有「新账号送 3 天」；D-11：只说会员随账号走；退款一行。
    expect(document.body.textContent).toContain('八字合婚、起名、解梦');
    expect(document.body.textContent).not.toMatch(/新账号|3 天/);
    expect(document.body.textContent!.split('先免费试用 7 天').length - 1).toBe(1);
    expect(document.body.textContent).toContain('退款规则见使用条款');
    // 头一屏不放登录：能多得什么、两档价钱、怎么试，一颗按钮；点了才登录（大屏 2）
    expect(document.body.textContent).toMatch(/比按月付省 41\.89 美元/);
    expect(document.body.textContent!.replace(/\u00a0/g, ' ').replace(/\u2060/g, '')).toContain('先免费试 7 天，第 8 天起按 29.99 美元 / 年 扣款，随时可取消');
    fireEvent.click(screen.getByRole('button', { name: /月度会员/ }));
    expect(document.body.textContent!.replace(/\u00a0/g, ' ').replace(/\u2060/g, '')).toContain('第 8 天起按 5.99 美元 / 月 扣款');
    expect(screen.queryByPlaceholderText('邮箱地址')).toBeNull();
    expect([...document.querySelectorAll('.acct-primary')]).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: '免费试 7 天' }));
    expect(document.body.textContent).toContain('「我家」、定好的日子和日课单，都只存在这台设备上。换设备前先存一份'); // D-0041：没打开「存到账号」时说只存在这台
    expect(document.body.textContent).not.toContain('记录随账号保存');
    expect(document.body.textContent).not.toContain('换设备也在'); // 第六轮 B-30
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
  // 创始人 2026-12-15：线上付了款，服务器没认成会员，开通页找不到「管理订阅」，取消不了。
  it('付了款服务器还说免费：商店里有订阅就给「管理订阅」；没有就不给', async () => {
    const p = purchaseProvider as unknown as Record<string, unknown>;
    p.manage = vi.fn(async () => {});
    p.manageable = async () => true;
    try {
      sheet(USER, ent('free'));
      expect(await screen.findByRole('button', { name: '管理订阅' })).toBeTruthy();
    } finally {
      delete p.manage;
      delete p.manageable;
    }
    cleanup();
    sheet(USER, ent('free'));
    await act(async () => {});
    expect(screen.queryAllByRole('button', { name: '管理订阅' })).toHaveLength(0);
  });
  it('免费：权益、包年包月、退出登录', () => {
    sheet(USER, ent('free'));
    expect(screen.getByText('jia')).toBeTruthy();
    expect(screen.getByText('免费版')).toBeTruthy();
    expect(screen.getByRole('button', { name: /年度会员/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /月度会员/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: '退出登录' })).toBeTruthy();
  });
  it('黄历会员：显示到期日与「只含黄历」，不再推销', () => {
    sheet(USER, ent('member', { status: 'member', signedIn: true, source: 'huangli', plan: 'yearly', until: '2027-12-01T12:00:00Z' }));
    expect(screen.getByText(/年度会员（到2027年12月1日）/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /月度会员/ })).toBeNull();
  });
  it('梅花易数会员：照样是会员，但页面上不提梅花易数', () => {
    sheet(USER, ent('member', { status: 'member', signedIn: true, source: 'wengua', plan: 'monthly', until: '2027-03-01T12:00:00Z' }));
    expect(screen.getByText(/月度会员（到2027年3月1日）/)).toBeTruthy();
    expect(document.body.textContent).not.toContain('梅花');
  });
  it('永久会员不写日期', () => {
    sheet(USER, ent('member', { status: 'member', signedIn: true, source: 'wengua', plan: 'permanent', until: null }));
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

it.each([['month', '月度会员'], ['year', '年度会员']])('官网 %s 选择在登录前后均保留，不承诺付费资格', (plan, label) => {
  const before = location.href;
  try {
    history.replaceState(null, '', '#/pick?join=1&plan=' + plan);
    const guest = sheet(null, ent('free'), 'join');
    const on = () => [...document.querySelectorAll('.acct-plan[aria-pressed=true]')].map((x) => x.textContent).join('｜');
    expect(on()).toMatch(new RegExp(`^${label}[^｜]*$`));
    guest.unmount();
    sheet(USER, ent('free'), 'join');
    expect(on()).toMatch(new RegExp(`^${label}[^｜]*$`));
    expect(document.body.textContent).not.toContain('先免费试用');
  } finally { history.replaceState(null, '', before); }
});
