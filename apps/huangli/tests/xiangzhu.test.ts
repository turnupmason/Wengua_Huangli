/** 相主扶山（1.15.0，D-0011，R-YXJ-1F0-001）。日期为实算。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { classOf, shanNianSha, validZhu, wuhuangGong, xiangzhuOf, xzHours, SHAN_ZHI } from '../server/xiangzhu';
import { zongheOf } from '../server/zonghe';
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
  expect(r.xz!.veto.join()).toContain('子山岁破');
});

it('命重：搬家的坐山只避岁破、三煞、五黄（Y5）', () => {
  const r = xiangzhuOf('2026-12-08', 'banjia', dayFacts('2026-12-08'), zhu);
  expect(r.veto.every((x) => /岁破|坐三煞|五黄/.test(x))).toBe(true);
  // 午山：2026 年五黄到离宫
  expect(xiangzhuOf('2026-06-01', 'banjia', dayFacts('2026-06-01'), { shan: '午' }).veto.join()).toContain('五黄到离宫');
});

const dayOf = (gz: string, from = '2026-12-01') => {
  for (let i = 0; i < 60; i++) {
    const d = new Date(Date.parse(`${from}T00:00:00Z`) + i * 86400_000).toISOString().slice(0, 10);
    if (dayFacts(d).ganzhi === gz) return d;
  }
  throw new Error(gz);
};

it('天克地冲：两类都否决；日冲命而干不克，在山重只降一等', () => {
  const d = dayOf('甲子'); // 对庚午命：庚克甲、子冲午
  const f = dayFacts(d);
  expect(xiangzhuOf(d, 'kaiye', f, { gz: '庚午' }).veto[0]).toMatch(/天克地冲/);
  expect(xiangzhuOf(d, 'dongtu', f, { gz: '庚午' }).veto[0]).toMatch(/天克地冲/);
  const d2 = dayOf('戊子'); // 戊与庚不相克
  expect(xiangzhuOf(d2, 'dongtu', dayFacts(d2), { gz: '庚午' }).minor.join()).toContain('冲事主本命午');
  expect(xiangzhuOf(d2, 'kaiye', dayFacts(d2), { gz: '庚午' }).veto.join()).toContain('冲事主本命午');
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

it('时辰推荐（Y7）：时破、五不遇排除；合解冲、通关有说明', () => {
  const h = xzHours(dayFacts('2026-12-08'), zhu, 'banjia'); // 丙辰日
  expect(h.find((x) => x.zhi === '戌')!.ok).toBe(false); // 戌冲辰
  expect(h.find((x) => x.zhi === '巳')!.why.join()).toContain('五不遇');
  expect(h.find((x) => x.zhi === '亥')!.why.join()).toContain('通关'); // 丙火克庚金，己亥时土通关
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
