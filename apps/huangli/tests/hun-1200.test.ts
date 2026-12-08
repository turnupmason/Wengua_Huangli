/** 1.20.0 婚嫁看新人（D-0018，R-YXJ-1J0-001）：试用里发现的两例。 */
import { eventMonth } from '../server/almanac';
import { coupleChecks, dayFacts } from '../server/yuxiaji';

it('刑新郎生肖：女寅男子，2027-05-24 癸卯（子卯相刑）不再是上吉', () => {
  const d = eventMonth('2027-05', 'jiaqu', { bride: '寅', groom: '子' }).days.find((x) => x.date === '2027-05-24')!;
  expect(['凶', '大凶']).toContain(d.zonghe!.tier);
  expect(d.zonghe!.why.join()).toContain('这天刑新郎的生肖（属鼠）');
});
it('婚凶年与合婚同口径：属虎新郎忌未（羊）年，2027-02-21 由上吉降为次吉', () => {
  const d = eventMonth('2027-02', 'jiaqu', { bride: '卯', groom: '寅' }).days.find((x) => x.date === '2027-02-21')!;
  expect(d.zonghe!.tier).toBe('次吉');
  expect(coupleChecks(dayFacts('2027-02-21'), { bride: '卯', groom: '寅' }).minor.join()).toContain('属虎的新郎不宜娶亲');
});
it('自刑不算：属午新人逢午日不因「自刑」否决', () => {
  const wu = Array.from({ length: 31 }, (_, i) => `2027-03-${String(i + 1).padStart(2, '0')}`).find((d) => dayFacts(d).zhi === '午')!;
  expect(coupleChecks(dayFacts(wu), { bride: '辰', groom: '午' }).veto.some((x) => x.includes('刑新郎'))).toBe(false);
  expect(coupleChecks(dayFacts(wu), { bride: '辰', groom: '子' }).veto.join()).toContain('冲新郎');
});
