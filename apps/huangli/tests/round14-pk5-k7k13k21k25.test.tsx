/**
 * fix14 pk5：K7（签约按上班时间推荐时辰）、K13（往亡、气往亡已降一等写明）、K21（签约选店铺不说「只看人」）、K25（太岁冲新人只说一次）。
 * 都不改等级、不改规则集。原资料见 scratchpad/round7 x2、x18、k10、k14；每条另换两套「我家」。
 */
import { render, waitFor } from '@testing-library/react';
import { eventMonth, handleAlmanacRequest } from '../server/almanac';
import { shichenOf } from '../server/shichen';
import type { AlmanacJudgedData, Couple, EventId, Zhu } from '../src/domain/almanacShared';
import { bestHours, hourWindow, nightGood, usableWindow, windowText } from '../src/domain/hourSay';
import { dayTags } from '../src/domain/rank';
import { detailCautions } from '../src/domain/share';
import { PickView, nightUse, type PickRoute } from '../src/ui/PickView';

const MONTHS = new Map<string, AlmanacJudgedData[]>();
const day = (ev: EventId, d: string, couple?: Couple, zhu?: Zhu) => {
  const k = `${d.slice(0, 7)}|${ev}|${JSON.stringify(couple ?? '')}|${JSON.stringify(zhu ?? '')}`;
  if (!MONTHS.has(k)) MONTHS.set(k, eventMonth(d.slice(0, 7), ev, couple, zhu).days as AlmanacJudgedData[]);
  return MONTHS.get(k)!.find((x) => x.date === d)!;
};

describe('K7（x2 C-13）：签约推荐时辰按上班时间 9–19 点', () => {
  it('推荐时段 9–19 点；能不能用（定「最多算平」）仍按 7–19 点，等级不变', () => {
    expect(windowText(hourWindow('qiyue'))).toBe('9–19 点');
    expect(windowText(usableWindow('qiyue'))).toBe('7–19 点');
    expect(windowText(hourWindow('kaiye'))).toBe('7–19 点');
  });
  // 原资料 x2（一个人，戊寅）；换资料：不填、夫妻（庚午／庚申）、x18 准备结婚（戊寅／己卯）
  for (const [name, zhu] of [['x2 一个人', { gz: '戊寅' }], ['不填', undefined], ['夫妻', { gz: '庚午', nv: '庚申' }], ['x18 准备结婚', { gz: '戊寅', nv: '己卯' }]] as [string, Zhu | undefined][])
    it(`12/15 不再推辰时 7–9 点：${name}`, () => {
      const hours = shichenOf('2026-12-15', 'qiyue', zhu).hours;
      const rec = bestHours(hours, new Set(), hourWindow('qiyue')).hours.map((h) => h.zhi);
      expect(rec).not.toContain('辰');
      for (const z of rec) expect('巳午未申酉').toContain(z);
      // 辰时是吉的，另列在时段外，说「上班前赶早签的可用」
      const night = nightGood(hours, new Set(), hourWindow('qiyue'));
      if (night.some((h) => h.zhi === '辰')) expect(nightUse('qiyue', false, true)).toContain('上班前');
    });
  it('时段外一句：签约有辰时才说上班前；开业照旧', () => {
    expect(nightUse('qiyue', false, true)).toBe('7–9 点是上班前，赶早签的可用；其余太早或太晚，只作参考');
    expect(nightUse('qiyue', false, false)).toBe('太早或太晚，一般用不上，只作参考');
    expect(nightUse('kaiye', false, true)).toBe('太早或太晚，一般用不上，只作参考');
  });
});

describe('K13（x2、x18）：往亡、气往亡已降一等的，列表小标写明，同一天两样并一条', () => {
  // 1.28.0（D-0024 第 4 点）：和我家三合不再把往亡日升回，12/26 平→凶（不再进「可以考虑」）
  it('x2 出行 12/26：一条「往亡、气往亡：忌出行，已降一等」；三合不升回，平→凶', () => {
    const d = day('chuxing', '2026-12-26', undefined, { gz: '戊寅' });
    expect(d.zonghe!.tier).toBe('凶');
    expect(dayTags(d)).toEqual(['往亡、气往亡：忌出行，所以差一些']); // 第八轮第二轮 share#6（T3.7）：月表小标不说「已降一等」，往亡说「所以差一些」、归忌只说「回程另挑」。原断言见行尾：'往亡、气往亡：忌出行，已降一等'
  });
  it('换资料：不填（出行 2027-08-16）、x18 准备结婚（搬家 12/26）、婚嫁往亡、求医只提醒', () => {
    for (const t of dayTags(day('chuxing', '2027-08-16'))) if (/往亡/.test(t)) expect(t).toMatch(/忌出行，所以差一些$/); // 第八轮第二轮 share#6（T3.7）：月表小标不说「已降一等」，往亡说「所以差一些」、归忌只说「回程另挑」。原断言见行尾：/忌出行，已降一等$/
    expect(dayTags(day('chuxing', '2027-08-16')).some((t) => /往亡/.test(t))).toBe(true);
    const b = dayTags(day('banjia', '2026-12-26', undefined, { gz: '戊寅', nv: '己卯' }));
    expect(b.filter((t) => /往亡/.test(t))).toEqual(['往亡、气往亡：忌搬家，所以差一些']); // 第八轮第二轮 share#6（T3.7）：月表小标不说「已降一等」，往亡说「所以差一些」、归忌只说「回程另挑」。原断言见行尾：'往亡、气往亡：忌搬家，已降一等'
    // 已降一等只说一次
    expect(b.join('').match(/所以差一些/g)?.length).toBe(1); // 第八轮第二轮 share#6（T3.7）：月表小标不说「已降一等」，往亡说「所以差一些」、归忌只说「回程另挑」。原断言见行尾：match(/已降一等/g) 一次
  });
});

// 1.40.0（D-0035 F01 组合 A、第八轮 R13-2）：太岁冲新人改只提醒，和《选择求真》「太岁冲命最凶」合成一句（服务器只给一句）
describe('K25（k14）：太岁冲新人只说一句，「太岁冲命最凶」不再另说一遍', () => {
  const couple: Couple = { bride: '丑', groom: '亥', brideGz: '丁丑', groomGz: '乙亥' };
  // 原资料 k14「我们俩」以妻子为主；换资料：以丈夫为主、不填我家只选生肖带干支
  for (const [name, zhu] of [['以妻子为主', { gz: '丁丑', nv: '乙亥' }], ['以丈夫为主', { gz: '乙亥', nv: '丁丑' }], ['不填我家', undefined]] as [string, Zhu | undefined][])
    for (const d of ['2027-05-24', '2027-06-16'])
      it(`婚嫁 ${d}：${name}`, () => {
        const j = day('jiaqu', d, couple, zhu);
        expect(j.zonghe!.why.some((w) => /太岁冲新娘的生肖/.test(w))).toBe(false);
        expect(j.cautions.filter((c) => c.includes('太岁冲新娘'))).toEqual(['今年（未年）太岁冲新娘的生肖（属牛，《选择求真》也这么说），只提醒（等级不变）']);
        expect(j.cautions.some((c) => c.includes('太岁冲命最凶'))).toBe(false);
        const t = detailCautions(j, 'jiaqu').map((c) => c.text).join('；');
        expect(t).not.toContain('太岁冲命最凶');
      });
  it('没有降一等那一条（订婚不看太岁）时照旧提醒', () => {
    const j = day('dinghun', '2027-05-24', couple);
    if (j.cautions.some((c) => c.includes('太岁冲命最凶')) && !j.zonghe!.why.some((w) => /太岁冲新娘/.test(w)))
      expect(detailCautions(j, 'dinghun').map((c) => c.text).join('；')).toContain('太岁冲命最凶');
  });
});

describe('页面：K21 签约选了店铺，说法照实；K13 列表小标', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 11, 8, 20));
    vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
      const url = new URL(u, 'http://x');
      const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
      return new Response(JSON.stringify(a.body), { status: a.status });
    }));
  });
  afterEach(() => (vi.unstubAllGlobals(), vi.useRealTimers()));
  const open = async (ev: EventId, month: string, jia: object, route: Partial<PickRoute> = {}) => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [jia] }));
    const r = render(<PickView entitlement="member" onRetryEntitlement={() => {}} initial={{ event: ev, month, date: null, bride: '', groom: '', ...route }} onRoute={() => {}} />);
    await waitFor(() => expect(r.container.querySelector('.alm-list li')).not.toBeNull(), { timeout: 15000 });
    return r;
  };
  // x18 B：准备结婚＋公司（坐乾，店铺）；k10 姐姐家换成一个人＋奶茶店坐西（酉山）
  const X18 = { birth: '1998-08-16', time: '09:30', noHouse: true, name: '我们家', nvBirth: '1999-11-02', nvName: '小雅', places: [{ name: '公司', shan: '乾', shop: true }], engaged: true };
  const ONE = { name: '我', single: true, sex: '男', nanName: '阿凯', birth: '1998-03-15', noHouse: true, places: [{ name: '奶茶店', shan: '酉', shop: true }] };
  for (const [name, jia, shop] of [['x18 准备结婚＋公司', X18, '公司'], ['一个人＋奶茶店', ONE, '奶茶店']] as const)
    it(`签约 2026-12 选「${shop}」：${name}`, async () => {
      const r = await open('qiyue', '2026-12', jia, { place: shop, who: 'self' }); // 第九轮 RF5：签约改为「为谁办」，选本人
      const t = r.container.textContent ?? '';
      expect(t).not.toContain('日子好坏只看人）');
      expect(t).toContain('选了店铺，办这件事的钟点里没有好时辰的日子，最多算「平」');
      if (name.startsWith('x18')) expect(t).toMatch(/按「公司」大门朝向排时辰，[^）]*12月17日[^）]*白天没有能用的时辰，不列/); // 1.43.0 换例（原 12-23 变凶） // 第八轮 X2-2（z13、u2）：不说「只算平」
      r.unmount();
    }, 60_000);
  it('x2 出行 2026-12 列表：12/26（往亡，三合不升回，1.28.0 起是凶）不进列表；列表里的往亡日仍只标一条「已降一等」', async () => {
    const r = await open('chuxing', '2026-12', { name: '我', single: true, sex: '男', nanName: '阿凯', birth: '1998-03-15', noHouse: true });
    const rows = [...r.container.querySelectorAll('.alm-list li')].map((x) => x.textContent ?? '');
    expect(rows.find((x) => /^26周/.test(x))).toBeUndefined();
    for (const row of rows) if (/往亡/.test(row)) expect(row.match(/已降一等/g)?.length).toBe(1);
    r.unmount();
  }, 60_000);
});
