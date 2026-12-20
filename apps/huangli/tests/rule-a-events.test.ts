import { zongheOf } from '../server/zonghe';
/**
 * yuxiaji-compat@1.3.0 新增 10 个入口（docs/rules/ZHENGLI.md 第三节 A 级，规则记录 docs/rules/R-YXJ-A10-001.md）。
 * 每个入口至少一个正例与一个反例；日期均为实算（2027 年）。
 */
import { leafOf } from '../server/almanac';
import { dayFacts, judge } from '../server/yuxiaji';

const has = (xs: string[], s: string) => xs.some((x) => x.includes(s));

describe('订婚定亲（纳婿定亲吉日）', () => {
  it('表内为吉，表外为忌', () => {
    expect(judge('dinghun', '2027-01-07').reasons).toContain('丙戌日在《纳婿定亲吉日》之列');
    expect(judge('dinghun', '2027-01-07').level).not.toBe('忌');
    expect(has(judge('dinghun', '2027-01-08').ji, '丁亥日不在《纳婿定亲吉日》之列')).toBe(true);
  });
});

describe('上梁（上梁吉日、定磉宜忌、上梁忌七星）', () => {
  it('正例 2027-01-05 甲申上吉；反例 2027-04-01 角宿', () => {
    expect(judge('shangliang', '2027-01-05').level).toBe('上吉');
    const j = judge('shangliang', '2027-04-01');
    expect(dayFacts('2027-04-01').xiu).toBe('角');
    expect(has(j.ji, '上梁忌二十八宿中七星')).toBe(true);
    expect(has(j.cautions, '宅主属龙者不用')).toBe(true);
  });
  it('1.4.0：原文「乙己」认作「乙巳」，乙巳日在表内', () => {
    expect(dayFacts('2027-01-26').ganzhi).toBe('乙巳');
    expect(judge('shangliang', '2027-01-26').reasons).toContain('乙巳日在《上梁吉日》之列');
  });
});

describe('修造起房（起造吉日、大偷修日）', () => {
  // 1.32.0（D-0028 Q52）：2027-02-06 是正月天贼日（辰），修造补忌天贼后不再上吉；改用同月的大偷修日 2027-02-11（辛酉）
  it('大偷修日为上吉', () => {
    const j = judge('xiuzao', '2027-02-11');
    expect(dayFacts('2027-02-11').ganzhi).toBe('辛酉');
    expect(has(j.reasons, '大偷修日')).toBe(true);
    expect(j.level).toBe('上吉');
  });
});

describe('安灶（作灶吉日）', () => {
  it('表内且合逐月宜支为上吉；只合逐月宜支为吉；丙日忌', () => {
    expect(judge('anzao', '2027-01-05').level).toBe('上吉');
    const j = judge('anzao', '2027-01-20');
    expect(j.reasons).toEqual(['十二月宜申、亥日']);
    expect(j.level).toBe('吉');
    expect(has(judge('anzao', '2027-01-07').ji, '丙不修灶')).toBe(true);
  });
});

describe('安门（门光星吉日，按农历大小月）', () => {
  it('大月初三、小月十三值门光星', () => {
    expect(dayFacts('2027-02-08').lunarMonthDays).toBe(30);
    expect(judge('anmen', '2027-02-08').reasons).toContain('大月初三，值门光星');
    expect(has(judge('anmen', '2027-02-08').cautions, '春不作东门')).toBe(true);
    expect(dayFacts('2027-01-20').lunarMonthDays).toBe(29);
    expect(judge('anmen', '2027-01-20').reasons).toContain('小月十三，值门光星');
  });
  it('小月不收初三', () => {
    const f = dayFacts('2027-01-10');
    expect([f.lunarMonthDays, f.lunarDay]).toEqual([29, 3]);
    expect(has(judge('anmen', '2027-01-10').ji, '不在《门光星吉日》之列')).toBe(true);
  });
});

describe('祭灶（祈祀灶神吉日）', () => {
  it('六癸日上吉；寅日忌', () => {
    expect(judge('jizao', '2027-01-04').reasons).toContain('六癸日，祀灶所宜');
    expect(judge('jizao', '2027-01-04').level).toBe('上吉');
    expect(dayFacts('2027-01-23').zhi).toBe('寅');
    expect(has(judge('jizao', '2027-01-23').ji, '寅不祭祀')).toBe(true);
  });
});

describe('求医就诊（求医治病吉日）', () => {
  it('执、除、成、开日为吉（民俗参考声明在页顶，不挂每天）；满日不合', () => {
    const j = judge('qiuyi', '2027-01-02');
    expect(j.reasons).toContain('执日，《求医治病吉日》所宜');
    // 2026-12-18：民俗参考、看医生的话在页顶说一次，不再挂在每天的留意里
    expect(has(j.cautions, '只作民俗参考')).toBe(false);
    expect(has(judge('qiuyi', '2027-03-02').ji, '亦非执、除、成、开日')).toBe(true);
  });
  it('撕页不因「不合」而列为忌（1.37.0 起只看合看：凶且两部以上书说忌才进忌栏）', () => {
    const z = zongheOf('2027-03-02', 'qiuyi', judge('qiuyi', '2027-03-02').level);
    expect(leafOf('2027-03-02').ji.includes('求医就诊')).toBe(z.tier === '大凶' || (z.tier === '凶' && z.no.length >= 2));
  });
});

describe('理发剃头（小儿剃头吉日，按农历日）', () => {
  it('初七大吉为上吉；丁日忌', () => {
    expect(judge('titou', '2027-02-12').reasons[0]).toBe('农历初七剃头：大吉');
    expect(judge('titou', '2027-02-12').level).toBe('上吉');
    expect(has(judge('titou', '2027-01-08').ji, '忌丁火日')).toBe(true);
  });
});

describe('安葬（安葬吉日、殡葬忌七星）', () => {
  it('大葬日上吉；收日为忌；天贼（通书排法，十一月在午）；附冲亡人孝子提醒', () => {
    expect(judge('anzang', '2027-01-05').reasons[0]).toBe('甲申日为大葬日，上吉');
    const j = judge('anzang', '2027-03-10');
    expect(has(j.ji, '收日')).toBe(true);
    expect(has(judge('anzang', '2027-01-03').ji, '天贼日')).toBe(true);
    expect(has(j.cautions, '过世的人属马的降一等，属马的孝子只提醒')).toBe(true);
    expect(has(j.cautions, '讲究的人家可以再请师傅看')).toBe(true); // 第六轮 F-75
  });
});

describe('除灵（除灵罢服吉日）', () => {
  it('表内为吉', () => {
    expect(judge('chuling', '2027-01-05').reasons[0]).toBe('甲申日在《除灵罢服吉日》之列');
    expect(judge('chuling', '2027-01-05').level).toBe('上吉');
  });
});
