/** 相主扶山（1.15.0，D-0011，R-YXJ-1F0-001）。日期为实算。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { classOf, daoShan, shanNianSha, validZhu, wuhuangGong, xiangzhuOf, xzHours, SHAN_ZHI } from '../server/xiangzhu';
import { zongheOf } from '../server/zonghe';
import { shichenOf } from '../server/shichen';
import { dayFacts, judge } from '../server/yuxiaji';
import { answerMember, basisOf, eventMonth } from '../server/almanac';

const zhu = { gz: '庚午', shan: '子' };
const z = (d: string, e: Parameters<typeof judge>[0], zz?: object) => zongheOf(d, e, judge(e, d).level, dayFacts(d), undefined, zz as never);

it('数据副本与 docs/sources/data 一致', () =>
  expect(readFileSync(resolve('server/data/B007-kaishan.json'), 'utf8')).toBe(readFileSync(resolve('../../docs/sources/data/B007-kaishan.json'), 'utf8')));

it('三类划分（Y2）', () => {
  expect(classOf('dongtu')).toBe('山重');
  expect(classOf('banjia')).toBe('命重');
  expect(classOf('muyu')).toBe('通用');
  expect(classOf('anzang')).toBe('葬事');
});

it('双山地支、年家五黄、坐山年神', () => {
  expect(SHAN_ZHI['壬']).toBe('子');
  expect(SHAN_ZHI['乾']).toBe('亥');
  expect(wuhuangGong(2026)).toBe('离'); // 一白入中
  expect(wuhuangGong(2027)).toBe('坎'); // 九紫入中
  expect(shanNianSha('子', '2026-12-08', dayFacts('2026-12-08'))).toEqual(['岁破（午年冲子）', '坐三煞（丙午年三煞在亥子丑、坐煞壬癸）', '阴府太岁（丙午年在坎坤）']);
  expect(shanNianSha('丁', '2027-06-01', dayFacts('2027-06-01'))).toEqual([]);
});

it('没填资料：与六票评级相同', () => {
  for (const d of ['2026-12-08', '2027-03-21']) expect(z(d, 'banjia', {})).toEqual(z(d, 'banjia'));
});

it('山重：坐山受克一票否决，封顶「凶」（Y3）', () => {
  const r = z('2026-12-08', 'dongtu', zhu);
  expect(z('2026-12-08', 'dongtu').tier).toBe('平');
  expect(r.tier).toBe('凶');
  expect(r.xz!.veto.join()).toContain('（子山）今年逢岁破');
});

it('命重：搬家的坐山岁破、三煞、五黄只提醒、不否决（Y5 → D-0016，1.19.0）', () => {
  const r = xiangzhuOf('2026-12-08', 'banjia', dayFacts('2026-12-08'), zhu);
  expect(r.veto.some((x) => /岁破|坐三煞|五黄/.test(x))).toBe(false);
  expect(r.notes.some((x) => x.startsWith('不动工只提醒') && /岁破|坐三煞/.test(x))).toBe(true);
  // 午山：2026 年五黄到离宫，只提醒
  const w = xiangzhuOf('2026-06-01', 'banjia', dayFacts('2026-06-01'), { shan: '午' });
  expect(w.veto.join()).not.toContain('五黄');
  expect(w.notes.join()).toContain('五黄飞到房子坐向（午山，离宫）');
  // 动土照旧否决（D-0013 不变）
  expect(xiangzhuOf('2026-12-08', 'dongtu', dayFacts('2026-12-08'), zhu).veto.join()).toMatch(/岁破|坐三煞/);
});

const dayOf = (gz: string, from = '2026-12-01') => {
  for (let i = 0; i < 60; i++) {
    const d = new Date(Date.parse(`${from}T00:00:00Z`) + i * 86400_000).toISOString().slice(0, 10);
    if (dayFacts(d).ganzhi === gz) return d;
  }
  throw new Error(gz);
};

it('天克地冲：两类都否决；主事人日冲命而干不克，山重降一等，命重、通用否决（D-0019 追加确认：丈夫仍不选）', () => {
  const d = dayOf('甲子'); // 对庚午命：庚克甲、子冲午
  const f = dayFacts(d);
  expect(xiangzhuOf(d, 'kaiye', f, { gz: '庚午' }).veto[0]).toMatch(/天克地冲/);
  expect(xiangzhuOf(d, 'dongtu', f, { gz: '庚午' }).veto[0]).toMatch(/天克地冲/);
  const d2 = dayOf('戊子'); // 戊与庚不相克
  expect(xiangzhuOf(d2, 'dongtu', dayFacts(d2), { gz: '庚午' }).minor.join()).toContain('冲事主本命午');
  expect(xiangzhuOf(d2, 'kaiye', dayFacts(d2), { gz: '庚午' }).veto.join()).toContain('冲事主本命午');
  // 妻子只冲生肖：1.27.0（D-0023 第 5 点）不主事的只提醒，不降等
  expect(xiangzhuOf(d2, 'kaiye', dayFacts(d2), { gz: '丙寅', nv: '庚午' }).notes.join()).toContain('冲女主人本命午');
  expect(xiangzhuOf(d2, 'kaiye', dayFacts(d2), { gz: '丙寅', nv: '庚午' }).minor).toEqual([]);
  expect(xiangzhuOf(d2, 'kaiye', dayFacts(d2), { gz: '丙寅', nv: '庚午' }).veto).toEqual([]);
  expect(xiangzhuOf(d2, 'muyu', dayFacts(d2), { gz: '庚午' }).veto.join()).toContain('冲事主本命午');
});

it('安床、作灶以女主人为主', () => {
  const d = dayOf('甲子');
  expect(xiangzhuOf(d, 'anchuang', dayFacts(d), { gz: '丙寅', nv: '庚午' }).veto[0]).toMatch(/女主人庚午命/);
});

it('吉项可升一等（Y4），只升一等', () => {
  // 找一个六票为「次吉」或「平」、相主有吉项且无忌项的日子，检查升一等
  let seen = 0;
  for (let i = 1; i <= 31 && seen < 3; i++) {
    const d = `2027-03-${String(i).padStart(2, '0')}`;
    const base = z(d, 'kaiye');
    const r = z(d, 'kaiye', { gz: '庚午' });
    if (!r.xz || r.xz.veto.length || r.xz.minor.length || !r.xz.good.length) continue;
    if (base.tier === '平') [seen] = [seen + 1, expect(r.tier).toBe('次吉')];
    if (base.tier === '次吉') [seen] = [seen + 1, expect(r.tier).toBe('上吉')];
  }
});

it('时辰推荐（Y7）：只列与你家相关的；与时辰盘合成一个结论', () => {
  const f = dayFacts('2026-12-08'); // 丙辰日
  const h = xzHours(f, zhu, 'banjia'); // 庚午命、子山
  expect(h.find((x) => x.zhi === '子')!.ok).toBe(false); // 子时冲本命午
  expect(h.find((x) => x.zhi === '亥')!.why.join()).toContain('通关'); // 丙火克庚金，己亥时土通关
  const b = basisOf('2026-12-08', 'banjia', undefined, zhu);
  const zi = b.hours!.find((x) => x.zhi === '子')!;
  expect(zi.verdict).toBe('凶');
  expect(zi.bad.some((w) => w.startsWith('你家：'))).toBe(true);
  expect(b.hours!.find((x) => x.zhi === '亥')!.good.some((w) => w.includes('通关'))).toBe(true);
});

it('接口：zhu 只收干支与坐山，坏的拒收；婚嫁以女命生年为主', () => {
  expect(validZhu({ gz: '甲丑' })).toBe(false);
  expect(validZhu({ shan: '中' })).toBe(false);
  expect(answerMember({ kind: 'event', month: '2026-12', event: 'banjia', zhu: { gz: '甲丑' } }).status).toBe(400);
  const a = eventMonth('2026-12', 'dongtu', undefined, zhu);
  expect(a.days.every((d) => d.zonghe!.xz)).toBe(true);
  expect(basisOf('2026-12-08', 'banjia', undefined, zhu).xzHours).toHaveLength(12);
  const m = eventMonth('2026-12', 'jiaqu', { bride: '午', groom: '寅', brideGz: '庚午' }, { gz: '丙寅' });
  expect(m.days.some((d) => d.zonghe!.xz?.veto.some((x) => x.includes('女命庚午')))).toBe(true);
  expect(answerMember({ kind: 'leaf', date: '2026-12-08', zhu }).status).toBe(200);
});

describe('1.16.0（D-0012）', () => {
  it('W3：辰戌丑未山被月、日冲只提醒', () => {
    const d = dayOf('甲戌'); // 戌日冲辰山
    const r = xiangzhuOf(d, 'dongtu', dayFacts(d), { shan: '辰' });
    expect(r.minor.join() + r.veto.join()).not.toContain('冲房子坐向');
    expect(r.notes.join()).toContain('不甚忌冲');
    const r2 = xiangzhuOf(d, 'dongtu', dayFacts(d), { shan: '乙' }); // 乙辰同宫，也是四库
    expect(r2.notes.join()).toContain('不甚忌冲');
  });
  it('W5：命六合分 2、三合 1；山三合 2、六合 1', () => {
    const d = dayOf('甲申'); // 申与子山三合
    expect(xiangzhuOf(d, 'dongtu', dayFacts(d), { shan: '壬' }).score).toBeGreaterThanOrEqual(-100);
    const f = dayFacts(dayOf('丁未')); // 未与午命六合
    expect(xiangzhuOf('x', 'kaiye', f, { gz: '庚午' }).good[0]).toContain('六合');
  });
  it('W4：时冲月建、时冲太岁排除（1.18.0 起由时辰盘统一算，D-0014 H3）；天克地冲不能用时辰化解', () => {
    const d = dayOf('甲子');
    const f = dayFacts(d);
    const h = xzHours(f, { gz: '庚午' }, 'kaiye');
    const mz = '子丑寅卯辰巳午未申酉戌亥'[(f.monthNo + 1) % 12];
    const chongM = '子丑寅卯辰巳午未申酉戌亥'[('子丑寅卯辰巳午未申酉戌亥'.indexOf(mz) + 6) % 12];
    const hm = shichenOf(d, 'kaiye', { gz: '庚午' }).hours.find((x) => x.zhi === chongM)!;
    expect(hm.bad.some((w) => w.startsWith('时冲月建'))).toBe(true);
    if (!hm.good.some((w) => w.startsWith('贵人登天门'))) expect(['凶', '大凶']).toContain(hm.verdict);
    expect(h.find((x) => x.zhi === '未')!.why.join()).toContain('化解不了');
  });
});

describe('坐山通关（《铅弹子》九宫吊替、书页 375、377）', () => {
  it('九宫吊替与书页 375 第 43 局一致：戊申入中，乾己酉、兑庚戌……巽丙辰', () => {
    expect(['乾', '酉', '艮', '午', '子', '坤', '卯', '巽'].map((s) => daoShan('戊申', s))) // 乾、兑、艮、离、坎、坤、震、巽各宫一山.toEqual(['己酉', '庚戌', '辛亥', '壬子', '癸丑', '甲寅', '乙卯', '丙辰']);
    expect(daoShan('戊申', '亥')).toBe('己酉'); // 亥山在乾宫
  });
  it('日柱到坤山为木（克土）时，推荐到山为火的时辰「化克为生」', () => {
    let found = false;
    for (let i = 0; i < 60 && !found; i++) {
      const d = new Date(Date.parse('2027-01-01T00:00:00Z') + i * 86400_000).toISOString().slice(0, 10);
      const f = dayFacts(d);
      if (!'甲乙'.includes(daoShan(f.ganzhi, '坤')[0])) continue;
      const hs = xzHours(f, { shan: '坤' }, 'dongtu');
      const tong = hs.filter((h) => h.why.some((w) => w.startsWith('通关：日柱吊到')));
      expect(tong.length).toBeGreaterThan(0);
      for (const h of tong) expect('丙丁').toContain(daoShan(h.gz, '坤')[0]);
      found = true;
    }
    expect(found).toBe(true);
  });
  it('日柱到山泄山时，推荐生山或比山的时辰（化印化比）', () => {
    let found = false;
    for (let i = 0; i < 60 && !found; i++) {
      const d = new Date(Date.parse('2027-01-01T00:00:00Z') + i * 86400_000).toISOString().slice(0, 10);
      const f = dayFacts(d);
      if (!'壬癸'.includes(daoShan(f.ganzhi, '酉')[0])) continue; // 兑金生水，泄
      const hs = xzHours(f, { shan: '酉' }, 'dongtu').filter((h) => h.why.some((w) => w.startsWith('化泄')));
      expect(hs.length).toBeGreaterThan(0);
      for (const h of hs) expect('戊己庚辛').toContain(daoShan(h.gz, '酉')[0]);
      found = true;
    }
    expect(found).toBe(true);
  });
});

it('每件事都有白话说明', async () => {
  const { EVENT_PLAIN } = await import('../src/domain/eventPlain');
  const { EVENT_LIST } = await import('../src/domain/almanacShared');
  for (const e of EVENT_LIST) expect(EVENT_PLAIN[e.id], e.id).toBeTruthy();
});

it('1.17.0（D-0013）：年克山家、阴府只算稍有不利，岁破、三煞仍不宜', () => {
  const d = '2026-12-08'; // 丙午年：子山岁破、三煞、阴府
  const r = xiangzhuOf(d, 'dongtu', dayFacts(d), { shan: '子' });
  expect(r.veto.join()).toContain('岁破');
  expect(r.veto.join()).not.toContain('阴府');
  expect(r.minor.join()).toContain('阴府');
  const k = xiangzhuOf('2027-06-01', 'dongtu', dayFacts('2027-06-01'), { shan: '坤' }); // 丁未年坤山年克
  expect(k.veto.join()).not.toContain('年克');
  expect(k.minor.join()).toContain('年克山家');
});
