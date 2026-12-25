// @vitest-environment jsdom
/** 第十一轮 D-0040：「我的」页、「我们家的一年」、日历订阅参数。资料全是虚构的。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { monthRows } from '../src/domain/recap';
import { homeYear, taisuiSay, yearEnd } from '../src/services/homeYear';
import { familyAll, loadYan } from '../src/services/homePlan';
import { addFamily } from '../src/services/family';
import { addPicked } from '../src/services/picked';
import { parseRoute } from '../src/ui/App';
import { MineView } from '../src/ui/MineView';
import { feedAnswer } from '../server/ical';
import { digestOf } from '../server/digest';
import worker from '../worker/index';

const TODAY = '2026-12-22';
vi.mock('../src/domain/almanacShared', async (o) => { const m = await o<typeof import('../src/domain/almanacShared')>(); return { ...m, nowClock: () => ({ ...m.nowClock(), day: '2026-12-22' }) }; });
vi.mock('../src/services/digest', async (o) => ({ ...(await o<object>()), digest: async () => [], myDigest: async () => [] }));
vi.mock('../src/services/api', async (o) => ({ ...(await o<object>()), fetchHour: async () => '钟点挑巳时（9–11 点）' }));
beforeEach(() => { localStorage.clear(); location.hash = '#/wode'; vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ days: { '2027-02-05': { h: '9–11 点' } } })))); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const text = () => document.body.textContent!.replace(/\s/g, '');
const seed = () => {
  addFamily([{ kind: 'birth', name: '奶奶', m: 12, d: 20, from: '1950-02-06' }, { kind: 'ji', name: '爷爷', m: 12, d: 8 }]);
  addPicked('banjia', '2027-01-23');
};

describe('地址', () => {
  it('#/wode 是「我的」；早先发给家人的 #/tixing?f= 也落在这里；没带的仍是提醒页', () => {
    expect(parseRoute('#/wode').page).toBe('wode');
    expect(parseRoute('#/tixing?f=b,12,20,%E5%A5%B6%E5%A5%B6').page).toBe('wode');
    expect(parseRoute('#/tixing').page).toBe('tixing');
  });
});

describe('我们家的一年', () => {
  it('从今天到明年这个月底，按月、近的在前；生日配周末哪天过，定好的事说冲到谁', async () => {
    seed();
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '1990-05-06' }] }));
    expect(yearEnd(TODAY)).toBe('2027-12-31');
    expect(yearEnd('2027-02-10')).toBe('2028-02-29');
    vi.stubGlobal('fetch', vi.fn(async (_u: string, i: RequestInit) => { const b = JSON.parse(String(i.body)) as { d: string; n: number; items: object[] }; return new Response(JSON.stringify({ days: Array.from({ length: b.n }, (_, k) => ({ date: new Date(Date.parse(b.d) + k * 864e5).toISOString().slice(0, 10), tiers: b.items.map(() => ({ tier: '平' })) })) })); }));
    await loadYan(familyAll(TODAY, {}), TODAY); // 先看宜不宜请客（N05-2）
    const ms = homeYear(TODAY, {}, { '2027-02-05': '9–11 点' }, {});
    const rows = ms.flatMap((m) => m.rows);
    expect(rows.map((r) => r.date)).toEqual([...rows.map((r) => r.date)].sort());
    expect(rows.every((r) => r.date >= TODAY && r.date <= '2027-12-31')).toBe(true);
    const at = (d: string) => rows.filter((r) => r.date === d);
    expect(at('2027-01-27')[0]).toMatchObject({ title: '奶奶的农历生日', lunar: '腊月二十', kind: 'home' });
    expect(at('2027-01-27')[0].says.join()).toMatch(/周末提前过/);
    expect(at('2027-01-15').map((r) => r.title).sort()).toEqual(['爷爷的忌日', '腊八'].sort());
    expect(at('2027-02-05')[0]).toMatchObject({ title: '除夕', hour: '贴春联、拜祖先赶在团年饭以前就好；想挑时辰的挑 9–11 点' }); // 32h-4：和首页同一句
    expect(at('2027-01-23')[0]).toMatchObject({ title: '搬家', kind: 'pick' });
  });
  it('犯太岁分立春前后两句；没填生年的不说', () => {
    expect(taisuiSay(TODAY, {})).toEqual([]);
    // 1990 庚午：丙午年是本命年；丁未年不犯
    expect(taisuiSay(TODAY, { birth: '1990-05-06', single: true })).toEqual(['2月4日立春以前：你是本命年']);
    // 1997 丁丑：丙午年害太岁（较轻），丁未年冲太岁
    expect(taisuiSay(TODAY, { birth: '1997-05-06', single: true })).toEqual(['2月4日立春以前：你和太岁轻微不合（害）', '立春以后：你冲太岁']);
  });
});

// D-0042（L02-4、L03-5、L06-8）：原来一句、只有办成事的那个月有，改成一张卡，每个月都有
it('这个月：办了什么、哪天、顺不顺利、问过几件准了几次、解过几个梦；没办事的月份也有', () => {
  const ask = (date: string, hit?: boolean) => ({ q: '甲', date, time: '09:00', gong: '大安', hit });
  const none = { done: [], coming: [], moons: [{ name: '十五', date: '2026-12-23' }, { name: '初一', date: '2027-01-08' }], good: [], asks: [ask('2026-11-30')], dreams: [] };
  expect(monthRows(TODAY, none)).toEqual([['初一十五', '12月23日 十五、1月8日 初一']]);
  expect(monthRows(TODAY, { ...none, done: [{ name: '搬家', date: '2026-12-10', how: '顺利' }, { name: '理发', date: '2026-11-10' }], coming: [{ name: '请客', date: '2026-12-26' }, { name: '腊八', date: '2027-01-15' }], good: ['2026-12-20', '2026-12-28'], chong: { who: '你', days: ['2026-12-25'] }, asks: [ask('2026-12-01', true), ask('2026-12-02', false), ask('2026-12-03')], dreams: [{ q: '蛇', date: '2026-12-05', head: '' }] })).toEqual([
    ['办过的', '12月10日 搬家（顺利）'], ['还有这些', '12月26日 请客'], ['初一十五', '12月23日 十五、1月8日 初一'], ['吉利的日子', '12月28日'], ['冲你的', '12月25日'], ['问过的', '3 件，标过的 2 次里准了 1 次'], ['解过的梦', '1 个'],
  ]);
});

describe('「我的」页', () => {
  it('空的：说清不登录也能用，给去处，不列空栏目', () => {
    render(<MineView user={null} state="free" />);
    expect(text()).toMatch(/不登录也能用/);
    expect(text()).toMatch(/去选日子/);
    expect(text()).not.toMatch(/问过的、记下的/);
    expect(screen.getByRole('link', { name: /提醒/ }).getAttribute('href')).toBe('#/tixing');
  });
  it('免费：最近一个月全给看，后面只列名字，按钮去开通；会员展开全年、能打印', async () => {
    seed();
    const r = render(<MineView user={null} state="free" />);
    const card = screen.getByRole('heading', { name: '我们家的一年' }).closest('section')!;
    expect(within(card).getAllByRole('heading', { level: 3 }).map((h) => h.textContent!.replace(/\s/g, ''))).toEqual(['12月', '2027年1月']); // 12 月只剩冬至，连下个月一起给
    expect(card.textContent!.replace(/\s/g, '')).toMatch(/2月5日除夕、6日大年初一/);
    const opened = vi.fn();
    window.addEventListener('huangli:open-account', opened, { once: true });
    fireEvent.click(within(card).getByRole('button', { name: /看全年/ }));
    expect(opened).toHaveBeenCalled();
    r.unmount();
    render(<MineView user={null} state="member" />);
    expect(text()).toMatch(/正在取每天的好时辰/);
    fireEvent.click(screen.getByRole('button', { name: '展开全年' }));
    await waitFor(() => expect(text()).toMatch(/贴春联、拜祖先赶在团年饭以前就好；想挑时辰的挑9–11点/));
    expect(screen.getAllByRole('heading', { level: 3 }).length).toBeGreaterThan(8);
    expect(screen.getByRole('button', { name: /打印/ })).toBeTruthy();
  });
  it('问过的事、我的梦、收藏的名字各一行，带最近一条', () => {
    localStorage.setItem('huangli.asks', JSON.stringify([{ q: '能不能面上', date: '2026-12-20', time: '09:00', gong: '大安', hit: true }]));
    localStorage.setItem('huangli.dreams', JSON.stringify([{ q: '梦见鱼', date: '2026-12-19', head: '' }]));
    localStorage.setItem('huangli.qiming.fav.v1', JSON.stringify([{ name: '周小满' }]));
    render(<MineView user={null} state="free" />);
    expect(text()).toMatch(/能不能面上12月20日周日，掐到大安。你记的：准/); // D-0042 L06-8：写问的什么、掐到什么、准没准
    expect(text()).toMatch(/问过的事›1件，标过1次，准1次/);
    expect(text()).toMatch(/我的梦›1个。最近：梦见鱼/);
    expect(text()).toMatch(/周小满/);
    expect(text()).toMatch(/这个月.*问过的1件，标过的1次里准了1次解过的梦1个/);
  });
});

describe('接口', () => {
  const now = new Date(`${TODAY}T12:00:00Z`);
  it('on：一次问几天的好时辰，和每天一句同一个答案；太多、太远不答', () => {
    const r = feedAnswer('/api/almanac/digest', new URLSearchParams({ on: '2026-12-24,2027-02-05' }), now)!;
    expect(JSON.parse(r.body).hours['2026-12-24']).toBe(digestOf('2026-12-24', 1)[0].h);
    expect(feedAnswer('/api/almanac/digest', new URLSearchParams({ on: '2028-06-01' }), now)!.status).toBe(400);
    expect(feedAnswer('/api/almanac/digest', new URLSearchParams({ on: Array(17).fill('2026-12-24').join(',') }), now)!.status).toBe(400);
  });
  it('经 Worker 订阅神诞：选的神要传得到（原来只放行四个参数，勾了神的一律订不上）', async () => {
    const env = { ASSETS: { fetch: async () => new Response('{}') }, SUPABASE_URL: '', SUPABASE_ANON_KEY: '', ALLOWED_ORIGINS: '' };
    const r = await worker.fetch(new Request(`https://x.test/api/almanac/cal.ics?k=god&g=${encodeURIComponent('观音菩萨')}`), env as never);
    expect(r.status).toBe(200);
    expect(await r.text()).toMatch(/观音菩萨神诞/);
  });
});
