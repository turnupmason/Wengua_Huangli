/** D-0022 第五轮裁决「我家」与今日页（jt 组）：能用纯函数核的几处。资料全是虚构。 */
import { describe, expect, it } from 'vitest';
import { holidayOf, isGuessYear, usFederal } from '../src/domain/holidays';
import { MAX_ELDERS, MAX_SETS, chongPartners, fanTaisui, type Jia } from '../src/services/jia';
import { festLead, leafSummary } from '../src/domain/plain';
import { oftenMark } from '../src/ui/TodayView';
import { jiaSummary } from '../src/ui/JiaCard';

describe('「我家」', () => {
  it('第 24 点：长辈 4 位、5 套', () => {
    expect(MAX_ELDERS).toBe(4);
    expect(MAX_SETS).toBe(5);
  });
  it('第 26 点：店铺合伙人只提醒冲不冲；选了别的店铺不算', () => {
    // 虚构：合伙人老王 1985 年生（乙丑，属牛）
    const j: Jia = { birth: '1990-06-15', places: [{ name: '新店', shan: '子', shop: true, partner: { name: '老王', year: 1985 } }, { name: '二店', shan: '午', shop: true }] };
    expect(chongPartners(j, '辛丑')).toEqual([{ name: '老王', zheng: false }]);
    expect(chongPartners(j, '乙丑')).toEqual([{ name: '老王', zheng: true }]);
    expect(chongPartners(j, '辛丑', '二店')).toEqual([]);
    expect(chongPartners(j, '庚午')).toEqual([]);
    expect(jiaSummary(j, '新店')).toContain('新店（店铺，合伙人老王属牛）');
  });
  it('第 36 点：今年犯太岁——值太岁（本命年）、冲太岁', () => {
    // 虚构：丈夫 1991 年（辛未，属羊）、妻子 1985 年（乙丑，属牛）、长辈 1960 年（庚子，属鼠）
    const j: Jia = { birth: '1991-06-01', nvBirth: '1985-06-01', elders: [{ name: '爸爸', year: 1960 }] };
    expect(fanTaisui(j, '未', '2027-03-01')).toEqual([{ name: '丈夫', zhi: '未', kind: '值' }, { name: '妻子', zhi: '丑', kind: '冲' }]);
    expect(fanTaisui(j, '寅', '2027-03-01')).toEqual([]);
  });
});

describe('今日页', () => {
  it('第 35 点：节日先说节俗；书上忌出行时不说「出门照常」', () => {
    expect(festLead(['春节', ''], [])).toBe('春节：拜年、出门照常。');
    expect(festLead(['春节', ''], ['出行远行'])).toBe('春节：拜年、走亲戚照常；出远门（出差、旅行）最好改天。');
    expect(festLead(['', '冬至'], [])).toMatch(/^冬至：做冬/);
    expect(festLead(['元旦', ''], [])).toBe('');
  });
  it('第 35 点：没有宜时说「没有特别宜办的大事」', () => {
    expect(leafSummary('黄道', [], []).text).toContain('没有特别宜办的大事');
  });
  it('第 35 点：常看的几件——宜、忌、平；诸事不宜的日子没列的也算忌；同一判定的新名字看原来那件', () => {
    expect(oftenMark('titou', { yi: ['理发剃头'], ji: [] })).toBe('宜');
    expect(oftenMark('chuxing', { yi: [], ji: ['出行远行'] })).toBe('忌');
    expect(oftenMark('qiyue', { yi: [], ji: [] })).toBe('平');
    expect(oftenMark('banjia', { yi: [], ji: ['诸事不宜'] })).toBe('忌');
    expect(oftenMark('banjia', { yi: [], ji: ['月忌日'] })).toBe('忌');
    // 诸事不宜只管大事：理发这类日常小事书上没单独列忌就标平，列了才标忌（创始人 2026-12-09）
    expect(oftenMark('titou', { yi: [], ji: ['诸事不宜'] })).toBe('平');
    expect(oftenMark('titou', { yi: [], ji: ['月忌日'] })).toBe('平');
    expect(oftenMark('titou', { yi: [], ji: ['月忌日', '理发剃头'] })).toBe('忌');
    expect(oftenMark('qiyue', { yi: [], ji: ['杨公忌日'] })).toBe('忌');
    expect(oftenMark('manyue', { yi: ['宴客开席'], ji: [] })).toBe('宜');
  });
  it('第 36 点：美国联邦假日 11 天，逢周末补假', () => {
    const y26 = usFederal(2026);
    expect(y26.filter(([, n]) => !n.includes('补假'))).toHaveLength(11);
    expect(holidayOf('2026-01-19', 'us')?.name).toBe('马丁·路德·金纪念日');
    expect(holidayOf('2026-02-16', 'us')?.name).toBe('总统日');
    expect(holidayOf('2026-05-25', 'us')?.name).toBe('阵亡将士纪念日');
    expect(holidayOf('2026-07-03', 'us')?.name).toBe('独立日（补假）'); // 7/4 逢周六
    expect(holidayOf('2026-09-07', 'us')?.name).toBe('劳工节');
    expect(holidayOf('2026-10-12', 'us')?.name).toBe('哥伦布日');
    expect(holidayOf('2026-11-26', 'us')?.name).toBe('感恩节');
    expect(holidayOf('2027-05-31', 'us')?.name).toBe('阵亡将士纪念日');
    expect(holidayOf('2027-06-18', 'us')?.name).toBe('六月节（Juneteenth）（补假）'); // 6/19 逢周六
    expect(holidayOf('2027-07-05', 'us')?.name).toBe('独立日（补假）'); // 7/4 逢周日
    expect(holidayOf('2027-12-24', 'us')?.name).toBe('圣诞节（补假）');
    expect(holidayOf('2027-12-31', 'us')?.name).toBe('元旦（补假）'); // 2028-01-01 逢周六
    expect(holidayOf('2027-11-25', 'us')?.name).toBe('感恩节');
    expect(holidayOf('2027-11-26', 'us')).toBeNull();
    expect(isGuessYear(2030, 'us')).toBe(false);
  });
});
