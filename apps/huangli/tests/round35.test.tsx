/** 2026-12-24：页面边取边画时不跳（合并后再改.md F）。占位和到了以后一样高，会员核对时照会员的排，算过的先用。 */
process.env.TZ = 'Asia/Shanghai';
import { render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { eventMonth } from '../server/almanac';
import { EVENT_LIST } from '../src/domain/almanacShared';
import { fetchLeafZhu, fetchOften, forgetMemberAlmanac, peekKeptOften, peekLeafZhu } from '../src/services/api';
import { looksMember } from '../src/services/entitlement';
import DianjiView from '../src/ui/dianji/DianjiView';
import { BOOK_SAID, monthSaid } from '../src/ui/PickView';
import { see, setup, tick } from './one-voice/kit';

beforeAll(setup);
beforeEach(() => { localStorage.clear(); vi.setSystemTime(new Date('2026-12-24T10:05:00+08:00')); });
const JIA = { 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth: '1996-06-15', single: true }] } };
const ME = { gz: '丙子', one: '1' as const };

it('书上每个月都先说几句的那些事，和占位的名单一致', async () => {
  const months = Array.from({ length: 12 }, (_, k) => `2027-${String(k + 1).padStart(2, '0')}`);
  const n = new Map<string, number>();
  for (const e of EVENT_LIST.filter((e) => e.id !== 'jiaqu')) { n.set(e.id, months.filter((m) => monthSaid(eventMonth(m, e.id).days).length).length); await new Promise((r) => setTimeout(r)); } // 松一下手：几十秒不让出来，机器忙时 vitest 报「Timeout calling "onTaskUpdate"」
  expect([...BOOK_SAID].filter((e) => (n.get(e) ?? 0) < 10), '名单里有、其实多半不说的：白占一行').toEqual([]);
  expect([...n].filter(([e, c]) => c === 12 && !BOOK_SAID.has(e)).map(([e]) => e), '每个月都说、名单里没有的：说明一到就把月历顶下去').toEqual([]);
}, 240_000);

it('版面照会员的排：确认了的，或正在核对、上次是会员的；别的都不是', () => {
  expect(looksMember('checking')).toBe(false);
  localStorage.setItem('huangli.ent.last', 'member');
  expect([looksMember('member'), looksMember('checking'), looksMember('free'), looksMember('error')]).toEqual([true, true, false, false]);
});

it('上次是会员的，核对时推算首页不先写「免费几次」', () => {
  const home = () => { const x = render(<DianjiView hash="#/tuisuan" entitlement="checking" onRetryEntitlement={() => {}} />), t = x.container.textContent!; x.unmount(); return t; };
  expect(home()).toMatch(/八字合婚看两人合不合得来免费 1 次/);
  localStorage.setItem('huangli.ent.last', 'member');
  expect(home()).toMatch(/八字合婚看两人/);
  expect(home()).not.toMatch(/免费/);
});

it('定好的那天不用等服务器就摆出来', async () => {
  const real = globalThis.fetch;
  vi.stubGlobal('fetch', (u: string, init?: RequestInit) => (/\/api\/almanac(\?|$)|teaser/.test(String(u)) ? new Promise(() => {}) : real(u, init)));
  try {
    const x = await see('#/pick?e=banjia', { member: true, ls: { ...JIA, 'huangli.ent.last': 'member', 'huangli.picked.v1': { banjia: ['2027-03-06'] } }, tag: '定好先摆', act: async (c) => { for (let i = 0; i < 2000 && !/3月6日/.test(c.textContent ?? ''); i++) await tick(10); } /* 页面分块取，机器忙时等它装好 */ });
    expect(x.txt).toMatch(/3月6日/);
    expect(x.txt).toMatch(/2027年3月/);
  } finally { vi.stubGlobal('fetch', real); }
}, 60_000);

describe('算过的先用', () => {
  const items = [{ e: 'titou' as const, zhu: ME }, { e: 'chuxing' as const, zhu: ME }];
  it('存齐了的当场给，这次没问过的后台再核一遍，问过的不再问', async () => {
    let n = 0;
    const real = globalThis.fetch;
    vi.stubGlobal('fetch', (u: string, init?: RequestInit) => { if (String(u).includes('/often')) n++; return real(u, init); });
    try {
      const a = await fetchOften('2027-04-01', 8, items);
      expect(n).toBe(1);
      expect(peekKeptOften('2027-04-01', 8, items)).toEqual(a);
      expect(peekKeptOften('2027-04-02', 8, items)).toBeNull(); // 第 8 天还没有
      expect((await fetchOften('2027-04-03', 5, items)).days).toEqual(a.days.slice(2, 7)); // 起点不同，照样认得
      expect(n).toBe(1);
      // 昨天存下的（这次打开没问过）：先给存的，后台照旧核一遍
      const k = 'huangli.often.v1', all = JSON.parse(localStorage.getItem(k)!) as Record<string, unknown>;
      localStorage.setItem(k, JSON.stringify(Object.fromEntries(Object.entries(all).map(([key, v]) => [key.replace('2027-04-0', '2027-05-0'), v]))));
      expect((await fetchOften('2027-05-01', 8, items)).days.map((d) => d.tiers)).toEqual(a.days.map((d) => d.tiers));
      await tick(50);
      expect(n).toBe(2);
    } finally { vi.stubGlobal('fetch', real); }
  }, 60_000);
  it('会员按我家算的那份存在手机上；登出、不是会员了就清掉', async () => {
    const leaf = { date: '2027-04-01', yi: [], ji: [] };
    const real = globalThis.fetch;
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify(leaf), { status: 200 }));
    try {
      expect(peekLeafZhu('2027-04-01', ME)).toBeNull();
      await fetchLeafZhu('2027-04-01', ME);
      expect(peekLeafZhu('2027-04-01', ME)).toEqual(leaf);
      expect(peekLeafZhu('2027-04-01', { gz: '己卯' })).toBeNull();
      forgetMemberAlmanac();
      expect(peekLeafZhu('2027-04-01', ME)).toBeNull();
    } finally { vi.stubGlobal('fetch', real); }
  });
});

it('翻一天头一下马上取，连着点才等', () => {
  const s = readFileSync('src/ui/shell.tsx', 'utf8');
  expect(s).toMatch(/quick = switched && Date\.now\(\) - switchedAt\.current < 600/);
});

it('头一次看一天，按他算的还没到，下面几栏先收着，不先列通用的宜忌再换；到了就摆出来', async () => {
  const real = globalThis.fetch, was = new Set<string>(), first = (el: ParentNode) => ['.leaf-yiji', '.fm-four'].filter((c) => el.querySelector(`${c}.is-first`));
  vi.stubGlobal('fetch', async (u: string, init?: RequestInit) => { if (init?.method === 'POST' /* 带生辰的都是 POST */) await tick(200); return real(u, init); });
  const t = setInterval(() => first(document).forEach((c) => was.add(c)), 5);
  try {
    const x = await see('#/today', { member: true, ls: { ...JIA, 'huangli.ent.last': 'member' }, tag: '按他算的慢一点' });
    expect([...was].sort()).toEqual(['.fm-four', '.leaf-yiji']);
    expect(x.el.querySelector('.leaf-yiji')).toBeTruthy();
    expect(first(x.el)).toEqual([]);
  } finally { clearInterval(t); vi.stubGlobal('fetch', real); }
}, 60_000);

it('首页第一句不等半年以后的生日', async () => {
  const { soonDays } = await import('../src/services/homePlan');
  const real = globalThis.fetch, asked: string[] = [];
  vi.stubGlobal('fetch', (u: string, init?: RequestInit) => { if (/\/often/.test(String(u))) asked.push(String(u)); return real(u, init); });
  const born = (m: number, d: number) => localStorage.setItem('huangli.family.v1', JSON.stringify([{ id: 'a', kind: 'birth', name: '妈妈', m, d, solar: true }]));
  try {
    born(6, 20); await soonDays('2026-12-24');
    expect(asked).toEqual([]);
    born(1, 6); await soonDays('2026-12-24'); // 两周以后的照问：要说周末提前过哪天
    expect(asked.length).toBeGreaterThan(0);
  } finally { vi.stubGlobal('fetch', real); }
}, 60_000);

it('上次是会员的，点进一样推算直接摆出来，不先挡一下；不是会员的照旧', () => {
  const tool = () => { const x = render(<DianjiView hash="#/tuisuan/hehun" entitlement="checking" onRetryEntitlement={() => {}} />), t = x.container.textContent!; x.unmount(); return t; };
  localStorage.setItem('huangli.toolTrial', JSON.stringify({ hehun: 1 })); // 免费那一次用过了的，要等核对
  expect(tool()).toMatch(/正在确认会员/);
  localStorage.setItem('huangli.ent.last', 'member');
  expect(tool()).not.toMatch(/正在确认会员/);
});

it('定好那张卡：先加到日历，再是「不写是什么事」，灰底的 Safari 提示在后', async () => {
  const x = await see('#/pick?e=banjia', { member: true, ls: { ...JIA, 'huangli.ent.last': 'member', 'huangli.picked.v1': { banjia: ['2027-03-06'] } }, tag: '卡片顺序' });
  const at = ['加到日历，到时提醒', '手机日历里不写是什么事', '现在就能办的'].map((t) => x.txt.indexOf(t));
  expect(at.every((i) => i > 0)).toBe(true);
  expect([...at].sort((a, b) => a - b)).toEqual(at);
}, 60_000);
