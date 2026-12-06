/**
 * yuxiaji-compat@1.9.0 新增 41 个入口（创始人「确定入口如果有新的就加新的」；规则记录 docs/rules/R-YXJ-C41-001.md）。
 * 均据《玉匣记》本篇；日期为实算（2027 年）。
 */
import { dayFacts, judge } from '../server/yuxiaji';
import { EVENT_LIST, EVENT_GROUPS, type EventId } from '../src/domain/almanacShared';

const has = (xs: string[], s: string) => xs.some((x) => x.includes(s));
const days2027 = Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10));
const NEW = EVENT_LIST.slice(40, 81).map((e) => e.id);

describe('41 个新入口', () => {
  it('数量与分组', () => {
    expect(NEW).toHaveLength(41);
    for (const id of NEW) expect(EVENT_GROUPS.slice(1).some((g) => g.ids.includes(id)), id).toBe(true);
  });
  for (const id of NEW)
    it(`${id}：2027 年既有可用日，也有忌日`, () => {
      const lv = days2027.map((d) => judge(id, d).level);
      expect(lv.some((l) => l !== '忌')).toBe(true);
      expect(lv.some((l) => l === '忌')).toBe(true);
    });
});

describe('正例与反例', () => {
  const cases: [EventId, string, string][] = [
    ['shuzhu', '2027-01-02', '辛巳日在《竖柱吉日》之列'],
    ['zhuqiang', '2027-01-04', '伏断日（未日张宿），筑墙所宜'],
    ['jiama', '2027-01-05', '甲申日在《起工架马吉日》之列'],
    ['dingsang', '2027-01-05', '甲申日在《定磉扇架吉日》之列'],
    ['anji', '2027-01-02', '辛巳日在《安机经络吉日》之列'],
    ['hejiang', '2027-01-17', '丙申日在《合酱吉日》之列'],
    ['shoumu', '2027-01-07', '傍四废日（丙日），合寿木所宜'],
    ['kaiguang', '2027-01-10', '房宿值日，夏冬用房虚昴星（太阳）'],
    ['pochou', '2027-01-05', '甲申日在《逐月斩草破土吉日》之列'],
    ['yangcan', '2027-01-01', '庚辰日在《出蚕吉日》之列'],
  ];
  for (const [id, d, r] of cases) it(`${id} ${d}`, () => expect(judge(id, d).reasons).toContain(r));
  it('破土：重丧日忌（2027-03-27 乙巳，卯月）', () => expect(has(judge('pochou', '2027-03-27').ji, '重丧日')).toBe(true));
  it('穿耳：每月十五日忌', () => {
    const d = days2027.find((x) => dayFacts(x).lunarDay === 15)!;
    expect(has(judge('chuaner', d).ji, '每月十五日')).toBe(true);
  });
  it('上书：2027 年有反支日', () => expect(days2027.some((d) => has(judge('shangshu', d).ji, '反支日'))).toBe(true));
  it('盖屋：原文「乙癸」不成立未收；午日彭祖忌', () => {
    const d = days2027.find((x) => dayFacts(x).zhi === '午')!;
    expect(has(judge('gaiwu', d).ji, '午不苫盖')).toBe(true);
  });
  it('买猪：破群日忌', () => {
    const d = days2027.find((x) => dayFacts(x).ganzhi === '甲寅')!;
    expect(has(judge('maizhu', d).ji, '破群日')).toBe(true);
  });
});
