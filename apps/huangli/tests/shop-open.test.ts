import { expect, it } from 'vitest';
import { shopOpen, teaserOf } from '../server/almanac';
import { judged } from '../server/zeriMonth';
// 第三十轮盲审 m10：理发先推 1月11日，只有 7–9 点能用，店还没开门；3月先推的那天逢伏断日，同月 15日一样好
it('要去店里办的事，同一等里先推店开着、没有伏断的那天', () => {
  const lead = (m: string) => teaserOf(m, 'titou', undefined, m === '2027-01' ? '2027-01-02' : null, undefined, undefined, false, undefined, undefined, 'month').lead?.date;
  expect(lead('2027-01')).toBe('2027-01-15');
  expect(lead('2027-03')).toBe('2027-03-15');
  expect(shopOpen(judged('titou', '2027-01-11'), 'titou')).toBe(false);
});
