import { keepsSelection, selectionForMonth, shiftMonth } from '../src/domain/selection';
import { parseRoute, pickHash } from '../src/ui/App';
import { eventMonth } from '../server/almanac';

describe('跨月详情错位（月历、列表、详情、分享指向同一天）', () => {
  it('切月后选中新月第一个候选日（跨年）', () => {
    const jan = eventMonth('2027-01', 'banjia').days.filter((d) => d.level !== '忌').map((d) => d.date);
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2027-01', -1)).toBe('2026-12');
    expect(keepsSelection('2026-12-18', '2027-01')).toBe(false);
    expect(selectionForMonth('2027-01', { marking: true, candidates: jan, today: '2026-12-06' })).toBe(jan[0]);
    expect(jan[0]).toBe('2027-01-13');
  });
  it('无候选时清空，不留旧日', () => {
    expect(selectionForMonth('2027-03', { marking: true, candidates: [], today: '2026-12-06' })).toBeNull();
    // 候选数组里混入别月日期也不取
    expect(selectionForMonth('2027-03', { marking: true, candidates: ['2027-04-02'], today: '2026-12-06' })).toBeNull();
  });
  it('只看黄历：含今天的月选今天，否则选一日', () => {
    expect(selectionForMonth('2026-12', { marking: false, candidates: [], today: '2026-12-06' })).toBe('2026-12-06');
    expect(selectionForMonth('2027-02', { marking: false, candidates: [], today: '2026-12-06' })).toBe('2027-02-01');
  });
  it('链接可分享：地址与选中状态互相还原', () => {
    const r = { event: 'jiaqu' as const, month: '2027-03', date: '2027-03-10', bride: '子', groom: '寅' };
    const back = parseRoute(pickHash(r), '2026-12-06');
    expect(back).toEqual({ page: 'pick', pick: r });
    // 日期不属于该月时不采用
    expect(parseRoute('#/pick?e=banjia&m=2027-01&d=2026-12-18', '2026-12-06')).toMatchObject({ pick: { month: '2027-01', date: null } });
    expect(parseRoute('#/pick?e=hack', '2026-12-06')).toMatchObject({ pick: { event: 'all', month: '2026-12' } });
  });
  it('选中的店铺进网址，打开还原（第三轮 B-21）', () => {
    const r = { event: 'kaiye' as const, month: '2027-03', date: null, bride: '', groom: '', place: '南山咖啡店' };
    expect(pickHash(r)).toContain('p=');
    expect(parseRoute(pickHash(r), '2026-12-06')).toEqual({ page: 'pick', pick: r });
    expect(parseRoute('#/pick?e=kaiye&m=2027-03', '2026-12-06')).not.toHaveProperty('pick.place');
  });
  it('越界的月份、日期回到本月并带上原值，好提示一声（第三轮 M-06）', () => {
    expect(parseRoute('#/pick?e=banjia&m=2100-01', '2026-12-06')).toMatchObject({ bad: '2100-01', pick: { month: '2026-12' } });
    expect(parseRoute('#/pick?d=2026-02-30', '2026-12-06')).toMatchObject({ bad: '2026-02-30' });
    expect(parseRoute('#/pick?e=banjia&m=2027-01', '2026-12-06')).not.toHaveProperty('bad');
  });
});
