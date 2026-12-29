/**
 * 1.40.1（D-0036 追加，R-YXJ-2D0-010；创始人 2026-12-19）：一个人（单身女性，zhu.one）安床，时辰也不按六十女排（和日子一致）。
 * 正反例与计数；不填「我家」的基线逐日与 1.40.0 相同（tests/baseline.test.ts 比 1.40.1 基线，另在这里和 1.40.0 基线逐项比）。
 */
import { eventMonth } from '../server/almanac';
import { shichenOf } from '../server/shichen';
import { RULESET, tierOf, type Zhu } from '../src/domain/almanacShared';
import b0 from './fixtures/baseline-yuxiaji-compat-1.40.0.json';
import b1 from './fixtures/baseline-yuxiaji-compat-1.40.1.json';

const day = (z: Zhu | undefined, d: string) => eventMonth(d.slice(0, 7), 'anchuang', undefined, z).days.find((x) => x.date === d)!;
const liu = (z: Zhu, d: string) => shichenOf(d, 'anchuang', z).hours.some((h) => [...h.bad, ...h.notes].some((x) => /女命|剋择讲义》六十女|埋儿杀/.test(x)));

it('规则集 1.40.1 起（1.41.0 D-0037 Q5 天嗣另记）', () => expect(RULESET.version >= '1.40.1').toBe(true));

describe('正例：单身女性安床时辰不看六十女，原来因此没有能用时辰的日子回到合看等级', () => {
  it('己丑女 2027-08-16：平 → 上吉；时辰不再说女命', () => {
    expect(tierOf(day({ gz: '己丑', nv: '己丑' }, '2027-08-16'))).toBe('平');
    expect(tierOf(day({ gz: '己丑', nv: '己丑', one: '1' }, '2027-08-16'))).toBe('上吉');
    expect(liu({ gz: '己丑', nv: '己丑' }, '2027-08-16')).toBe(true);
    expect(liu({ gz: '己丑', nv: '己丑', one: '1' }, '2027-08-16')).toBe(false);
  });
  it('其余样例：辛丑女同日、乙亥女 2025-01-02（平 → 次吉）', () => {
    expect(tierOf(day({ gz: '辛丑', nv: '辛丑', one: '1' }, '2027-08-16'))).toBe('上吉');
    expect(tierOf(day({ gz: '乙亥', nv: '乙亥', one: '1' }, '2025-01-02'))).toBe('次吉');
    expect(tierOf(day({ gz: '乙亥', nv: '乙亥' }, '2025-01-02'))).toBe('平');
  });
});

describe('反例', () => {
  it('夫妻同年同干支（不是一个人）：照看六十女，2027-08-16 仍是平', () => {
    expect(tierOf(day({ gz: '己丑', nv: '己丑' }, '2027-08-16'))).toBe('平');
    expect(liu({ gz: '己丑', nv: '己丑' }, '2027-08-16')).toBe(true);
  });
  it('一个人（男，nv 不填）本来没有女命，不受影响', () => {
    expect(tierOf(day({ gz: '己丑', one: '1' }, '2027-08-16'))).toBe(tierOf(day({ gz: '己丑' }, '2027-08-16')));
  });
  it('不填「我家」：基线 1.40.1 与 1.40.0 各事逐日等级相同（只换版本号）', () => {
    for (const k of ['events', 'jiaqu', 'zonghe', 'zongheJiaqu', 'leaves', 'cells', 'hours2026_12'] as const) expect(JSON.stringify(b1[k]), k).toBe(JSON.stringify(b0[k]));
    expect(b1.ruleset).toBe('yuxiaji-compat@1.40.1');
  });
});
