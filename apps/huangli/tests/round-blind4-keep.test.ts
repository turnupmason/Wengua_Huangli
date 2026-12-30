/** 盲审四 v22f：记过又全删了的，不算这台设备上还有东西。 */
import { beforeEach, expect, it } from 'vitest';
import { hasMine, mineLines } from '../src/services/keep';

beforeEach(() => localStorage.clear());
it('人情账删光了：没有东西可存，也不写「其他记下的」', () => {
  localStorage.setItem('huangli.gifts.v1', '{}'); localStorage.setItem('huangli.hush.v1', '[]');
  expect(hasMine()).toBe(false); expect(mineLines()).toEqual([]);
});

it('住在 ICU 的：说听医生的，不举「结婚」的例子，也不叫人「先去医院」（v10f-7）', async () => {
  const { searchEvents } = await import('../src/domain/eventSearch');
  for (const q of ['ICU', '重症监护', '进ICU了']) expect(searchEvents(q).none, q).toMatch(/^人在医院，听医生的/);
});
