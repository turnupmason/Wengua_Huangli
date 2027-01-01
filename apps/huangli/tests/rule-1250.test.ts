/**
 * 规则集 1.25.0（D-0021 第四轮裁决「按建议执行」，R-YXJ-1O0-001）：程序错 A-21、F-56、F-38 与第 1、4–13 点的日子等级部分。
 * 日期为实算；资料虚构。
 */
import { eventMonth, eventYear, judgeAs } from '../server/almanac';
import { xiangzhuOf } from '../server/xiangzhu';
import { dayFacts, judge } from '../server/yuxiaji';
import { NO_SHAN, TIERS, tierOf, tuiYiBu, type Zhu } from '../src/domain/almanacShared';
import { searchEvents } from '../src/domain/eventSearch';

const day = (m: ReturnType<typeof eventMonth>, d: string) => m.days.find((x) => x.date === d)!;

describe('A-21、F-56：「降一等」就是比不算这一条时低一等', () => {
  it('搬家 2026-12-12：只填丈夫（庚子，相合升到次吉）；加妻子（壬寅，被冲）1.27.0 起只提醒、不降等（D-0023 第 5 点）', () => {
    const one = eventMonth('2026-12', 'banjia', undefined, { gz: '庚子', shan: '子' });
    const two = eventMonth('2026-12', 'banjia', undefined, { gz: '庚子', nv: '壬寅', shan: '子' });
    // 1.28.0（D-0024 第 2 点）：12-12《董公》细判「入宅」不宜记票，几部书合看已是凶（不再升）；加妻子仍不改等级
    // 1.29.0（D-0025 第 14 点）：12-24 逢入宅周堂值刑（《剋择讲义》《永吉》同说）不宜，换同样相合升到次吉的 12-17
    // 1.34.0（D-0031）：12-17 有五条说忌的旧书讲究，降一等成平；1.40.0（D-0035 F03 B）搬家不动土，只排序不降等，回到次吉（加不加妻子都一样）
    for (const [d, t] of [['2026-12-12', '凶'], ['2026-12-17', '次吉']]) expect([tierOf(day(one, d)), tierOf(day(two, d))], d).toEqual([t, t]);
  });
  it('动土、整年降一等（年克、阴府）：实际等级与「不算这一条时」最多差一等', () => {
    let n = 0;
    for (const zhu of [{ gz: '庚午', shan: '子' }, { gz: '庚午', shan: '巽' }] as Zhu[])
      for (const d of eventYear('2027-01', 'dongtu', undefined, zhu).days.concat(eventMonth('2027-01', 'dongtu', undefined, zhu).days)) {
        const z = d.zonghe!;
        if (!z.unYear || z.xz?.veto.length || (z.xz?.minor.length ?? 0) !== 1) continue;
        n++;
        expect(TIERS.indexOf(z.tier) - TIERS.indexOf(z.unYear.tier), d.date).toBeLessThanOrEqual(1);
      }
    expect(n).toBeGreaterThan(0);
  });
});

describe('F-38：婚嫁妨夫主月只扣一次', () => {
  it('2027-01-23（女虎男鼠，十二月妨夫主）：《玉匣记》那一票不再因这一条算说不宜，降等只写一次', () => {
    const d = day(eventMonth('2027-01', 'jiaqu', { bride: '寅', groom: '子' }), '2027-01-23');
    expect(d.level).toBe('忌'); // 《玉匣记》专项判语不变
    expect(d.zonghe!.yes).toContain('玉匣记');
    expect(d.zonghe!.why.filter((w) => /对新郎不利/.test(w))).toHaveLength(1);
  });
  it('《玉匣记》另有别的忌（如闭日、百事忌）时照旧算说不宜', () => {
    const m = eventMonth('2027-01', 'jiaqu', { bride: '寅', groom: '子' });
    const other = m.days.filter((d) => d.level === '忌' && d.ji.some((x) => !/月妨(夫主|本身)$|日冲(女方|男方)本命|相穿（六害）$/.test(x)));
    expect(other.length).toBeGreaterThan(0);
    for (const d of other) expect(d.zonghe!.no, d.date).toContain('玉匣记');
  });
});

describe('第 4、5 点：退一步（等级不放宽，只另列）', () => {
  it('安葬坟坐子山，2026-12 起 12 个月一天都没有：给不算整年那几条时不凶、最好的 3 天', () => {
    const y = eventYear('2026-12', 'anzang', undefined, { fen: '子' });
    expect(y.days).toHaveLength(0);
    expect(y.tuiyibu).toHaveLength(3);
    for (const d of y.tuiyibu!) {
      expect(['凶', '大凶']).toContain(tierOf(d));
      expect(TIERS.indexOf(d.zonghe!.unYear!.tier)).toBeLessThanOrEqual(2);
    }
  });
  it('一般的事只列只犯整年一条、不算时到次吉以上的；有候选时不列', () => {
    const t = tuiYiBu([
      { date: '2027-03-01', level: '吉', zonghe: { tier: '凶', key: [], yes: [], no: [], dengdi: null, why: [], unYear: { tier: '次吉', why: ['房子坐向（子山）今年逢年克山家（丁未年）'] } } },
      { date: '2027-03-02', level: '吉', zonghe: { tier: '凶', key: [], yes: [], no: [], dengdi: null, why: [], unYear: { tier: '平', why: ['房子坐向（子山）今年逢年克山家（丁未年）'] } } },
      { date: '2027-03-03', level: '吉', zonghe: { tier: '凶', key: [], yes: [], no: [], dengdi: null, why: [], unYear: { tier: '上吉', why: ['a', 'b'] } } },
    ]);
    expect(t.map((d) => d.date)).toEqual(['2027-03-01']);
    expect(eventYear('2026-12', 'banjia').tuiyibu).toBeUndefined();
  });
});

describe('第 6 点：交节当天能用的时辰只剩交节后一两个时，卡上直说', () => {
  it('动土 2027-01-05（22:10 交小寒，房子坐午）：整天等级仍按交节后；写明这天没有能用的时辰', () => {
    const d = day(eventMonth('2027-01', 'dongtu', undefined, { gz: '庚午', shan: '午' }), '2027-01-05');
    expect(d.cautions.find((c) => /^这天没有能用的时辰/.test(c))).toMatch(/^这天没有能用的时辰：北京时间 22:10 才交小寒，交节以前的时辰按上个月算，/); // 第九轮 X5（u5-B1）：说的是交节前那几个时辰 // 第五轮 O-09：并成一句
    expect(d.cautions.filter((c) => c.includes('交小寒'))).toHaveLength(1);
  });
});

describe('第 7、8 点：同级排序', () => {
  it('出行 2026-12-18 逢归忌：照列（1.26.0 起出行逢归忌降一等，不再只排后，见 rule-1260）', () => {
    const m = eventMonth('2026-12', 'chuxing');
    expect(tierOf(day(m, '2026-12-18'))).toBe('次吉');
    expect(day(m, '2026-12-18').zonghe!.key[0]).toBe(0);
    expect(day(m, '2026-12-17').zonghe!.key[0]).toBe(0);
  });
  // 1.34.0（D-0031）：第二个排序键改为旧书讲究（说宜减说忌），原第二个键挪到第三个
  it('说到的书都赞成的排在有书反对的前面（第三个排序键）；月忌日第一个排序键为负', () => {
    for (const d of eventMonth('2027-03', 'zaizhong').days) {
      expect(d.zonghe!.key[2], d.date).toBe(d.zonghe!.no.length ? 0 : 1);
      if ([5, 14, 23].includes(dayFacts(d.date).lunarDay)) expect(d.zonghe!.key[0], d.date).toBeLessThan(0);
    }
  });
});

describe('第 9、10 点：民俗、节令只提醒，不降等', () => {
  const cau = (e: Parameters<typeof judgeAs>[0], d: string) => judgeAs(e, d).cautions.join('｜');
  it('农历七月、中元；正月初一、初三；大年初一看病；寅日丧事', () => {
    expect(cau('manyue', '2027-08-16')).toContain('七月十五是中元节');
    expect(cau('banjia', '2027-08-11')).toContain('闽台尤忌这个月入厝、搬家');
    expect(cau('dinghun', '2027-02-08')).toContain('赤狗日');
    expect(cau('qiuyi', '2027-02-06')).toContain('旧说大年初一不看病；真不舒服照常去，听医生的'); // 1.27.0（D-0023 第 11 点）照建议说法
    expect(cau('anzang', '2026-12-18')).toContain('寅不祭祀');
    expect(cau('kaoshi', '2027-08-16')).not.toContain('中元');
  });
  it('清明、冬至、初一十五：按节令办，不必另择；等级与不加提醒时相同', () => {
    expect(cau('saomu', '2027-04-05')).toContain('这天是清明：按节令扫墓、上坟，照习俗当天办就好，不用另挑日子'); // 第五轮 F-21：不再说两遍
    expect(cau('saomu', '2027-04-05')).not.toContain('清明当日：俗例扫墓');
    expect(cau('jisi', '2026-12-22')).toContain('这天是冬至');
    expect(cau('qifu', '2026-12-09')).toContain('这天是农历初一');
    for (const [e, d] of [['saomu', '2027-04-05'], ['jisi', '2026-12-22'], ['qifu', '2026-12-09']] as const) expect(judgeAs(e, d).level).toBe(judge(e, d).level);
  });
});

describe('第 11 点：搬家当天冲房子坐向只提醒', () => {
  it('2027-02-20 庚午，坐子山：提醒，不降等', () => {
    const f = dayFacts('2027-02-20');
    const xz = xiangzhuOf('2027-02-20', 'banjia', f, { shan: '子' });
    expect(xz.notes).toContain('只提醒：当日午日冲房子坐向（子山）');
    expect(xz.minor).toEqual([]);
    expect(tierOf(day(eventMonth('2027-02', 'banjia', undefined, { shan: '子' }), '2027-02-20'))).toBe(tierOf(day(eventMonth('2027-02', 'banjia'), '2027-02-20')));
  });
});

describe('第 12 点：订婚也按双方算相刑', () => {
  it('男方属牛：戌日（丑戌相刑）不选；填了新人生肖时冲刑双方都不选', () => {
    const f = dayFacts('2026-12-14'); // 壬戌
    expect(f.zhi).toBe('戌');
    expect(xiangzhuOf('2026-12-14', 'dinghun', f, { gz: '乙丑' }).veto).toEqual(['日支戌刑事主本命丑']);
    expect(tierOf(day(eventMonth('2026-12', 'dinghun', undefined, { gz: '乙丑' }), '2026-12-14'))).toMatch(/凶/);
    const c = day(eventMonth('2026-12', 'dinghun', { bride: '辰', groom: '丑' }), '2026-12-14');
    expect(c.zonghe!.why).toContain('这天刑新郎的生肖（属牛），不宜');
    expect(c.zonghe!.why.some((w) => /婚凶年|不利，降一等/.test(w))).toBe(false); // 订婚不看婚凶年、忌月
  });
});

describe('第 13 点：「动土装修」拆成「室内装修」（只看日子）与「破土动工」（照现行）', () => {
  // 1.40.0（D-0035 F03 D）：室内装修不再借《玉匣记》动土篇算一票，旧书讲究也不叠加降等；别的几部书仍按破土动工那几栏看
  it('室内装修不看坐向；不填资料时除《玉匣记》一票外几部书与破土动工相同；旧 id dongtu 仍是破土动工', () => {
    expect(NO_SHAN.has('zhuangxiu')).toBe(true);
    const a = eventMonth('2027-03', 'zhuangxiu');
    const b = eventMonth('2027-03', 'dongtu');
    const rest = (xs: string[]) => xs.filter((x) => x !== '玉匣记');
    a.days.forEach((d, i) => { expect(rest(d.zonghe!.yes), d.date).toEqual(rest(b.days[i].zonghe!.yes)); expect(rest(d.zonghe!.no), d.date).toEqual(rest(b.days[i].zonghe!.no)); expect([...d.zonghe!.yes, ...d.zonghe!.no]).not.toContain('玉匣记'); });
    const zhu: Zhu = { gz: '庚午', shan: '子' };
    expect(eventMonth('2027-03', 'zhuangxiu', undefined, zhu).usesShan).toBe(false);
    expect(eventMonth('2027-03', 'dongtu', undefined, zhu).usesShan).toBe(true);
    for (const d of eventMonth('2027-03', 'zhuangxiu', undefined, zhu).days) expect(d.zonghe!.xz?.veto.concat(d.zonghe!.xz?.minor ?? []).filter((x) => x.includes('房子')) ?? [], d.date).toEqual([]);
  });
  it('搜索：装修、刷墙到室内装修；破土、打地基到破土动工；旧名「动土装修」两件都给', () => {
    expect(searchEvents('刷墙').hits.map((h) => h.id)).toEqual(['nibi', 'zhuangxiu']);
    expect(searchEvents('破土').hits.map((h) => h.id)).toEqual(['dongtu', 'pochou']);
    expect(searchEvents('破土').hits[0].note).toContain('墓地开挖');
    expect(searchEvents('墓地破土').hits.map((h) => h.id)).toEqual(['pochou']);
    expect(searchEvents('破土动工').hits.map((h) => h.id)).toEqual(['dongtu']);
    expect(searchEvents('打地基').hits.map((h) => h.id)).toEqual(['dongtu']);
    expect(searchEvents('动土装修').hits.map((h) => h.id)).toEqual(['zhuangxiu', 'dongtu']);
  });
});
