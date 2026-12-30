import { expect, it } from 'vitest';
import { sameErrand } from '../src/domain/after';
import { openOf } from '../src/ui/pickedBits';
import type { Coming } from '../src/services/picked';

const day = (name: string, date: string) => ({ key: date, name, date, sang: false, hash: '', event: 'kaoshi' }) as Coming;
it('面试和考试各记各的，挑面试不把六级算成已定（盲审五 w55f-1、2）', () => {
  const xs = [day('英语六级考试', '2027-01-16'), day('某某公司面试', '2027-01-06')], names = (w?: string) => openOf('kaoshi', false, xs, w).map((x) => x.name);
  expect(names('面试')).toEqual(['某某公司面试']);
  expect(names('考试')).toEqual(['英语六级考试']);
  expect(names('')).toHaveLength(2);
  expect(sameErrand('高数考试', '英语六级考试')).toBe(true);
});
