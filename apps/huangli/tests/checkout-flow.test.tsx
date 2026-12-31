import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AccountSheet } from '../src/ui/AccountSheet';
import { purchaseProvider as store, type PurchaseResult } from '../src/services/store';
import type { EntitlementAnswer } from '../src/domain/almanacShared';
import { useEntitlement } from '../src/services/entitlement';
import { huangliOf } from '../server/almanac';

const original = { ...store };
let counter = 0;
const free: EntitlementAnswer = { status: 'free', signedIn: true };
const member: EntitlementAnswer = { status: 'member', signedIn: true, source: 'huangli', plan: 'monthly', until: '2027-05-12T12:00:00Z' };
const product = 'huangli.member.monthly';
const yearly = 'huangli.member.yearly';
const user = () => ({ id: 'bill-' + ++counter, name: '测试', phone: null, email: 'test@example.test', provider: 'email', anonymous: false, avatar: null });
const sheet = (u: ReturnType<typeof user>, refresh = vi.fn(async (): Promise<EntitlementAnswer | null> => free), detail = free, close = vi.fn()) =>
  <AccountSheet reason="join" user={u} onClose={close} entitlement={{ state: detail.status === 'member' ? 'member' : 'free', detail, refresh }} />;
const button = (name: string | RegExp) => screen.getByRole('button', { name });
/** 挑一档，再按底下那一颗。 */
const GO = /^(免费试 7 天|开通会员|请稍候…)$/;
const buy = async (name: RegExp) => { await click(name); await click(GO); };
const click = async (name: string | RegExp) => { await act(async () => { fireEvent.click(button(name)); }); };

beforeEach(() => {
  Object.assign(store, { available: true, isTest: false, buy: vi.fn(async () => ({ ok: true })), restore: vi.fn(async () => false), manage: vi.fn(), manageable: vi.fn(async () => false) });
});
afterEach(() => {
  cleanup();
  delete store.offers;
  delete store.manageable;
  delete store.manage;
  Object.assign(store, original);
  vi.useRealTimers();
  vi.unstubAllGlobals();
  localStorage.clear();
});

it('两种周期同批查价，未收到当地价格不允许付款，失败可重试，缺货套餐不报价', async () => {
  const offers = vi.fn().mockRejectedValueOnce(Error('offline')).mockResolvedValue({ [yearly]: { price: 'HK$239.00', trialDays: 7 } });
  store.offers = offers;
  render(sheet(user()));
  expect(button(/年度会员/).hasAttribute('disabled')).toBe(true);
  expect(document.body.textContent).not.toContain('29.99 美元');
  await screen.findByRole('button', { name: '重新查价' });
  await click('重新查价');
  expect(offers).toHaveBeenCalledTimes(2);
  expect(document.body.textContent).not.toContain('按美元扣款');
  expect(button(/年度会员/).textContent).toContain('HK$239.00');
  expect(button('免费试 7 天').hasAttribute('disabled')).toBe(false);
  expect(button(/月度会员/).hasAttribute('disabled')).toBe(true);
  await buy(/年度会员/);
  expect(store.buy).toHaveBeenCalledWith(yearly);
});
it.each([product, yearly])('%s：商店受理后等待服务端确认，不能二次购买，到账后撤下待核对提示', async id => {
  const u = user();
  const refresh = vi.fn(async (): Promise<EntitlementAnswer | null> => free);
  const v = render(sheet(u, refresh));
  await buy(id === yearly ? /年度会员/ : /月度会员/);
  expect(store.buy).toHaveBeenCalledWith(id);
  expect(refresh).toHaveBeenCalledOnce();
  expect(document.body.textContent).toContain('已收到订阅记录');
  expect(document.body.textContent).not.toMatch(/已开通，谢谢|已恢复会员|免费版/);
  expect(screen.queryByRole('button', { name: /年度会员/ })).toBeNull();
  expect(button('管理订阅')).toBeTruthy();
  v.rerender(sheet(u, refresh, member));
  expect(document.body.textContent).toContain('月度会员');
  expect(document.body.textContent).not.toContain('会员正在开通');
  v.rerender(sheet(u, refresh, free));
  expect(button(/月度会员/)).toBeTruthy();
});
it('付款中关闭重开、切换账号、重复点击，原账号只有一次购买，取消后可再次选择', async () => {
  const u = user();
  let resolve!: (x: PurchaseResult) => void;
  store.buy = vi.fn(() => new Promise<PurchaseResult>(ok => { resolve = ok; }));
  const v = render(sheet(u));
  await buy(/月度会员/);
  fireEvent.click(button(GO));
  v.unmount();
  const other = render(sheet(user()));
  expect(button(GO).hasAttribute('disabled')).toBe(false);
  other.rerender(sheet(u));
  expect(button(GO).hasAttribute('disabled')).toBe(true);
  expect(store.buy).toHaveBeenCalledOnce();
  await act(async () => resolve({ ok: false, cancelled: true }));
  expect(button(GO).hasAttribute('disabled')).toBe(false);
  expect(screen.queryByRole('alert')).toBeNull();
});
it('商店结果未知先核账，不循环扣款，商店确认但服务端未确认也不说已恢复', async () => {
  store.buy = vi.fn(async () => { throw Error('connection lost'); });
  store.restore = vi.fn(async () => true);
  const u = user();
  const v = render(sheet(u));
  await buy(/月度会员/);
  expect(document.body.textContent).toContain('已经付了款的，点「恢复购买」，不要再付一次');
  await click('恢复购买');
  expect(document.body.textContent).toContain('会员正在开通');
  expect(document.body.textContent).not.toContain('已恢复会员');
  expect(store.buy).toHaveBeenCalledOnce();
  v.unmount();
  render(sheet(u));
  expect(screen.queryByRole('button', { name: /月度会员/ })).toBeNull();
  // 商店说有这笔的，不给「没付过款」：一点就能再付一次；商店改口说没有了，才给（w39f-4）
  expect(screen.queryByRole('button', { name: '我没有付过款，返回套餐' })).toBeNull();
  store.restore = vi.fn(async () => false);
  await click('恢复购买');
  expect(document.body.textContent).toContain('没查到这笔付款');
  await click('返回套餐');
  expect(button(/月度会员/)).toBeTruthy();
});
it('商品缺失、查不到订单和恢复异常分别给出可执行提示', async () => {
  store.buy = vi.fn(async () => ({ ok: false, error: 'product-not-found' }));
  const v = render(sheet(user()));
  await buy(/年度会员/);
  expect(screen.getByRole('alert').textContent).toContain('未扣款');
  await click('恢复购买');
  expect(screen.getByRole('alert').textContent).toContain('没有找到可恢复的购买');
  store.restore = vi.fn(async () => { throw Error('offline'); });
  await click('恢复购买');
  expect(screen.getByRole('alert').textContent).toContain('检查网络');
  v.unmount();
});
it('已受理仅在两次自动复查中读权益，不会再次下单', async () => {
  vi.useFakeTimers();
  const refresh = vi.fn(async (): Promise<EntitlementAnswer | null> => null);
  render(sheet(user(), refresh));
  await buy(/月度会员/);
  await act(async () => { await vi.advanceTimersByTimeAsync(15000); });
  expect(refresh).toHaveBeenCalledTimes(3);
  expect(store.buy).toHaveBeenCalledOnce();
});
it('外部收银台处理键盘时，不关闭底层账号框，也不把焦点拉回去', () => {
  const close = vi.fn();
  render(sheet(user(), undefined, free, close));
  const pay = document.createElement('button');
  document.body.append(pay);
  try {
    pay.focus();
    expect(fireEvent.keyDown(pay, { key: 'Tab' })).toBe(true);
    fireEvent.keyDown(pay, { key: 'Escape' });
    expect(close).not.toHaveBeenCalled();
    fireEvent.keyDown(button('恢复购买'), { key: 'Escape' });
    expect(close).toHaveBeenCalledOnce();
  } finally { pay.remove(); }
});
it('会员也能核对网页和 Apple 退款入口，打开说明不会扣费或提交申请', () => {
  render(sheet(user(), undefined, member));
  fireEvent.click(screen.getByText('取消续费、退款和收据'));
  const links = [...document.querySelectorAll('.acct-help a')].map(x => x.getAttribute('href'));
  expect(links).toContain('https://wengualabs.com/terms#refund');
  expect(links).toContain('https://reportaproblem.apple.com/');
  expect(links.some(x => x?.startsWith('mailto:support@wengualabs.com?subject='))).toBe(true);
  expect(store.buy).not.toHaveBeenCalled();
  expect(store.manage).not.toHaveBeenCalled();
});
it('从订阅管理返回，已撤销的权益回到免费，未撤销的退款仍按有效期显示', async () => {
  const mock = vi.fn().mockImplementationOnce(async () => Response.json(member)).mockImplementationOnce(async () => Response.json(free));
  vi.stubGlobal('fetch', mock);
  function App() {
    const e = useEntitlement();
    return <p>{e.state}</p>;
  }
  render(<App />);
  await screen.findByText('member');
  await act(async () => { document.dispatchEvent(new Event('visibilitychange')); });
  await waitFor(() => expect(screen.getByText('free')).toBeTruthy());
  expect(localStorage.getItem('huangli.ent.last')).toBe('free');
  const now = Date.parse('2027-04-01T00:00:00Z');
  for (const revoked of [false, true]) {
    const data = { subscriber: { entitlements: { huangli_member: { product_identifier: product, expires_date: revoked ? '2027-03-30T00:00:00Z' : member.until } },
      subscriptions: { [product]: { refunded_at: '2027-03-30T00:00:00Z' } } } };
    expect((await huangliOf('test','test', async () => Response.json(data), now)).member).toBe(!revoked);
  }
});

it('查价超时可重试，上一轮迟到的报价不会覆盖新报价', async () => {
  vi.useFakeTimers();
  let release!: () => void;
  store.offers = vi.fn().mockImplementationOnce(() => new Promise(resolve => {
    release = () => resolve({ [yearly]: { price: 'US$30', trialDays: 7 } });
  })).mockResolvedValue({ [yearly]: { price: 'HK$230', trialDays: 0 } });
  render(sheet(user()));
  await act(async () => { await vi.advanceTimersByTimeAsync(12001); });
  await click('重新查价');
  await act(async () => release());
  expect(button(/年度会员/).textContent).toContain('HK$230');
  expect(button(/年度会员/).textContent).not.toContain('免费');
});

it('恢复购买长时间无回应可重试，服务器确认有效才提示成功', async () => {
  vi.useFakeTimers();
  store.restore = vi.fn().mockReturnValueOnce(new Promise(() => {})).mockResolvedValue(true);
  const refresh = vi.fn(async (): Promise<EntitlementAnswer | null> => member);
  render(sheet(user(), refresh, member));
  await click('恢复购买');
  await act(async () => { await vi.advanceTimersByTimeAsync(15001); });
  expect(screen.getByRole('alert').textContent).toContain('检查网络');
  await click('恢复购买');
  expect(document.body.textContent).toContain('已恢复，会员开通着');
  expect(screen.queryByRole('alert')).toBeNull();
});
