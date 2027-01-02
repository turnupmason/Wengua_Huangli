/** 第十轮修复 W 组：分享文字与分享图（p11-N1、p11-10、p12-6、p14-5、p38-N2、v12-B4）。 */
import { describe, expect, it } from 'vitest';
import { eventMonth } from '../server/almanac';
import type { Couple, Zhu } from '../src/domain/almanacShared';
import { heedFromCodes, sayYear } from '../src/domain/calendarShare';
import { taishenPlain } from '../src/domain/plain';
import { dayShareLines, shareText } from '../src/domain/share';
import { shareImageContent } from '../src/domain/shareImage';

describe('婚嫁分享不吓人、写明哪一年', () => {
  // p11、p38 的鼠新郎×牛新娘；另两对让太岁冲、羊刃都出现
  const pairs: Couple[] = [
    { bride: '丑', groom: '子', brideGz: '丁丑', groomGz: '丙子' },
    { bride: '丑', groom: '子', brideGz: '乙丑', groomGz: '甲子' },
    { bride: '未', groom: '午', brideGz: '辛未', groomGz: '庚午' },
  ] as Couple[];
  it('2027 年 1、5、9 月三对新人，文字、图上都没有男厄女产、婚凶年、「今年」，图上没有「另有 N 条」', () => {
    let slow = 0;
    for (const couple of pairs) for (const m of ['2027-01', '2027-05', '2027-09']) for (const j of eventMonth(m, 'jiaqu', couple).days) {
      const o = { date: j.date, eventLabel: '结婚', judged: j, ev: 'jiaqu' as const, couple, owners: {}, jiaWord: '新人' };
      const text = shareText(o);
      const img = shareImageContent(o).lines.join('\n');
      for (const t of [text, img]) expect(t, j.date).not.toMatch(/男厄|女产|婚凶年|「三杀」|今年/); // 羊刃日是压低等级的原因，照说（round6-fx E-26）
      expect(img, j.date).not.toMatch(/另有 ?\d+ ?条/);
      if (/2027年有老讲究说新人别急着结婚，在意的先问问长辈/.test(text)) slow += 1;
      for (const h of heedFromCodes(dayShareLines(o).heedCodes, couple)) expect(h).not.toMatch(/婚凶年|太岁冲/);
    }
    expect(slow).toBeGreaterThan(20);
  }, 60_000);
});

it('立春前算上一年；「今年（未年）」按那个字认', () => {
  expect(sayYear('今年逢坐三煞', '2027-01-15')).toBe('2026年逢坐三煞');
  expect(sayYear('今年（未年）、今年', '2027-02-04')).toBe('2027年（未年）、2027年');
  expect(sayYear('今年（未年）', '2027-02-03')).toBe('2027年（未年）');
});

it('v12-B4：安床分享点名是谁', () => {
  // 1.43.0 换例：6 月 30 日成了凶，不说相合；同月 6 日丙辰也是辰日、三合
  const day = eventMonth('2027-06', 'anchuang', undefined, { gz: '庚午', nv: '壬申' } as Zhu).days.find((d) => d.date === '2027-06-06')!;
  expect(shareText({ date: day.date, eventLabel: '安床', judged: day, ev: 'anchuang', owners: { 午: '你', 申: '小林' }, jiaWord: '我家' })).toContain('和小林的生肖三合');
});

it('p14-5：分享里的胎神说家里能不能动，不说石碓石磨', () => {
  const t = taishenPlain('这天在石碓（舂米的石臼）、石磨一带、屋外正南方；农历这个月在炉灶。家里没有孕妇不用管。', '这天');
  expect(t).toBe('这天胎神在屋外，家里照常收拾、打扫；这个月炉灶也别拆改、挪动');
});
