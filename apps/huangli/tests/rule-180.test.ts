/**
 * yuxiaji-compat@1.8.0（创始人 2026-12-06「按建议执行」ZHENGLI 第六节；记录 docs/rules/R-YXJ-180-001.md）。
 * 改判定：R18 门光星大月十二、R22 纳猫乙丑、R20 安葬补判、R26 原文已列未判的忌项。
 * 只加提醒：R19、R23、R24、R25、R27、R28。
 */
import { dayFacts, judge, EVENTS } from '../server/yuxiaji';
import type { EventId } from '../src/domain/almanacShared';

const has = (xs: string[], s: string) => xs.some((x) => x.includes(s));
/** 2027 年起第一个满足条件的日子。 */
function first(pred: (f: ReturnType<typeof dayFacts>) => boolean, from = Date.UTC(2027, 0, 1)): string {
  for (let t = from; t < from + 4000 * 864e5; t += 864e5) {
    const d = new Date(t).toISOString().slice(0, 10);
    if (pred(dayFacts(d))) return d;
  }
  throw new Error('not found');
}

describe('R18 门光星：大月十二吉、十一不在列', () => {
  it('2027-02-17（大月十二）值门光星；2027-02-16（大月十一）不在列，并提示债木', () => {
    expect(judge('anmen', '2027-02-17').reasons).toContain('大月十二，值门光星');
    expect(EVENTS.find(e => e.id === 'anmen')!.listQuote).toContain('初七，初八，十二，十三');
    const j = judge('anmen', '2027-02-16');
    expect(has(j.ji, '不在《门光星吉日》之列')).toBe(true);
    expect(has(j.cautions, '债木')).toBe(true);
  });
});

describe('R22 纳猫「乙辰」认作「乙丑」', () => {
  it('2027-02-15 乙丑在《纳猫吉日》之列', () => {
    expect(dayFacts('2027-02-15').ganzhi).toBe('乙丑');
    expect(judge('namao', '2027-02-15').reasons).toContain('乙丑日在《纳猫吉日》之列');
  });
});

describe('R20 安葬补判重丧、重复、天罡河魁、阴阳错', () => {
  it('2027-03-27 乙巳（卯月）：重丧与重复', () => {
    const j = judge('anzang', '2027-03-27');
    expect(has(j.ji, '重丧日（二月乙日）')).toBe(true);
    expect(has(j.ji, '重复日')).toBe(true);
    expect(j.level).toBe('忌');
  });
  it('寅月巳日天罡、寅月甲寅阳错', () => {
    expect(has(judge('anzang', first((f) => f.monthNo === 1 && f.zhi === '巳')).ji, '天罡日')).toBe(true);
    expect(has(judge('anzang', first((f) => f.monthNo === 1 && f.ganzhi === '甲寅')).ji, '阳错日')).toBe(true);
    expect(has(judge('anzang', first((f) => f.monthNo === 1 && f.ganzhi === '庚戌')).ji, '阴错日')).toBe(true);
  });
  it('提示只剩勾绞、土禁、八座冰消', () => {
    expect(has(judge('anzang', '2027-03-27').cautions, '另有几种讲究（勾绞、土禁、八座冰消）这里没有算')).toBe(true);
  });
});

describe('R26 原文已列而未判的忌项', () => {
  const cases: [EventId, string, string][] = [
    ['caiyi', '2027-01-11', '火星日'],
    ['caiyi', '2027-11-18', '天贼日'],
    ['shangliang', '2027-02-11', '正四废日（辛酉）'],
    ['famu', '2027-01-27', '正四废日（丙午）'],
    ['ruxue', '2027-01-27', '正四废日（丙午）'],
    ['dongtu', '2027-07-04', '土瘟日'],
    ['kaitang', '2027-03-15', '土瘟日'],
  ];
  for (const [id, d, w] of cases) it(`${id} ${d}：${w}`, () => expect(has(judge(id, d).ji, w)).toBe(true));
  it('开池塘：寅月巳日天罡（魁罡）', () => expect(has(judge('kaitang', first((f) => f.monthNo === 1 && f.zhi === '巳')).ji, '天罡日（魁罡）')).toBe(true));
  it('正四废按节气季：寅月庚申是、辰月以外的季节不是', () => {
    expect(has(judge('famu', first((f) => f.monthNo === 1 && f.ganzhi === '庚申')).ji, '正四废')).toBe(true);
    expect(has(judge('famu', first((f) => f.monthNo === 4 && f.ganzhi === '庚申')).ji, '正四废')).toBe(false);
  });
});

describe('只加提醒（不改等级）', () => {
  it('R27 入宅：寅月丑日归忌', () => {
    const d = first((f) => f.monthNo === 1 && f.zhi === '丑');
    expect(has(judge('banjia', d).cautions, '归忌日')).toBe(true);
    expect(has(judge('banjia', d).ji, '归忌')).toBe(false);
  });
  it('R27 入宅：寅月寅日往亡', () => expect(has(judge('banjia', first((f) => f.monthNo === 1 && f.zhi === '寅')).cautions, '往亡日')).toBe(true));
  it('R19 十恶：甲己年十二月丁亥加注十一月异文', () => {
    const d = first((f) => '甲己'.includes(f.yearGan) && f.monthNo === 12 && f.ganzhi === '丁亥', Date.UTC(2024, 0, 1));
    const j = judge('qiyue', d);
    expect(has(j.ji, '十恶大败日')).toBe(true);
  });
  it('R23–R25 婚嫁：本命三杀提醒、官修说明，等级不因提醒改变', () => {
    const d = first((f) => f.zhi === '未');
    const j = judge('jiaqu', d, { bride: '子', groom: '午' });
    expect(has(j.cautions, '女方本命（属鼠）三杀')).toBe(true);
    expect(has(j.cautions, '官修《协纪辨方书》')).toBe(true);
    expect(has(j.ji, '三杀')).toBe(false);
  });
  it('R25 婚嫁：农历初一周堂值夫或值妇', () => {
    const d = first((f) => f.lunarDay === 1);
    expect(has(judge('jiaqu', d, { bride: '子', groom: '午' }).cautions, '周堂值')).toBe(true); // 第五轮 F-71：写明值夫还是值妇
  });
});
