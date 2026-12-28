// @vitest-environment jsdom
/** r12 第三回走查（r12k）留下的：两个人来回传的单子，谁勾的、哪天勾的不写反。资料全是虚构的。 */
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { handleAlmanacRequest } from '../server/almanac';
import { keepSent, tickHash } from '../src/domain/tickLink';
import { prepOf, stagesOf } from '../src/domain/nextThing';
import { fixDay, moreBack, rawOff } from '../src/services/homeLine';
import { FromCal, PrepList, SentTicks, takeSent } from '../src/ui/NextThing';
import { TodayView } from '../src/ui/TodayView';
import { tidyUser } from '../src/ui/tidy';

const D = '2027-05-15', KEY = 'huangli.prep.v1';
const flat = (s: string | null | undefined) => (s ?? '').replace(/[\u2060\u200b\u00a0\s]/g, '');
const all = stagesOf(prepOf('婚礼', 'jiaqu')!).flatMap(([, xs]) => xs), [JIU, HUN, KE] = all;
const HE = { 'huangli.jia.v2': JSON.stringify({ cur: 0, sets: [{ engaged: true, self: '男', birth: '1995-06-18', nvBirth: '1997-11-02' }] }) };
const SHE = { 'huangli.jia.v2': JSON.stringify({ cur: 0, sets: [{ engaged: true, self: '女', birth: '1995-06-18', nvBirth: '1997-11-02' }] }) };
const EMPTY = {};
let words = '';
const btn = (re: RegExp) => [...document.querySelectorAll('button')].find((b) => re.test(flat(b.textContent)));
const row = (t: string) => flat([...document.querySelectorAll('.next-prep label')].find((l) => flat(l.textContent).startsWith(flat(t)))?.querySelector('small')?.textContent);
/** 换一台手机（或被清掉以后）：存着什么、哪天、点开的是哪条链接。 */
function open(store: Record<string, string>, day: string, hash?: string) {
  cleanup(); localStorage.clear(); for (const [k, v] of Object.entries(store)) localStorage.setItem(k, v);
  vi.setSystemTime(new Date(`${day}T12:00`)); if (hash) keepSent(hash); else keepSent('#/pick?e=x&d=x&tk=0');
  render(<PrepList name="婚礼" event="jiaqu" date={D} today={day} />);
}
const tick = (t: string) => fireEvent.click([...document.querySelectorAll('.next-prep label')].find((l) => flat(l.textContent).startsWith(flat(t)))!.querySelector('input')!);
/** 点「发给 TA」，回发出去的那条链接。 */
async function send(): Promise<string> {
  words = ''; fireEvent.click(btn(/发给TA/)!); await vi.waitFor(() => expect(words).toContain('/s/jiaqu/'));
  return `#/pick?e=jiaqu&d=${D}&${words.split('#').pop()!.trim()}`;
}
const saved = () => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)!]));

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); localStorage.clear(); Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t: string) => { words = t; } } }); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

it('来回传三轮、清掉再点回：谁勾的、哪天勾的一直对（r12k-1、r12k-2、r12k-3）', async () => {
  // 一：新娘先勾婚庆，发给他
  open(SHE, '2026-12-28'); tick(HUN); expect(row(HUN)).toBe('你12月28日勾的');
  const a = await send(), her = saved(); expect(words).toContain('我勾好了 1 样：婚庆');
  // 他点开，合上，再勾酒店，发回去
  open(HE, '2026-12-29', a);
  expect(flat(document.body.textContent)).toContain('新娘勾好了1样：婚庆'); expect(btn(/发给TA/)).toBeUndefined(); expect(flat(document.body.textContent)).not.toContain('最急的是');
  fireEvent.click(btn(/我这边也勾上/)!); expect(row(HUN)).toBe('新娘12月28日勾的');
  vi.setSystemTime(new Date('2027-01-05T12:00')); const his0 = saved(); open(his0, '2027-01-05'); tick(JIU);
  const b = await send(); expect(row(JIU)).toBe('你1月5日勾的');
  expect(words).toMatch(/勾好了 2 样。\n我：酒店或场地先订下来。\n新娘：婚庆[^\n]*。\n还差 14 样/); expect(words).not.toMatch(/我勾好了/);
  // 二：她那边还在，点开合上，又勾名单，发回去
  open(her, '2027-01-05', b); fireEvent.click(btn(/我这边也勾上/)!);
  expect([row(JIU), row(HUN)]).toEqual(['新郎1月5日勾的', '你12月28日勾的']);
  tick(KE); const c = await send();
  // 三：他被清掉了，点她那条：认不出自己是哪位，写新郎、新娘
  open(EMPTY, '2027-01-12', c); fireEvent.click(btn(/我这边也勾上/)!);
  expect([row(JIU), row(HUN), row(KE)]).toEqual(['新郎1月5日勾的', '新娘12月28日勾的', '新娘1月5日勾的']);
  // 又勾一样，这时才问是哪一位；答了，自己的都写「你」，发出去也对
  expect(btn(/我是新郎/)).toBeUndefined(); tick(all[3]); expect(row(all[3])).toBe('你1月12日勾的');
  fireEvent.click(btn(/我是新郎/)!); expect(btn(/我是新郎/)).toBeUndefined(); expect([row(JIU), row(all[3]), row(HUN)]).toEqual(['你1月5日勾的', '你1月12日勾的', '新娘12月28日勾的']);
  const d = await send();
  // 她也被清掉，点他这条，也点得回自己早先发的那条
  open(EMPTY, '2027-01-13', d); fireEvent.click(btn(/我这边也勾上/)!); expect([row(JIU), row(HUN), row(all[3])]).toEqual(['新郎1月5日勾的', '新娘12月28日勾的', '新郎1月12日勾的']);
  open(EMPTY, '2027-01-13', c); fireEvent.click(btn(/我这边也勾上/)!); expect(row(JIU)).toBe('新郎1月5日勾的');
  // 链接里没有生日，存着的也不写「对方」
  expect(d).not.toMatch(/1995|1997/); expect(localStorage.getItem(KEY)).not.toMatch(/对方|我/);
});

it('早先发的链接、早先存的「对方」照旧能开，不写是谁勾的', () => {
  open(HE, '2027-01-12', `#/pick?e=jiaqu&m=2027-05&d=${D}&fx=1&tk=${tickHash('jiaqu', D, [JIU]).split('tk=')[1]}`);
  expect(flat(document.body.textContent)).toContain('发来的单子上，勾好了1样：酒店'); fireEvent.click(btn(/我这边也勾上/)!); expect(row(JIU)).toBe('');
  open({ ...HE, [KEY]: JSON.stringify({ [`婚礼|${D}`]: [`${JIU}\t2027-01-05`, `${HUN}\t对方`, KE] }) }, '2027-01-12');
  expect([row(JIU), row(HUN), row(KE)]).toEqual(['你1月5日勾的', '', '']); expect(document.querySelectorAll('input:checked')).toHaveLength(3);
});

it('还没定的先看发来的，也说得出是谁勾的；带坏的 tw 不出错', () => {
  vi.setSystemTime(new Date('2027-01-12T12:00'));
  keepSent(tickHash('jiaqu', D, [JIU, HUN], (t) => (t === JIU ? '男2027-01-05' : '女2026-12-28')));
  expect(flat(render(<SentTicks name="婚礼" event="jiaqu" date={D} />).container.textContent)).toMatch(/^发来的单子上，勾好了2样。新郎：酒店或场地先订下来。新娘：婚庆/);
  keepSent(`${tickHash('jiaqu', D, [JIU])}&tw=zz9999.<b>`); cleanup();
  expect(flat(render(<SentTicks name="婚礼" event="jiaqu" date={D} />).container.textContent)).toMatch(/^发来的单子上，勾好了1样/);
});

it('从手机日历点回来、勾过的不在这里：不说还差几样；定回来还是这句，合上单子就好（r12k-4）', () => {
  vi.setSystemTime(new Date('2027-01-12T12:00')); keepSent('#/pick?e=x&d=x&tk=0');
  const c = render(<FromCal c={{ d: D } as never} told={null} name="婚礼" event="jiaqu" date={D} today="2027-01-12" born={() => {}} fix={() => { fixDay('jiaqu', D, '婚礼'); }} />).container;
  expect(flat(c.textContent)).toContain('勾过的不在这里，点开聊天里最近那条单子就回来。'); expect(flat(c.textContent)).not.toMatch(/还差|最急/);
  fireEvent.click(btn(/再定一次/)!); cleanup();
  render(<PrepList name="婚礼" event="jiaqu" date={D} today="2027-01-12" />);
  expect(flat(document.body.textContent)).not.toMatch(/还差|最急/); expect(btn(/发给TA/)).toBeUndefined(); cleanup();
  keepSent(tickHash('jiaqu', D, [JIU], () => '男2027-01-05')); render(<PrepList name="婚礼" event="jiaqu" date={D} today="2027-01-12" />);
  expect(btn(/我这边也勾上/)).toBeUndefined(); /* 这边一样都没有，直接合上（r12l-4） */ expect(flat(document.body.textContent)).toMatch(/TA点开就合到一起：勾好1样，还差\d+样，最急的是婚庆/);
});

it('说过「没勾过」的，再定一次也不再问', () => {
  vi.setSystemTime(new Date('2027-01-12T12:00')); keepSent('#/pick?e=x&d=x&tk=0');
  render(<FromCal c={{ d: D } as never} told={null} name="婚礼" event="jiaqu" date={D} today="2027-01-12" born={() => {}} fix={() => { fixDay('jiaqu', D, '婚礼'); }} />);
  fireEvent.click(btn(/没勾过/)!); fireEvent.click(btn(/再定一次/)!); cleanup();
  render(<PrepList name="婚礼" event="jiaqu" date={D} today="2027-01-12" />); expect(flat(document.body.textContent)).toMatch(/还差16样/);
});

it('「女 1997年11月2日」「合适」「过年安排」「还差 16 样」不拆成两行（r12k-P1）', () => {
  const nw = (s: string) => [...render(<p>{tidyUser(s)}</p>).container.querySelectorAll('.alm-nw')].map((x) => flat(x.textContent)).join('|');
  expect(nw('男 1995年6月18日，女 1997年11月2日，准备结婚')).toMatch(/男1995年6月18日.*女1997年11月2日/);
  expect(nw('2月17日订婚，办完再回：2月20日（周六）合适，2月21日（周日）也走得；有票的照常回。')).toContain('合适');
  expect(nw('今晚跟家里说一声。整张单子在过年安排里。')).toContain('过年安排');
  expect(nw('两个人一起勾，TA 点开就合到一起：勾好 1 样，还差 15 样，最急的是婚庆先约好。')).toMatch(/还差15样.*最急的是/);
});

it('首页「填生日」底下一行小字指去拿回来：什么都没存的才有，点「收起这句」、记过东西就没有（r12c-2）', async () => {
  vi.setSystemTime(new Date('2027-01-12T10:00'));
  vi.stubGlobal('fetch', async (u: string) => { const url = new URL(u, 'http://x'), a = await handleAlmanacRequest({ method: 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => null }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => false }); return new Response(JSON.stringify(a.body), { status: a.status }); });
  const home = async () => { cleanup(); const c = render(<TodayView date="2027-01-12" onDate={() => {}} onPick={() => {}} free />).container; await waitFor(() => expect(flat(c.textContent)).toMatch(/填生日，看今天对你怎样/), { timeout: 15000 }); return flat(c.textContent); };
  expect(await home()).toMatch(/填生日，看今天对你怎样›办事挑日子，八部古书合着看以前定过的›收起这句/); expect(document.querySelector('.leaf-back a')!.getAttribute('href')).toBe('#/cunfen');
  fireEvent.click(btn(/^收起这句$/)!); expect(document.querySelector('.leaf-back')).toBeNull(); expect(await home()).not.toContain('以前定过的');
  localStorage.clear(); fixDay('titou', '2027-01-20', '理发'); expect(await home()).not.toContain('以前定过的');
  cleanup(); await new Promise((r) => setTimeout(r, 300)); vi.unstubAllGlobals();
}, 60_000);

const text = () => flat(document.body.textContent);
it('一方取消某样再发：另一方点开说得出来，点一下两边对得上（r12l-1）', async () => {
  open(SHE, '2027-01-06'); tick(JIU); tick(KE); const a = await send(), her = saved(); expect(a).not.toContain('tx=');
  open(HE, '2027-01-07', a); fireEvent.click(btn(/我这边也勾上/)!); const his = saved();
  open(her, '2027-01-15'); tick(KE); const b = await send(); expect(b).toMatch(/&tx=\w+&ty=b/); expect(words).toMatch(/还差 15 样，最急的是婚庆/); const her2 = saved();
  // 他点开：先说取消了哪样，还差几样等答了再说；没勾过的不算取消
  open(his, '2027-01-16', b);
  expect(text()).toContain('新娘把「客人名单两家先写一份」的勾取消了。'); expect(text()).not.toMatch(/还差|最急/); expect(btn(/发给TA/)).toBeUndefined();
  fireEvent.click(btn(/我这边也取消/)!); expect(text()).toMatch(/还差15样，最急的是婚庆/); expect(row(KE)).toBe(''); expect(btn(/我这边也取消/)).toBeUndefined();
  // 发回去也带着；她那边没有要问的
  const c = await send(); expect(c).toContain('&tx='); open(her2, '2027-01-16', c); expect(text()).toMatch(/还差15样/); expect(btn(/我这边也/)).toBeUndefined();
  // 他没理、又把旧勾发回来：她早取消了，不当新勾的
  open(her2, '2027-01-16', a); expect(btn(/我这边也勾上/)).toBeUndefined();
  // 还留着：记成他今天勾的，发过去她那边看得到是新勾的
  open(his, '2027-01-16', b); fireEvent.click(btn(/还留着/)!); expect(row(KE)).toBe('你1月16日勾的'); expect(text()).toMatch(/还差14样/); const d = await send(); expect(d).not.toContain('tx=');
  open(saved(), '2027-01-17', b); expect(btn(/我这边也取消/)).toBeUndefined();
  open(her2, '2027-01-17', d); expect(text()).toContain('新郎勾好了1样：客人名单'); fireEvent.click(btn(/我这边也勾上/)!); expect(rawOff({ name: '婚礼', date: D })).toEqual([]);
});

it('全取消光了也带得过去；取消以后又勾上就不算取消；旧链接里没有「取消」的不问', async () => {
  open(SHE, '2027-01-06'); tick(KE); const old = await send(); tick(KE); const a = await send(); expect(a).toMatch(/tk=0&tx=/);
  open({ ...HE, [KEY]: JSON.stringify({ [`婚礼|${D}`]: [`${KE}\t女2027-01-06`, `${JIU}\t男2027-01-05`] }) }, '2027-01-07', a); expect(text()).toContain('的勾取消了'); const his = saved();
  open(his, '2027-01-07', `#/pick?e=jiaqu&d=${D}&fx=1&tk=${old.split('tk=')[1].split('&')[0]}`); expect(text()).not.toContain('取消');
  open(SHE, '2027-01-06'); tick(KE); tick(KE); tick(KE); expect(await send()).not.toContain('tx=');
});

it('先问是哪一位，再给发送钮（r12l-2）', () => {
  open(EMPTY, '2027-01-06'); tick(JIU);
  expect(btn(/我是新娘/)!.compareDocumentPosition(btn(/发给TA/)!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

it('头一回点开：先说单子有几样；就定的时候一起勾上（r12l-4）', () => {
  vi.setSystemTime(new Date('2027-01-07T12:00')); const top = () => { cleanup(); return flat(render(<SentTicks top name="婚礼" event="jiaqu" date={D} />).container.textContent); };
  keepSent(tickHash('jiaqu', D, [])); expect(top()).toBe('要准备的单子有16样，还没勾。'); expect(takeSent('婚礼', 'jiaqu', D)).toBe(0);
  keepSent(tickHash('jiaqu', D, [JIU, KE], (t) => (t === JIU ? '男2027-01-05' : '女2027-01-06'))); expect(top()).toBe('要准备的单子勾好2样，还差14样。');
  expect(takeSent('婚礼', 'jiaqu', D)).toBe(2); cleanup(); render(<PrepList name="婚礼" event="jiaqu" date={D} today="2027-01-07" />);
  expect(btn(/我这边也勾上/)).toBeUndefined(); expect([row(JIU), row(KE)]).toEqual(['新郎1月5日勾的', '新娘1月6日勾的']);
});

it('首页展开的：这一段都勾完，接着给下一段；勾过的写谁勾的（r12l-6）', () => {
  const heads = () => [...document.querySelectorAll('.next-prep h3')].map((h) => flat(h.textContent)), brief = () => { cleanup(); render(<PrepList brief name="婚礼" event="jiaqu" date={D} today="2027-01-12" />); };
  vi.setSystemTime(new Date('2027-01-12T12:00')); keepSent('#/pick?e=x&d=x&tk=0'); brief(); expect(heads()).toEqual(['现在就能办的']);
  tick(JIU); tick(HUN); expect(heads()).toHaveLength(1); tick(KE); expect(heads()).toEqual(['现在就能办的', '提前三个月']); expect(row(KE)).toBe('你1月12日勾的');
  brief(); expect(heads()).toEqual(['提前三个月']);
});

it('拿回一件以后，首页留一句「还有别的定过的」，七天或点「收起这句」就收（r12l-3）', async () => {
  vi.stubGlobal('fetch', async (u: string) => { const url = new URL(u, 'http://x'), a = await handleAlmanacRequest({ method: 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => null }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => false }); return new Response(JSON.stringify(a.body), { status: a.status }); });
  const home = async (d: string) => { cleanup(); vi.setSystemTime(new Date(`${d}T10:00`)); const c = render(<TodayView date={d} onDate={() => {}} onPick={() => {}} free />).container; await waitFor(() => expect(flat(c.textContent)).toMatch(/填生日，看今天对你怎样/), { timeout: 15000 }); return flat(c.textContent); };
  vi.setSystemTime(new Date('2027-01-21T10:00')); moreBack(); fixDay('jiaqu', D, '婚礼');
  expect(await home('2027-01-21')).toContain('还有别的定过的，点日历里那条就回来收起这句'); expect(await home('2027-01-28')).not.toContain('还有别的定过的'); await home('2027-01-22');
  fireEvent.click(btn(/^收起这句$/)!); expect(await home('2027-01-22')).not.toContain('还有别的定过的');
  // 本来就有东西的，不写
  localStorage.clear(); fixDay('titou', '2027-02-20', '理发'); moreBack(); fixDay('jiaqu', D, '婚礼'); expect(await home('2027-01-22')).not.toContain('还有别的定过的');
  cleanup(); await new Promise((r) => setTimeout(r, 300)); vi.unstubAllGlobals();
}, 60_000);

it('「（跟新人不算最合）」不拆成两行（r12l-P3）', () => {
  expect([...render(<p>{tidyUser('2月最好的一天，钟点挑 11–13 点（跟新人不算最合），还有 50 天')}</p>).container.querySelectorAll('.alm-nw')].some((x) => flat(x.textContent).includes('（跟新人不算最合）'))).toBe(true);
});
