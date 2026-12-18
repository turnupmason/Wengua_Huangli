/**
 * 规则集 1.38.0（R-YXJ-2B0-001，创始人 2026-12-17「没改的全部按照专业黄历给我改好」）：
 * 选日子逐页通读查出的 16 处「结论和页面上古书说法对不上」，各条正反、边界例。不填「我家」。
 */
import { eventMonth } from '../server/almanac';
import { duizhaoOf } from '../server/duizhao';
import { shichenOf } from '../server/shichen';
import { dayFacts, judge } from '../server/yuxiaji';
import { RULESET } from '../src/domain/almanacShared';
import { evFlawed } from '../src/domain/hourSay';

type Ev = Parameters<typeof eventMonth>[1];
const day = (ev: Ev, d: string) => eventMonth(d.slice(0, 7), ev).days.find((x) => x.date === d)!;
const notes = (ev: Ev, d: string) => judge(ev, d).cautions;
const hour = (d: string, ev: Ev, z: string) => shichenOf(d, ev).hours.find((h) => h.zhi === z)!;
afterEach(() => new Promise((r) => setTimeout(r)));

it('规则集版本 1.38.0 起', () => expect(RULESET.version >= '1.38.0').toBe(true));

describe('第 1 条 乘船：江河离、河伯死按日提醒', () => {
  it('壬午日不再说「这天是江河离、河伯死日」', () => expect(notes('xingchuan', '2027-03-04').join()).not.toMatch(/江河离|河伯死/));
  it('庚辰日说河伯死', () => expect(notes('xingchuan', '2027-03-02').join()).toContain('河伯死日'));
});

describe('第 3 条 斩草破土：殡葬七宿（鬼宿除外）记《玉匣记》忌', () => {
  it('2027-03-04 壬午角宿：《玉匣记》改说忌，不再上吉', () => {
    expect(judge('pochou', '2027-03-04').level).toBe('忌');
    expect(day('pochou', '2027-03-04').zonghe!.tier).not.toBe('上吉');
  });
  it('吉宿照旧不忌', () => {
    const d = Array.from({ length: 60 }, (_, i) => `2027-04-${String((i % 30) + 1).padStart(2, '0')}`).find((x) => '房尾斗室壁胃毕鬼张轸'.includes(dayFacts(x).xiu))!;
    expect(judge('pochou', d).ji.some((x) => x.includes('七宿之一'))).toBe(false);
  });
});

describe('第 5 条 下秧等：田痕日降一等', () => {
  it('2027-03-29（二月廿二，大月）说田痕降一等', () => expect(day('xiayang', '2027-03-29').zonghe!.why.join()).toMatch(/田痕日.*降一等/));
  it('2027-03-27（二月二十）不是田痕', () => expect(day('xiayang', '2027-03-27').zonghe!.why.join()).not.toContain('田痕'));
});

describe('第 6 条 泥壁：《协纪》「修饰垣墙」记票', () => {
  it('2027-03-15 癸巳（土符）协纪说忌', () => expect(duizhaoOf('2027-03-15', 'nibi').books.find((b) => b.id === 'xieji')!.verdict).toBe('忌'));
});

describe('第 8 条 入殓：大殓吉时至少次吉', () => {
  it('2027-03-01 己卯巳时：凶→次吉', () => expect(hour('2027-03-01', 'rulian', '巳').verdict).toBe('次吉'));
  it('同日申时冲月建，仍凶', () => expect(['凶', '大凶']).toContain(hour('2027-03-01', 'rulian', '申').verdict));
  it('别的事巳时不受影响', () => expect(hour('2027-03-01', 'anzang', '巳').good.join()).not.toContain('大殓吉时'));
});

describe('第 9 条 十恶大败：不再挂「凶日之煞，诸事不宜」', () => {
  it('2027-03-09 丁亥午时', () => {
    const h = hour('2027-03-09', 'ruxue', '午');
    expect(h.ref.join()).not.toContain('凶日之煞');
    expect(h.ref.join()).toContain('此说无谓');
  });
});

describe('第 10 条 择时断例点名本事所忌的时辰不进推荐', () => {
  it('安灶玉堂时', () => {
    const h = shichenOf('2027-03-11', 'anzao').hours.find((x) => x.bad.some((b) => b.startsWith('玉堂时不利泥灶')));
    expect(h && evFlawed(h)).toBe(true);
  });
});

describe('第 11 条 河魁：不再说「虽有吉星也宜回避」', () => {
  it('安碓 2027-03-29 戌时', () => expect([...hour('2027-03-29', 'andui', '戌').bad, ...hour('2027-03-29', 'andui', '戌').notes].join()).not.toContain('虽有吉星也宜回避'));
});

describe('第 2 条 上梁、竖柱逢岁破降一等', () => {
  it('2027-03-11 己丑（丑冲未年）说冲太岁降一等', () => expect(day('shangliang', '2027-03-11').zonghe!.why.join()).toMatch(/冲今年太岁.*降一等/));
  it('2027-03-12 庚寅不冲', () => expect(day('shangliang', '2027-03-12').zonghe!.why.join()).not.toMatch(/冲今年太岁/));
});

describe('第 13 条 伏断当所宜的事不挂「伏断日难成」', () => {
  it('灭白蚁 2027-03-29 暗金伏断', () => expect(day('chuchong', '2027-03-29').zonghe!.why.join()).not.toContain('（伏断）'));
  it('灭白蚁 2027-03-04 只是俗伏断，照旧提醒', () => expect(day('chuchong', '2027-03-04').zonghe!.why.join()).toContain('（伏断）'));
});

describe('第 16 条 整年坐向提醒、排法两说不当说忌叠加', async () => {
  const { tipKind } = await import('../src/domain/almanacShared');
  it('不动工只提醒：今年五黄……', () => expect(tipKind('不动工只提醒：今年五黄飞到房子坐向（子山，坎宫）')).toBe(null));
  it('两说：贵人', () => expect(tipKind('两说：庚年生的人的贵人，这里照《协纪》《六壬大全》取丑、未；另有书取寅、午，只提醒')).toBe('S'));
  it('真说忌的照旧', () => expect(tipKind('这天是罪至日：打官司原文说忌，只提醒')).toBe('J'));
});
