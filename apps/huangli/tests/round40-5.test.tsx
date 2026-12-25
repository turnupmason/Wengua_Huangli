// @vitest-environment jsdom
/**
 * 第三十三批第 5 组：六份资料各走 60 天，手机会响的每一条都拿来念。
 * 两种走法：每天早上打开一次；开好提醒以后再没打开过。资料全是虚构的。
 * LIST_OUT=<目录> 把每一条原文写成一份一个文本，拿来通读。
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { plus } from '../src/domain/familyDays';
import { priceText } from '../src/domain/products';
import { syncRemind } from '../src/services/remind';
import { priceRows } from '../src/ui/AccountSheet';
import { phone, server } from './round13-M-walk';

vi.mock('../src/services/platform', async (o) => ({ ...(await o<object>()), hasNativeBridge: () => true }));
vi.mock('../src/services/holidayRegion', async (o) => ({ ...(await o<object>()), holidayDefault: () => 'cn' }));
vi.mock('@capacitor/core', async (o) => ({ ...(await o<object>()), registerPlugin: () => ({ set: async (x: { json: string }) => { phone.widget = x.json; } }) }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }), addListener: async () => ({}), getPending: async () => ({ notifications: phone.notices }), cancel: async () => { phone.notices = []; }, schedule: async (o: { notifications: typeof phone.notices }) => { phone.notices.push(...o.notifications); } } }));

const FROM = '2026-12-24', DAYS = 60;
const ALL = { daily: '08:00', picked: true, moon: true, moonAm: true, ya: true, birth: true, fest: true, week: true, cut: true };
const PEOPLE: Record<string, { set: object; ls: Record<string, unknown> }> = {
  新来的: { set: { daily: '08:00' }, ls: {} },
  一家五口: {
    set: { daily: '08:00', picked: true, birth: true, fest: true, week: true, cut: true, moon: true },
    ls: {
      'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth: '1990-04-12', nvBirth: '1992-09-03', self: '女', lead: '男', kids: [{ name: '果果', birth: '2019-02-10' }], elders: [{ name: '爷爷', year: 1955, lunar: '12-20' }, { name: '奶奶', year: 1957, lunar: '1-8' }] }] },
      'huangli.family.v1': [{ id: 'a', kind: 'ji', name: '外公', m: 12, d: 8, from: '2021-01-20' }, { id: 'b', kind: 'wed', name: '结婚', m: 1, d: 18, solar: true, from: '2018-01-18' }, { id: 'c', kind: 'other', name: '交物业费', m: 1, d: 10, solar: true, lead: 7 }],
      'huangli.picked.v1': { titou: ['2027-01-30'], yanke: ['2027-01-16'], chuxing: ['2027-02-03'] },
      'huangli.picked.info.v1': { 'chuxing|2027-02-03': { n: '回老家', a: '2026-12-20' }, 'yanke|2027-01-16': { a: '2026-12-22' }, 'titou|2027-01-30': { a: '2026-12-22' } },
      'huangli.after.v1': { '理发|2026-12-05': 'done' },
    },
  },
  有店: {
    set: { ...ALL, gods: ['财神', '关公', '土地公'] },
    ls: {
      'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth: '1985-07-22', nvBirth: '1988-11-15', self: '男', lead: '男', places: [{ shop: true, shan: '子' }] }] },
      'huangli.picked.v1': { kaiye: ['2027-02-15'], qiyue: ['2027-01-08'], shoucai: ['2027-01-25'] },
      'huangli.picked.info.v1': { 'kaiye|2027-02-15': { n: '年后开工', a: '2026-12-20' }, 'qiyue|2027-01-08': { n: '续租', a: '2026-12-20' }, 'shoucai|2027-01-25': { a: '2026-12-20' } },
      'huangli.last.v1': 'kaiye',
    },
  },
  备孕: {
    set: { daily: '08:00', picked: true, birth: true, week: true },
    ls: {
      'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth: '1993-05-06', nvBirth: '1995-10-21', self: '女', lead: '女' }] },
      'huangli.picked.v1': { qiuyi: ['2027-01-12'], qiusi: ['2027-01-20'] },
      'huangli.picked.info.v1': { 'qiuyi|2027-01-12': { n: '孕前检查', a: '2026-12-22' }, 'qiusi|2027-01-20': { a: '2026-12-22' } },
      'huangli.family.v1': [{ id: 'a', kind: 'wed', name: '结婚', m: 1, d: 9, solar: true, from: '2025-01-09' }],
    },
  },
  装修中: {
    set: { daily: '08:00', picked: true, birth: true, fest: true, week: true },
    ls: {
      'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth: '1991-08-08', nvBirth: '1993-01-27', self: '男', lead: '男', shan: '子' }] },
      'huangli.picked.v1': { zhuangxiu: ['2026-12-12'], anmen: ['2027-01-23'], banjia: ['2027-03-06'] },
      'huangli.picked.info.v1': { 'zhuangxiu|2026-12-12': { a: '2026-12-01' }, 'anmen|2027-01-23': { a: '2026-12-20' }, 'banjia|2027-03-06': { a: '2026-12-20' } },
    },
  },
  做七: {
    set: { daily: '08:00', picked: true, birth: true, fest: true, week: true, moon: true },
    ls: {
      'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth: '1980-03-15', nvBirth: '1982-12-01', self: '男', lead: '男', kids: [{ name: '小宇', birth: '2010-06-01' }] }] },
      'huangli.family.v1': [{ id: 'a', kind: 'ji', name: '妈妈', m: 11, d: 6, from: '2026-12-14' }],
      'huangli.zuoqi': '2026-12-14',
      'huangli.picked.v1': { anzang: ['2026-12-27'] },
      'huangli.picked.info.v1': { 'anzang|2026-12-27': { a: '2026-12-20' } },
    },
  },
};
interface Rang { at: string; title: string; body: string; hash: string }
const W = '日一二三四五六';
const local = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
async function walk(who: string, opens: number[]): Promise<Rang[]> {
  localStorage.clear(); phone.notices = [];
  const p = PEOPLE[who], rang: Rang[] = [];
  for (const [k, v] of Object.entries(p.ls)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  localStorage.setItem('huangli.remind.v1', JSON.stringify(p.set));
  const ring = (to: string) => { rang.push(...phone.notices.map((x) => ({ at: local(new Date(x.schedule.at)), title: x.title, body: x.body, hash: String(x.extra.hash) })).filter((x) => x.at <= to).sort((a, b) => a.at.localeCompare(b.at))); phone.notices = phone.notices.filter((x) => local(new Date(x.schedule.at)) > to); };
  for (const n of opens) {
    const now = `${plus(FROM, n)}T10:05`;
    ring(now);
    vi.setSystemTime(new Date(now));
    await syncRemind();
  }
  ring(`${plus(FROM, DAYS)}T23:59`);
  return rang;
}
const text = (xs: Rang[]) => xs.map((x) => `${x.at.slice(5, 10)}（${W[new Date(`${x.at.slice(0, 10)}T00:00:00Z`).getUTCDay()]}）${x.at.slice(11)}　${x.title}\n　　${x.body}　→${x.hash}`).join('\n');

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${FROM}T10:05`)); server(); });

describe('5.11 六份资料，60 天里会响的每一条', () => {
  it.each(Object.keys(PEOPLE))('%s', async (who) => {
    const daily = await walk(who, Array.from({ length: DAYS }, (_, i) => i)), once = await walk(who, [0]);
    const out = process.env.LIST_OUT;
    if (out) { mkdirSync(out, { recursive: true }); writeFileSync(`${out}/${who}.txt`, `【${who}】每天早上 10:05 打开一次，60 天里响了 ${daily.length} 条\n${text(daily)}\n\n\n【${who}】开好以后再没打开，响了 ${once.length} 条\n${text(once)}\n`); }
    expect(daily.length).toBeGreaterThan(20);
  }, 300_000);
});

describe('5.15 开通卡的价格一档一行', () => {
  it('钱数和小字分开，每一段都在', () => {
    expect(priceRows(priceText('CN'))).toEqual([['29.99 美元 / 年', '约合人民币 ¥201，折合每月约 2.50 美元'], ['5.99 美元 / 月', '约 ¥40']]);
    expect(priceRows(priceText('CA')).map((x) => x[1])).toEqual(['约合加元 41，折合每月约 2.50 美元', '约合加元 8']);
    expect(priceRows(priceText(null))).toEqual([['29.99 美元 / 年', '折合每月约 2.50 美元'], ['5.99 美元 / 月', undefined]]);
  });
});
