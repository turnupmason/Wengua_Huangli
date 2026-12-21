import { calStep, keepsSelection, selectionForMonth, shiftMonth, yearWindow } from '../src/domain/selection';
import { parseRoute, pickHash } from '../src/ui/App';
import { eventMonth } from '../server/almanac';

describe('日历无障碍（第三轮 L-10）', () => {
  it('翻月和返回用的地址保留周末筛选', () => {
    const r = parseRoute('#/pick?e=banjia&m=2028-02&d=2028-02-29&wk=1');
    if (r.page !== 'pick') throw new Error('选日地址未还原');
    expect(r.pick.weekend).toBe(true);
    expect(pickHash(r.pick)).toContain('wk=1');
    expect(pickHash({ ...r.pick, weekend: false })).not.toContain('wk=');
  });
  it('方向键：左右一天、上下一周', () => {
    expect([calStep('ArrowLeft'), calStep('ArrowRight'), calStep('ArrowUp'), calStep('ArrowDown'), calStep('Tab')]).toEqual([-1, 1, -7, 7, 0]);
  });
  it('年份下拉只列前后 10 年和两头，仍能到任何一年', () => {
    const w = yearWindow(2026, 1901, 2099);
    expect(w).toHaveLength(23);
    expect([w[0], w[1], w.at(-2), w.at(-1)]).toEqual([1901, 2016, 2036, 2099]);
    expect(yearWindow(1905, 1901, 2099).slice(0, 3)).toEqual([1901, 1902, 1903]);
    expect(yearWindow(2099, 1901, 2099).at(-1)).toBe(2099);
    expect(new Set(yearWindow(2095, 1901, 2099)).size).toBe(yearWindow(2095, 1901, 2099).length);
  });
});

describe('跨月详情错位（月历、列表、详情、分享指向同一天）', () => {
  it('切月后选中新月第一个候选日（跨年）', () => {
    const jan = eventMonth('2027-01', 'banjia').days.filter((d) => d.level !== '忌').map((d) => d.date);
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2027-01', -1)).toBe('2026-12');
    expect(keepsSelection('2026-12-18', '2027-01')).toBe(false);
    expect(selectionForMonth('2027-01', { marking: true, candidates: jan, today: '2026-12-06' })).toBe(jan[0]);
    expect(jan[0]).toBe('2027-01-13');
  });
  it('无候选时选这个月第一天（含今天选今天），不留旧日（复审 g2-48，创始人 2026-12-21）', () => {
    expect(selectionForMonth('2027-03', { marking: true, candidates: [], today: '2026-12-06' })).toBe('2027-03-01');
    expect(selectionForMonth('2026-12', { marking: true, candidates: [], today: '2026-12-06' })).toBe('2026-12-06');
    // 候选数组里混入别月日期也不取
    expect(selectionForMonth('2027-03', { marking: true, candidates: ['2027-04-02'], today: '2026-12-06' })).toBe('2027-03-01');
  });
  it('只看黄历：含今天的月选今天，否则选一日', () => {
    expect(selectionForMonth('2026-12', { marking: false, candidates: [], today: '2026-12-06' })).toBe('2026-12-06');
    expect(selectionForMonth('2027-02', { marking: false, candidates: [], today: '2026-12-06' })).toBe('2027-02-01');
  });
  it('支持范围的首月从 19 日开始，不默认读取 2 月 1 日', () => {
    const opts = { marking: false, candidates: [], today: '2026-12-06' };
    expect(selectionForMonth('1901-02', opts)).toBe('1901-02-19');
    expect(selectionForMonth('1901-02', { ...opts, today: '1901-02-20' })).toBe('1901-02-20');
    expect(selectionForMonth('1901-02', { ...opts, marking: true, candidates: ['1901-02-02', '1901-02-20'] })).toBe('1901-02-20');
  });
  it('坏日期保留有效月，跨月提示与无效日期分开，闰日正常还原', () => {
    expect(parseRoute('#/pick?m=2027-01&d=2027-02-30')).toMatchObject({ bad: '2027-02-30', pick: { month: '2027-01', date: null } });
    expect(parseRoute('#/pick?m=2027-02&d=2027-01-15')).toMatchObject({ outsideMonth: '2027-01-15', pick: { month: '2027-02', date: null } });
    expect(parseRoute('#/pick?m=2027-13&d=2028-02-29')).toMatchObject({ bad: '2027-13', pick: { month: '2028-02', date: '2028-02-29' } });
    expect(parseRoute('#/pick?d=2028-02-29')).not.toHaveProperty('outsideMonth');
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
