/** D-0021 第 23 点（F-44）：婚嫁、订婚只知道一方生肖时只按这一方算，并写明（规则集 1.25.0，R-YXJ-1O0-001 补节）。 */
import { describe, expect, it } from 'vitest';
import { answerMember, answerTeaser, eventMonth } from '../server/almanac';
import { shichenOf } from '../server/shichen';
import { coupleChecks, dayFacts, judgeMarriage } from '../server/yuxiaji';

const daysOf = (m: string) => Array.from({ length: 31 }, (_, i) => `${m}-${String(i + 1).padStart(2, '0')}`).filter((d) => dayFacts(d).date === d);
const dayWith = (m: string, zhi: string) => daysOf(m).find((d) => dayFacts(d).zhi === zhi)!;
const BRIDE_ONLY = /当梁|勾绞|行嫁|妨夫主|妨本身|妨翁姑|妨父母|这个月|新娘|女方/;
const GROOM_SIDE = /冲新郎|刑新郎|害新郎|新郎的生肖相害|新郎不宜娶亲|太岁冲新郎|男方/;

describe('只知道男方（属鼠）', () => {
  const c = { groom: '子' };
  it('冲新郎的午日照样不宜；按女方查的一条都不算，并写明', () => {
    const wu = dayWith('2027-04', '午');
    expect(coupleChecks(dayFacts(wu), c).veto.join()).toContain('这天冲新郎的生肖（属鼠）');
    for (const d of daysOf('2027-04')) {
      const k = coupleChecks(dayFacts(d), c);
      expect([...k.veto, ...k.minor].join()).not.toMatch(BRIDE_ONLY);
      const j = judgeMarriage(dayFacts(d), c);
      expect(j.monthClass).toBe('');
      expect(j.ji.join()).not.toMatch(/当梁|勾绞|妨夫主|妨本身/);
      expect(j.cautions[0]).toMatch(/^只按新郎（属鼠）一方算：不知道新娘的生肖，按女方生肖查的行嫁月.*当梁、勾绞/);
    }
  });
  it('反例：填了女方（属兔）就照查行嫁月、当梁', () => {
    const two = { bride: '卯', groom: '子' };
    const js = daysOf('2027-04').map((d) => judgeMarriage(dayFacts(d), two));
    expect(js.every((j) => j.monthClass !== '')).toBe(true);
    expect(js.some((j) => j.ji.some((x) => x.startsWith('女命当梁日')))).toBe(true);
    expect(js[0].cautions.some((x) => x.startsWith('只按'))).toBe(false);
  });
  it('男方婚凶年（未年忌属鼠新郎）照算（1.40.0 D-0035 起只提醒）', () => {
    expect(coupleChecks(dayFacts('2027-04-15'), c).tips.join()).toContain('属鼠的新郎不宜娶亲');
  });
  it('接口收一方；两方都没有仍要生肖', () => {
    const r = answerMember({ kind: 'event', month: '2027-04', event: 'jiaqu', couple: { groom: '子' } });
    expect(r.status).toBe(200);
    const wu = (r.body as ReturnType<typeof eventMonth>).days.find((d) => d.date === dayWith('2027-04', '午'))!;
    expect(['凶', '大凶']).toContain(wu.zonghe!.tier);
    expect(answerMember({ kind: 'event', month: '2027-04', event: 'jiaqu', couple: { bride: '', groom: '子' } }).status).toBe(200);
    expect(answerMember({ kind: 'event', month: '2027-04', event: 'jiaqu', couple: {} }).status).toBe(400);
    expect(answerMember({ kind: 'event', month: '2027-04', event: 'jiaqu', couple: { groom: '鼠' } }).status).toBe(400);
    expect(answerMember({ kind: 'event', month: '2027-04', event: 'jiaqu' }).body).toEqual({ error: 'couple' });
    const now = new Date('2027-04-02T00:00:00Z');
    const get = (q: Record<string, string>) => (k: string) => q[k] ?? null;
    expect(answerTeaser(get({ m: '2027-04', e: 'jiaqu', g: '子' }), now).status).toBe(200);
    expect(answerTeaser(get({ m: '2027-04', e: 'jiaqu' }), now).status).toBe(400);
  });
  it('时辰只看新郎：午时冲新郎最多算凶，注语写明只按新郎', () => {
    const s = shichenOf('2027-04-15', 'jiaqu', undefined, c);
    const wu = s.hours[6];
    expect(wu.bad.join()).toContain('午时冲新郎的生肖');
    expect(['凶', '大凶']).toContain(wu.verdict);
    expect(s.hours.flatMap((h) => h.bad).join()).not.toContain('新娘');
    expect(s.note).toContain('不知道新娘的生肖，只按新郎看');
  });
  it('订婚定亲也只按男方看冲、刑', () => {
    const wu = eventMonth('2027-04', 'dinghun', c).days.find((d) => d.date === dayWith('2027-04', '午'))!;
    expect(wu.zonghe!.why.join()).toContain('冲新郎');
    expect(['凶', '大凶']).toContain(wu.zonghe!.tier);
  });
});

describe('只知道女方（属鸡）', () => {
  const c = { bride: '酉' };
  it('冲新娘的卯日不宜；行嫁月（辰月妨夫主）照查；男方的几条都不算，并写明', () => {
    const mao = dayWith('2027-04', '卯');
    expect(coupleChecks(dayFacts(mao), c).veto.join()).toContain('这天冲新娘的生肖（属鸡）');
    // 2027-04-15 在辰月（三月）：属鸡女命妨夫主，这是按女方查的，照降
    expect(coupleChecks(dayFacts('2027-04-15'), c).minor.join()).toContain('对新郎不利');
    for (const d of [...daysOf('2027-04'), ...daysOf('2026-06')]) {
      const k = coupleChecks(dayFacts(d), c);
      expect([...k.veto, ...k.minor, ...k.tips].join()).not.toMatch(GROOM_SIDE);
      const j = judgeMarriage(dayFacts(d), c);
      expect(j.ji.join()).not.toContain('男方');
      expect(j.cautions[0]).toMatch(/^只按新娘（属鸡）一方算：不知道新郎的生肖，男方婚凶年，以及冲、刑、害新郎的日子都没有算/);
    }
  });
  it('反例：填了男方（属鼠）就照查男方婚凶年、太岁冲新郎', () => {
    expect(coupleChecks(dayFacts('2027-04-15'), { bride: '酉', groom: '子' }).tips.join()).toContain('属鼠的新郎不宜娶亲'); // 1.40.0 起在 tips
    expect(coupleChecks(dayFacts('2026-06-15'), { bride: '酉', groom: '子' }).tips.join()).toContain('太岁冲新郎');
  });
  it('时辰只看新娘', () => {
    const s = shichenOf('2027-04-15', 'jiaqu', undefined, c);
    expect(s.hours[3].bad.join()).toContain('卯时冲新娘的生肖');
    expect(s.hours.flatMap((h) => h.bad).join()).not.toContain('新郎');
    expect(s.note).toContain('不知道新郎的生肖，只按新娘看');
  });
});
