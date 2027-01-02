/** 1.43.0（R-YXJ-2G0-001，D-0050）：《臞仙》天宁、地宁、人宁为上吉（一票宜），天和、地和、人和为中吉（不算票）；原先两组录反。 */
import { expect, it } from 'vitest';
import { eventMonth } from '../server/almanac';
import { duizhaoOf, quxianLevel } from '../server/duizhao';
import { todayZiliao } from '../server/today-extra';
import { tierOf } from '../src/domain/almanacShared';
import { dayFacts } from '../server/yuxiaji';
import { bookVote } from '../src/domain/plain';

it('等次照成化刻本的序', () => {
  for (const g of ['天宁', '地宁', '人宁']) expect(quxianLevel(g)).toBe('上吉');
  for (const g of ['天和', '地和', '人和']) expect(quxianLevel(g)).toBe('中吉');
  for (const g of ['建', '破', '天罡', '河魁', '受死', '四废', '墓']) expect(quxianLevel(g)).toBe('凶');
});
it('计票、每部书怎么说、今日页三处同一说法', () => {
  for (const [date, grade, yes] of [['2027-04-17', '人宁（上吉）', true], ['2027-03-21', '天和（中吉）', false]] as const) {
    const b = duizhaoOf(date).books.find((x) => x.id === 'quxian')!;
    expect(b.grade).toBe(grade);
    expect(bookVote(b, [])).toBe(yes ? 'yes' : 'none');
    expect(eventMonth(date.slice(0, 7), 'banjia').days[+date.slice(8) - 1].zonghe!.yes.some((x) => x.startsWith('臞仙'))).toBe(yes);
    expect(todayZiliao(date).sections.find((s) => s.id === 'zhuyue')!.now).toContain(yes ? '上吉' : '中吉');
  }
});
it('作者说自己爱用的几天（季春之寅、季秋之申亥、季冬之寅亥），十二月丁亥以外都是上吉', () => {
  for (let t = Date.UTC(2027, 0, 1); t < Date.UTC(2029, 0, 1); t += 864e5) {
    const date = new Date(t).toISOString().slice(0, 10), d = dayFacts(date);
    if (!({ 3: '寅', 9: '申亥', 12: '寅亥' } as Record<number, string>)[d.monthNo]?.includes(d.zhi)) continue;
    const g = duizhaoOf(date).books.find((x) => x.id === 'quxian')!.grade!;
    expect(g, date).toMatch(d.monthNo === 12 && d.ganzhi === '丁亥' ? /中吉/ : /上吉|^(建|破|天罡|河魁|受死|四废|墓)/);
  }
});
it('2027-04-17 理发：二宜一忌，定平', () => expect(tierOf(eventMonth('2027-04', 'titou').days[16])).toBe('平'));
it('R-YXJ-2G0-002：土王用事后的巳、午日添母仓，平常的巳、午日不添，不重复', () => {
  const mu = (date: string) => duizhaoOf(date).books.filter((b) => /^(xieji|zhuji)$/.test(b.id)).map((b) => b.jishen.filter((x) => x === '母仓').length);
  expect(mu('2027-05-03')).toEqual([1, 1]);
  expect(mu('2027-05-15')).toEqual([0, 0]);
  for (let t = Date.UTC(2027, 0, 1); t < Date.UTC(2028, 0, 1); t += 864e5) expect(Math.max(...mu(new Date(t).toISOString().slice(0, 10)))).toBeLessThan(2);
});
