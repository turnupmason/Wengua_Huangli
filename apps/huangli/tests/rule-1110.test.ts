/**
 * yuxiaji-compat@1.11.0（ZHENGLI 11.1、11.2，创始人「按建议执行」；规则记录 docs/rules/R-YXJ-1B0-001.md）。
 */
import { dayFacts, judge } from '../server/yuxiaji';
import { b050Of } from '../server/b050';

const has = (xs: string[], s: string) => xs.some((x) => x.includes(s));
const days = (y: number) => Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(y, 0, 1 + i)).toISOString().slice(0, 10));
const find = (pred: (d: string) => boolean, y = 2027) => days(y).find(pred)!;

describe('D 改判定', () => {
  it('D2 栽种收己亥', () => expect(judge('zaizhong', find((d) => dayFacts(d).ganzhi === '己亥' && dayFacts(d).gan !== '乙')).level).not.toBe('忌'));
  it('D1 开池塘死气日为忌', () => {
    const d = find((x) => judge('kaitang', x).ji.some((j) => j.startsWith('死气日')));
    expect(judge('kaitang', d).level).toBe('忌');
  });
  it('D5 乘船危日为忌', () => expect(judge('xingchuan', find((d) => dayFacts(d).jianchu === '危')).level).toBe('忌'));
  it('D3 动土天转地转为忌', () => {
    const d = find((x) => /^(天转|地转)日/.test(judge('dongtu', x).ji.join('|')) || judge('dongtu', x).ji.some((j) => /^(天转|地转)日/.test(j)));
    expect(judge('dongtu', d).level).toBe('忌');
  });
});

describe('N 只提醒', () => {
  it('D4 出行往亡只提醒', () => {
    const d = find((x) => has(judge('chuxing', x).cautions, '往亡日'));
    expect(has(judge('chuxing', d).ji, '往亡')).toBe(false);
  });
  it('N3 红纱只在季月丑日', () => {
    // 1.31.0（D-0027 第 1 条）：红纱改照《剋择讲义》嫁娶表（「季月丑日方忌」）降一等，从婚嫁专项提醒移到综合等级；只季月丑日这一点不变
    for (const d of days(2027)) {
      const f = dayFacts(d);
      expect(has(b050Of('jiaqu', f).down, '红纱'), d).toBe(f.monthNo % 3 === 0 && f.zhi === '丑');
    }
  });
  it('N1 除白蚁说明：火之死绝', () => expect(has(judge('chuchong', find((d) => dayFacts(d).zhi === '酉')).reasons, '火之死绝')).toBe(true));
});
