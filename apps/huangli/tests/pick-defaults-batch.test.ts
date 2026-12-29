import { afterEach, expect, it, vi } from 'vitest';
import { EVENT_LIST } from '../src/domain/almanacShared';
import { pickDefaults, pickDefaultsFor } from '../src/services/pickArgs';

const today = '2026-12-22';
const jia = { birth: '1988-01-05', nvBirth: '1987-02-10', name: '甲', kids: [{ name: '乙', birth: '2026-12-10' }] };
afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); });

it('同一批宜忌只读一遍共同设置，仍按各事项记录的成员判定', () => {
  localStorage.setItem('huangli.who:甲:qiuyi', JSON.stringify('妻子'));
  localStorage.setItem('huangli.who:甲:kaoshi', JSON.stringify('self'));
  localStorage.setItem('huangli.fen', JSON.stringify('子'));
  const get = vi.spyOn(Storage.prototype, 'getItem');
  const defaults = pickDefaultsFor(jia, today);
  const results = EVENT_LIST.map(e => defaults(e.id));
  for (const name of ['couple', 'place', 'fen', 'wang']) {
    expect(get.mock.calls.filter(([key]) => key === 'huangli.' + name)).toHaveLength(1);
  }
  expect(defaults('qiuyi').whoIdx).not.toBe(defaults('kaoshi').whoIdx);
  expect(results).toEqual(EVENT_LIST.map(e => pickDefaults(e.id, jia, today)));
});

it('更改新人后下一批使用新资料，之前的结果不被覆盖', () => {
  localStorage.setItem('huangli.couple', JSON.stringify({ bride: '申', groom: '子' }));
  const first = pickDefaultsFor({}, today);
  localStorage.setItem('huangli.couple', JSON.stringify({ bride: '午', groom: '未' }));
  expect(pickDefaultsFor({}, today)('jiaqu').couple?.bride).toBe('午');
  expect(first('jiaqu').couple?.bride).toBe('申');
});

it('隐私模式禁止存储仍可打开日历', () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
  const defaults = pickDefaultsFor({}, today);
  expect(defaults('jiaqu').couple).toBeFalsy();
  expect(() => defaults('banjia')).not.toThrow();
});
