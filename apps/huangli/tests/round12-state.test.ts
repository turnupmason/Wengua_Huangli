// @vitest-environment jsdom
/** 一件事到哪一步：已定、刚办完、又到时候了（30 天验收 r02-1、L03-4、r10-5、r16-7）。日子虚构。 */
import { beforeEach, expect, it } from 'vitest';
import { eventState, setAnswer } from '../src/services/homeLine';
import { addPicked } from '../src/services/picked';

beforeEach(() => localStorage.clear());
it('理发：定了、刚剪完、隔了一个月', () => {
  expect(eventState('titou', '2026-12-22')).toEqual({ next: undefined, last: undefined, name: undefined, rest: false, due: false });
  addPicked('titou', '2026-12-27');
  expect(eventState('titou', '2026-12-22')).toMatchObject({ next: '2026-12-27', rest: false, due: false });
  expect(eventState('titou', '2026-12-27').next).toBe('2026-12-27'); // 当天还没过
  expect(eventState('titou', '2026-12-29')).toMatchObject({ last: '2026-12-27', rest: true, due: false });
  expect(eventState('titou', '2027-01-21')).toMatchObject({ last: '2026-12-27', rest: false, due: true });
});
it('搬家办完不再推；改期没办成的不算办过', () => {
  addPicked('banjia', '2027-01-01');
  expect(eventState('banjia', '2027-01-20').rest).toBe(true);
  setAnswer({ name: '搬家', date: '2027-01-01' }, 'moved');
  expect(eventState('banjia', '2027-01-20')).toMatchObject({ last: undefined, rest: false });
});
