/**
 * yuxiaji-compat@1.5.0 新增 16 个入口（docs/rules/ZHENGLI.md 第三节 B 级，规则记录 docs/rules/R-YXJ-B16-001.md），
 * 以及「阴干＋已→巳」干支校正。日期均为实算（2027 年）。
 */
import { dayFacts, judge } from '../server/yuxiaji';

const has = (xs: string[], s: string) => xs.some((x) => x.includes(s));

describe('干支校正：阴干后的「已」为「巳」', () => {
  it('纳犬表「辛已」收为辛巳；大偷修日「丁已」收为丁巳', () => {
    expect(judge('naquan', '2027-01-02').reasons).toContain('辛巳日在《纳犬吉日》之列');
    expect(dayFacts('2027-10-05').ganzhi).toBe('丁巳');
    expect(judge('xiuzao', '2027-10-05').reasons).toContain('丁巳日为大偷修日（凶神朝天，修造大吉）');
  });
});

describe('正例', () => {
  const cases: [string, string, string][] = [
    ['guanji', '2027-01-07', '丙戌日在《冠筓吉日》之列'],
    ['fenjia', '2027-01-24', '癸卯日在《分家产吉日》之列'],
    ['jiechu', '2027-01-01', '庚辰日在《出财放债吉日》之列'],
    ['namao', '2027-01-27', '丙午日在《纳猫吉日》之列'],
    ['zaizhong', '2027-01-02', '辛巳日在《耕种吉日》之列'],
    ['maima', '2027-01-06', '乙酉日在《买马吉日》之列'],
    ['maoniu', '2027-01-04', '癸未日在《买牛吉日》之列'],
    ['xingchuan', '2027-01-06', '乙酉日在《行船吉日》之列'],
    ['xiuchu', '2027-01-05', '甲申日在《修作厨房吉日》之列'],
    ['cangku', '2027-01-11', '冬季造仓库吉日：庚寅'],
    ['zuoce', '2027-01-02', '辛巳为地哑日，百事吉'],
    ['chuanjing', '2027-01-05', '甲申日在《修井吉日》之列'],
    ['kaitang', '2027-01-05', '甲申日在《开凿池塘吉日》之列'],
    ['famu', '2027-01-05', '甲申日在《入山伐木吉日》之列'],
  ];
  for (const [id, date, reason] of cases)
    it(`${id} ${date}`, () => {
      const j = judge(id as never, date);
      expect(j.level).not.toBe('忌');
      expect(j.reasons).toContain(reason);
    });
  it('求子：乙丑日照录许真君原文，并附民俗参考声明', () => {
    const j = judge('qiusi', '2027-02-15');
    expect(j.level).toBe('上吉');
    expect(j.reasons[0]).toContain('求男乞女');
    expect(has(j.cautions, '只作民俗参考')).toBe(true);
  });
});

describe('反例（本事所忌）', () => {
  it('分家：伏断日（午日角宿）', () => expect(has(judge('fenjia', '2027-03-04').ji, '伏断日（午日角宿）')).toBe(true));
  it('栽种：乙日', () => expect(has(judge('zaizhong', '2027-01-06').ji, '乙不栽植')).toBe(true));
  it('乘船：小月初二水痕日；正月初三龙神会日', () => {
    expect(has(judge('xingchuan', '2027-01-09').ji, '水痕日（小月初二）')).toBe(true);
    expect([dayFacts('2027-02-08').lunarMonth, dayFacts('2027-02-08').lunarDay]).toEqual([1, 3]);
    expect(has(judge('xingchuan', '2027-02-08').ji, '龙神会日')).toBe(true);
  });
  it('开池塘：天百空亡（初七）', () => expect(has(judge('kaitang', '2027-01-14').ji, '天百空亡（初七）')).toBe(true));
  it('伐木：天贼日（通书排法，十一月在午）', () => expect(has(judge('famu', '2027-01-03').ji, '天贼日')).toBe(true));
  it('养狗：戌日（彭祖「戌不吃犬」）', () => expect(has(judge('naquan', '2027-01-07').ji, '戌不吃犬')).toBe(true));
  it('冠笄：丑日（彭祖「丑不冠带」）', () => expect(has(judge('guanji', '2027-01-10').ji, '丑不冠带')).toBe(true));
  it('穿井：卯日（彭祖「卯不穿井」）', () => expect(has(judge('chuanjing', '2027-01-12').ji, '卯不穿井')).toBe(true));
});
