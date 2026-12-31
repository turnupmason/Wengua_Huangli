/** @vitest-environment jsdom
 * 盲审第六轮「收费、推算」（x39f、x40f、x10f）：付款页标题跟着来路；查不到付款不原地打转；会员重开，上回合婚的还在。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { handleAlmanacRequest } from '../server/almanac';
import type { CloudUser } from '../src/services/accounts';
import { purchaseProvider as store } from '../src/services/store';
import { openAccount } from '../src/ui/AccountFrame';
import { AccountSheet } from '../src/ui/AccountSheet';
import { MineView } from '../src/ui/MineView';
import Tools from '../src/ui/dianji/Tools';
import { cnFast } from '../src/services/jia';
import { forgetTyped } from '../src/ui/dianji/toolKit';

const original = { ...store }, free = { status: 'free', signedIn: true } as const;
const text = () => document.body.textContent!.replace(/[\s\u2060\u200b\u00a0]/g, '');
const click = (name: string | RegExp) => act(async () => { fireEvent.click(screen.getByRole('button', { name })); });
let n = 0;
const sheet = () => <AccountSheet reason="join" user={{ id: `r6f-${n++}`, email: 'jia@example.com', phone: null, name: '', avatar: null, anonymous: false, provider: 'email' } as CloudUser} entitlement={{ state: 'free', detail: free, refresh: async () => free }} onClose={() => {}} />;
beforeEach(() => {
  localStorage.clear(); forgetTyped(); history.replaceState(null, '', '/');
  Element.prototype.scrollIntoView = vi.fn();
  Object.assign(store, { available: true, isTest: false, buy: vi.fn(async () => { throw Error('offline'); }), restore: vi.fn(async () => false), manageable: vi.fn(async () => false) });
  vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
    const url = new URL(String(u), 'http://x'), m = /\/api\/knowledge\/data\?p=(.+)$/.exec(decodeURIComponent(String(u)));
    if (m) return Response.json({ path: m[1], text: readFileSync(resolve('../../docs', m[1]), 'utf8') });
    const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
    return Response.json(a.body, { status: a.status });
  }));
});
afterEach(() => { cleanup(); Object.assign(store, original); vi.unstubAllGlobals(); });

it('付款页标题：「我的」来的说我们家的一年，排第一条；看病、丧葬来的用中性的，别的事照旧说那件事', () => {
  const head = (hash: string) => { history.replaceState(null, '', hash); const v = render(sheet()); const x = [v.container.querySelector('.acct-ask'), v.container.querySelector('.acct-perks > li')].map((e) => e!.textContent!.replace(/[\s\u2060\u200b]/g, '')); v.unmount(); return x; };
  const [year, first] = head('#/wode');
  expect(year).toBe('我们家的一年，全年写全');
  expect(first).toMatch(/^哪天过/); // 标题说过的，第一条不再说（盲审七 y39m-7）
  for (const e of ['qiuyi', 'anzang', 'shoumu']) expect(head(`#/pick?e=${e}`)[0]).toBe('哪天好、几点办，一次看全');
  expect(head('#/pick?e=banjia')[0]).toContain('搬家');
  // 从当天那张卡来的，打头说那天（盲审七 y39m-4）；同一天从别处来的还说全年
  act(() => openAccount('join', true)); expect(head('#/pick?e=banjia&d=2027-01-15')[0]).toMatch(/^1月15日.*搬家.*理由和时辰逐条看$/);
  act(() => openAccount('join')); expect(head('#/pick?e=banjia&d=2027-01-15')[0]).toContain('全年的日子');
});

it('付款没回音，恢复又查不到：只说没查到，实底的是「返回套餐」，还留着「恢复购买」；没再下单', async () => {
  render(sheet()); await click('开通会员');
  expect(text()).toContain('还不知道这笔有没有付成');
  await click('恢复购买');
  expect(text()).toContain('没查到这笔付款'); expect(text()).toContain('确实扣了款的先别再付'); expect(text().indexOf('先别再付')).toBeLessThan(text().indexOf('重新选套餐')); expect(text()).not.toContain('还不知道这笔'); expect(text()).not.toContain('没有找到可恢复');
  expect([...document.querySelectorAll('.acct-primary')].map((x) => x.textContent)).toEqual(['返回套餐']);
  expect(screen.getByRole('button', { name: '恢复购买' })).toBeTruthy();
  store.restore = vi.fn(async () => { throw Error('offline'); }); await click('恢复购买');
  expect(text()).toContain('检查网络'); expect(text()).toContain('还不知道这笔有没有付成'); // 没问成的不说查不到
  store.restore = vi.fn(async () => false); await click('恢复购买'); await click('返回套餐');
  expect(screen.getByRole('button', { name: /年度会员/ })).toBeTruthy(); expect(store.buy).toHaveBeenCalledOnce();
});

it('付款页写着没满 18 岁先问大人（盲审七 y14f-5）', async () => { render(sheet()); await waitFor(() => expect(text()).toContain('没满18岁的，先问过家里大人再开通')); });

it('挑了月度，关了再开还是月度（盲审七 y46f-17）', async () => {
  const on = () => document.querySelector('.acct-plan[aria-pressed=true]')!.textContent;
  let v = render(sheet()); await waitFor(() => expect(on()).toContain('年度')); await click(/月度会员/); v.unmount();
  v = render(sheet()); await waitFor(() => expect(on()).toContain('月度')); await click(/年度会员/);
});

it('会员重开合婚：上回填的和结果还在，能清掉；「我家」后来改了生日的，照改过的', async () => {
  const last = { md: '1995-05-06', mt: '', fd: '1996-08-09', ft: '', noWengGu: false, noFumu: false, stage: '恋爱' };
  const open = () => { forgetTyped(); history.replaceState(null, '', '#/tuisuan/hehun'); return render(<Tools id="hehun" />); };
  const done = () => waitFor(() => expect(document.querySelector('.dj-ans')).toBeTruthy(), { timeout: 20000 });
  const dates = () => [...document.querySelectorAll<HTMLInputElement>('.hh-who input[type=date]')].map((x) => x.value);
  let v = open(); expect(document.querySelector('.dj-ans')).toBeNull();
  for (const [i, d] of [last.md, last.fd].entries()) fireEvent.change(document.querySelectorAll('.hh-who input[type=date]')[i], { target: { value: d } });
  await click('看结果'); await done(); v.unmount();
  v = open(); await done(); expect(dates()).toEqual([last.md, last.fd]);
  await screen.findByRole('button', { name: '清掉填的和结果' }); await click('清掉填的和结果'); expect(document.querySelector('.dj-ans')).toBeNull(); expect(dates()).toEqual(['', '']); v.unmount();
  localStorage.setItem('huangli.toolTrial.last', JSON.stringify({ hehun: last }));
  localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '1995-05-07', nvBirth: '1996-08-09' }] }));
  open(); expect(dates()).toEqual(['1995-05-07', '1996-08-09']);
}, 60000);

it('合婚、迎亲、朝向配日子：空着就点，缺的几栏一次都标红、各说一句；填了哪栏撤哪栏', async () => {
  const bad = () => [...document.querySelectorAll('.dj-field-err')].map((x) => x.textContent!.replace(/[\s\u2060\u200b]/g, ''));
  const open = (id: string) => { cleanup(); localStorage.clear(); forgetTyped(); history.replaceState(null, '', `#/tuisuan/${id}`); render(<Tools id={id} />); };
  open('hehun'); await click('看结果');
  await waitFor(() => expect(bad()).toEqual(['先填男方的出生日期。', '先填女方的出生日期。']));
  const two = document.querySelectorAll<HTMLInputElement>('.hh-who input[type=date]');
  expect([...two].map((x) => x.getAttribute('aria-invalid'))).toEqual(['true', 'true']); expect(document.activeElement).toBe(two[0]);
  act(() => { fireEvent.change(two[0], { target: { value: '1995-05-06' } }); });
  expect(bad()).toEqual(['先填女方的出生日期。']); expect([...two].map((x) => x.getAttribute('aria-invalid'))).toEqual([null, 'true']);
  open('yingqin'); await click(/^看/); await waitFor(() => expect(bad()).toEqual(['先选新娘的属相。', '先选婚期。']));
  open('zuoxiang'); await click('看结果'); await waitFor(() => expect(bad()).toEqual(['先选房子大门朝向。', '先选要办的事。']));
  act(() => { fireEvent.click(screen.getByRole('button', { name: '南' })); }); expect(bad()).toEqual(['先选要办的事。']);
}, 60000);

it('本命：标过「最正」的不再列一遍；加进日历几天写得对', async () => {
  history.replaceState(null, '', '#/tuisuan/benming'); render(<Tools id="benming" />);
  fireEvent.change(document.querySelector('input[type=date]')!, { target: { value: '2014-05-10' } });
  fireEvent.change(document.querySelector('input[maxlength="4"][value="2027"], input[maxlength="4"]')!, { target: { value: '2026' } });
  await click('看本命'); await waitFor(() => expect(document.querySelector('.dj-ans')).toBeTruthy(), { timeout: 20000 });
  const row = text().slice(text().indexOf('大事避开的日子'), text().indexOf('每12天')), days = row.match(/(?:\d{4}年)?\d+月\d+日/g)!;
  expect(new Set(days).size).toBe(days.length);
  expect(text()).toContain(`放进日历的是上面这${days.length}天`);
}, 60000);

it('神诞「农历月」：直接选哪一年、几月，有闰月的也选得到；不用先换成公历', async () => {
  history.replaceState(null, '', '#/tuisuan/shendan'); render(<Tools id="shendan" />);
  await click('农历月'); expect(document.querySelector('form input[type=date]')).toBeNull();
  const box = (n: RegExp) => screen.getByLabelText(n) as HTMLSelectElement;
  fireEvent.change(box(/哪一年/), { target: { value: '2028' } }); // 2028 年闰五月
  expect([...box(/几月/).options].map((o) => o.textContent)).toContain('闰五月');
  fireEvent.change(box(/几月/), { target: { value: '-5' } }); fireEvent.change(box(/哪一年/), { target: { value: '2027' } });
  expect(box(/几月/).value).toBe('5'); fireEvent.change(box(/几月/), { target: { value: '4' } });
  await click('查一查'); await waitFor(() => expect(text()).toContain('农历2027年四月'), { timeout: 20000 });
}, 60000);

it('起名选了龙凤胎的，带孩子生日不改成一个孩子；没选的照旧带上性别', async () => {
  localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '1995-05-07', kids: [{ name: '大宝', birth: '2026-12-02', sex: '男', time: '10:50' }, { name: '小宝', birth: '2026-12-02', sex: '女', time: '10:58' }] }] }));
  history.replaceState(null, '', '#/tuisuan/qiming'); render(<Tools id="qiming" />);
  const sex = await screen.findByLabelText(/男孩还是女孩/) as HTMLSelectElement;
  fireEvent.change(sex, { target: { value: '龙凤' } }); await click(/^用小宝的生日（含时刻）$/);
  expect(sex.value).toBe('龙凤'); expect((document.querySelector('input[type=date]') as HTMLInputElement).value).toBe('2026-12-02');
  fireEvent.change(sex, { target: { value: '都' } }); await click(/^用小宝的生日（含性别、时刻）$/); expect(sex.value).toBe('女');
}, 60000);

it('神诞：查「九皇爷」给农历九月初九和公历哪天，同选日子里搜的', async () => {
  history.replaceState(null, '', '#/tuisuan/shendan'); render(<Tools id="shendan" />);
  await click('找神佛'); fireEvent.change(document.querySelector('form input:not([type=date])')!, { target: { value: '九皇爷' } });
  await click(/^(查一查|找一找)$/); await waitFor(() => expect(text()).toMatch(/九皇爷诞是农历九月初九，20\d\d年\d+月\d+日/), { timeout: 20000 });
}, 60000);

it('付款没回音就关掉：「我的」那张卡说有一笔还没确认；查过没有、已经是会员的不说', async () => {
  const user = { id: 'r6f-wait', email: 'jia@example.com', phone: null, name: '', avatar: null, anonymous: false, provider: 'email' } as CloudUser;
  const mine = (state: 'free' | 'member') => { const v = render(<MineView user={user} state={state} />); const t = v.container.querySelector('.mine-acct')!.textContent!; v.unmount(); return t; };
  expect(mine('free')).not.toContain('还没确认');
  const v = render(<AccountSheet reason="join" user={user} entitlement={{ state: 'free', detail: free, refresh: async () => free }} onClose={vi.fn()} />); await click('开通会员'); v.unmount();
  expect(mine('free')).toContain('有一笔付款还没确认'); expect(mine('member')).not.toContain('还没确认');
  render(<AccountSheet reason="join" user={user} entitlement={{ state: 'free', detail: free, refresh: async () => free }} onClose={vi.fn()} />); await click('恢复购买');
  expect(mine('free')).not.toContain('还没确认');
}, 60000);

it('生辰的几句提醒：八十年代夏天的钟、立春当天的关煞、正月前后的属相', async () => {
  expect(['1986-05-03', '1986-05-05', '1990-05-16', '1990-01-10', '1991-09-14', '1991-09-16', '1992-06-01', ''].map((d) => cnFast(d))).toEqual([false, true, true, false, true, false, false, false]);
  history.replaceState(null, '', '#/tuisuan/qiming'); let v = render(<Tools id="qiming" />);
  await screen.findByLabelText(/男孩还是女孩/); const box = () => [...document.querySelectorAll<HTMLInputElement>('form input[type=date], form input[type=time]')];
  fireEvent.change(box()[0], { target: { value: '2026-02-10' } }); await waitFor(() => expect(text()).toContain('属马（立春后出生，老黄历按立春换年，算新的一年；平常按正月初一算是属蛇）'), { timeout: 20000 });
  fireEvent.change(box()[0], { target: { value: '1990-05-16' } }); expect(text()).not.toContain('拨快了一小时');
  fireEvent.change(box()[1], { target: { value: '00:30' } }); expect(text()).toContain('要减一小时，就是前一天，5月15日23:30'); v.unmount();
  history.replaceState(null, '', '#/tuisuan/guansha'); v = render(<Tools id="guansha" />); await screen.findByText(/出生时刻/);
  fireEvent.change(box()[0], { target: { value: '2026-02-04' } }); expect(text()).toContain('几点出生会影响属相');
  await click(/^(查关煞|看关煞|查一查)$/); await waitFor(() => expect(text()).toContain('这天正好立春，没填时刻'), { timeout: 20000 });
}, 60000);

it('神诞「灶君」：不截断原话，说哪天晚上送；家里选过廿三、廿四的只说那天', async () => {
  const look = async () => { const v = render(<Tools id="shendan" />); await click('灶君'); await waitFor(() => expect(text()).toContain('灶君上天，报一家的好坏'), { timeout: 20000 }); const t = text(); v.unmount(); return t; };
  history.replaceState(null, '', '#/tuisuan/shendan'); let t = await look();
  expect(t).not.toContain('天下人；'); expect(t).toMatch(/北方多在腊月廿三，\d+月\d+日（周.）晚上；南方多在廿四晚上/);
  localStorage.setItem('huangli.remind.v1', JSON.stringify({ zao: '23' })); forgetTyped(); t = await look();
  expect(t).toMatch(/你家选的是腊月廿三送灶，就是\d+月\d+日（周.）晚上/); expect(t).not.toContain('南方多在');
}, 60000);

it('迎亲方位：婚期冲新娘的，结果上头说一声，带去选日子（x29m-2）；不冲的不提', async () => {
  history.replaceState(null, '', '#/tuisuan/yingqin'); render(<Tools id="yingqin" />);
  const go = async (date: string) => { fireEvent.change(document.querySelector('.dj-tool form select')!, { target: { value: '寅' } }); fireEvent.change(document.querySelector('.dj-tool form input[type=date]')!, { target: { value: date } }); await click(/^看/); await waitFor(() => expect(text()).toContain('新娘上下车面朝'), { timeout: 20000 }); };
  await go('2028-07-22'); await waitFor(() => expect(text()).toContain('这天冲新娘（属虎）'));
  expect(document.querySelector('.dj-ans')!.className).not.toContain('is-ji'); expect(document.querySelector('a[href="#/pick?e=jiaqu&m=2028-07&d=2028-07-22"]')).toBeTruthy();
  cleanup(); forgetTyped(); localStorage.clear(); render(<Tools id="yingqin" />);
  await go('2028-07-23'); expect(text()).not.toContain('这天冲新娘');
}, 60000);

it('水星值年：「不宜渡河」接在「女人不利」后头，男的不列，女的照列（x59m-6）', async () => {
  const { lifeOf, STARS } = await import('../src/domain/benming');
  expect(Object.fromEntries(lifeOf('水星', '男'))).not.toHaveProperty('出门'); expect(STARS.水星.say).not.toContain('过河');
  expect(Object.fromEntries(lifeOf('水星', '女')).出门).toBe('老书说别过河涉水'); expect(STARS.水星.nv).toContain('过河');
});

it('起名：姓填长了只说一句（x29m-6）', async () => {
  history.replaceState(null, '', '#/tuisuan/qiming'); render(<Tools id="qiming" />);
  fireEvent.change(document.querySelector('.dj-tool form input')!, { target: { value: '张王李赵钱孙周吴' } }); await click(/^看结果|^配|^看/);
  await waitFor(() => expect(text()).toContain('姓请填一个或两个汉字')); expect(text()).not.toContain('最多 6 个字');
}, 60000);

it('「我家」没选自己是哪一方：流年不替人勾男女，合婚点一下两个人各填一边（x60f-4）', async () => {
  localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '1992-04-08', nvBirth: '1990-09-12', yet: true }] }));
  history.replaceState(null, '', '#/tuisuan/benming'); render(<Tools id="benming" />);
  expect(screen.getByRole('button', { name: '男' }).getAttribute('aria-pressed')).toBe('false'); expect(screen.getByRole('button', { name: '女' }).getAttribute('aria-pressed')).toBe('false');
  cleanup(); history.replaceState(null, '', '#/tuisuan/hehun'); render(<Tools id="hehun" />);
  const dates = () => [...document.querySelectorAll<HTMLInputElement>('.dj-tool form input[type=date]')].slice(0, 2).map((x) => x.value);
  expect(dates()).toEqual(['', '']); await click('女方'); expect(dates()).toEqual(['1990-09-12', '1992-04-08']);
  await click('男方'); expect(dates()).toEqual(['1992-04-08', '1990-09-12']);
}, 60000);

it('流年：身体那句写明是老书说的、没有医学依据（x60f-3）；看好几年后的，日子从那年列起（x60f-8）', async () => {
  history.replaceState(null, '', '#/tuisuan/benming?y=2034'); render(<Tools id="benming" />);
  fireEvent.change(document.querySelector('.dj-tool form input[type=date]')!, { target: { value: '1990-06-15' } }); await click('男'); await click(/看本命/);
  await waitFor(() => expect(text()).toContain('这一年头三天'), { timeout: 20000 });
  expect(text()).toContain('老书说这一年'); expect(text()).not.toMatch(/202[67]年1[012]?月\d+日/);
  const { carefulDays } = await import('../src/ui/dianji/tools/BenmingTool'), { benming } = await import('../src/domain/benming');
  const r = benming('庚午', 2034, 1990); expect(carefulDays('庚午', r, '2026-12-30').near.every((d) => d >= r.from)).toBe(true);
  const { LIFE } = await import('../src/domain/benming'); expect(LIFE.土星[0].身体).toBeTruthy();
}, 60000);
