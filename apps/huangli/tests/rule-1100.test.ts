/**
 * yuxiaji-compat@1.10.0（ZHENGLI 第八节 R35–R46，创始人「按建议执行」；规则记录 docs/rules/R-YXJ-1A0-001.md）。
 * 日期均为实算。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { dayFacts, judge, riZibai, wangXiang } from '../server/yuxiaji';
import { listed, shanAnswer } from '../server/shan';
import { answerMember } from '../server/almanac';
import { finalizeProblems, newCommission } from '../src/domain/pro';

const has = (xs: string[], s: string) => xs.some((x) => x.includes(s));
const days = (y: number) => Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(y, 0, 1 + i)).toISOString().slice(0, 10));
const find = (pred: (d: string) => boolean, y = 2027) => days(y).find(pred)!;

describe('服务器数据副本与 docs/sources/data 一致', () => {
  for (const f of ['B050-60nv.json', 'B078-24shan.json', 'B050-24shan.json'])
    it(f, () => expect(readFileSync(resolve('server/data', f), 'utf8')).toBe(readFileSync(resolve('../../docs/sources/data', f), 'utf8')));
});

describe('R40 除白蚁灭鼠', () => {
  it('闭日可用，甲申、壬申日注明', () => {
    const d = find((x) => dayFacts(x).jianchu === '闭' && judge('chuchong', x).level !== '忌');
    expect(has(judge('chuchong', d).reasons, '闭日')).toBe(true);
    const d2 = find((x) => dayFacts(x).ganzhi === '壬申' && judge('chuchong', x).level !== '忌');
    expect(has(judge('chuchong', d2).reasons, '甲申、壬申日塞鼠穴最验')).toBe(true);
  });
  it('非所用之日为忌', () => {
    const d = find((x) => { const f = dayFacts(x); return '建满平定执破危成收开'.includes(f.jianchu) && !'酉亥'.includes(f.zhi) && judge('chuchong', x).ji.some((y) => y.includes('非受死')); });
    expect(judge('chuchong', d).level).toBe('忌');
  });
});

describe('R42 造船加忌', () => {
  it('伏断日忌', () => {
    const d = find((x) => judge('zaochuan', x).ji.some((y) => y.startsWith('伏断日')));
    expect(judge('zaochuan', d).level).toBe('忌');
  });
  it('新船下水说明', () => expect(has(judge('zaochuan', '2027-01-05').cautions, '新船下水')).toBe(true));
});

describe('R37 R38 R39 R41 提醒', () => {
  it('白虎入中宫：起工架马', () => expect(has(judge('jiama', find((x) => dayFacts(x).ganzhi === '戊辰')).cautions, '白虎大杀入中宫')).toBe(true));
  it('修中宫五日：动土、盖屋', () => {
    const d = find((x) => dayFacts(x).ganzhi === '庚寅');
    expect(has(judge('dongtu', d).cautions, '太岁神煞出游到中宫')).toBe(true);
    expect(has(judge('gaiwu', d).cautions, '太岁神煞出游到中宫')).toBe(true);
  });
  it('土王用事：加注胡晖口径', () => expect(has(judge('dongtu', find((x) => dayFacts(x).tuWang)).cautions, '胡晖《选择求真》只忌此段内戊己日')).toBe(true));
  it('合寿木：纳音木建日加注', () => {
    const MU = ['庚寅', '辛卯', '戊辰', '己巳', '壬午', '癸未', '庚申', '辛酉', '戊戌', '己亥', '壬子', '癸丑'];
    const d = find((x) => { const f = dayFacts(x); return MU[f.monthNo - 1] === f.ganzhi; });
    expect(has(judge('shoumu', d).cautions, '胡晖《选择求真》列为合寿木吉日')).toBe(true);
  });
});

describe('R36 R44 R46 婚嫁提示', () => {
  const c = { bride: '子', groom: '寅', brideGz: '甲子', groomGz: '甲寅' };
  it('六十女逐日判语（甲子女午日：冲母腹）', () => {
    const d = find((x) => dayFacts(x).zhi === '午');
    expect(has(judge('jiaqu', d, c).cautions, '甲子女逢午日凶——冲母腹')).toBe(true);
  });
  it('没填生年不出六十女', () => {
    const d = find((x) => dayFacts(x).zhi === '午');
    expect(has(judge('jiaqu', d, { bride: '子', groom: '寅' }).cautions, '六十女')).toBe(false);
  });
  it('禄空：甲命逢甲辰日', () => expect(has(judge('jiaqu', find((x) => dayFacts(x).ganzhi === '甲辰'), c).cautions, '禄空')).toBe(true));
  it('天剋地冲：甲子女逢庚午日', () => expect(has(judge('jiaqu', find((x) => dayFacts(x).ganzhi === '庚午'), c).cautions, '天剋地冲')).toBe(true));
  it('麒麟日：春三月井宿值日', () => {
    const d = find((x) => { const f = dayFacts(x); return f.monthNo <= 3 && f.xiu === '井'; });
    expect(has(judge('jiaqu', d, c).reasons, '麒麟日')).toBe(true);
  });
  it('婚嫁等级与不填生年相同（只提醒）', () => {
    for (const d of days(2027).slice(0, 120)) expect(judge('jiaqu', d, c).level, d).toBe(judge('jiaqu', d, { bride: '子', groom: '寅' }).level);
  });
  it('生年干支与生肖不合：服务器拒收', () => {
    expect(answerMember({ kind: 'event', month: '2027-01', event: 'jiaqu', couple: { bride: '子', groom: '寅', brideGz: '甲寅' } }).status).toBe(400);
    expect(answerMember({ kind: 'event', month: '2027-01', event: 'jiaqu', couple: c }).status).toBe(200);
  });
});

describe('R43 R45 今日资料', () => {
  it('冬至前后甲子起一白，夏至前后甲子起九紫', () => {
    const zs = days(2027).filter((x) => dayFacts(x).ganzhi === '甲子');
    const near = (jq: string) => zs.reduce((a, b) => (Math.abs(Date.parse(b) - Date.parse(jq)) < Math.abs(Date.parse(a) - Date.parse(jq)) ? b : a));
    expect(riZibai(near('2027-06-21'))).toBe('九紫（阴遁上元）');
    const zs26 = [...days(2026), ...days(2027)].filter((x) => dayFacts(x).ganzhi === '甲子');
    const dz = zs26.reduce((a, b) => (Math.abs(Date.parse(b) - Date.parse('2026-12-22')) < Math.abs(Date.parse(a) - Date.parse('2026-12-22')) ? b : a));
    expect(riZibai(dz)).toBe('一白（阳遁上元）');
  });
  it('旺相休囚：寅月甲日得令又得禄', () => {
    const d = find((x) => { const f = dayFacts(x); return f.monthZhi === '寅' && f.gan === '甲'; });
    expect(wangXiang(dayFacts(d))).toBe('甲日旺于寅月，得令又得禄，胡晖称最吉');
  });
});

describe('R35 坐山资料', () => {
  it('逐月吉日格解析', () => {
    expect(listed('乙酉 丁酉 己酉 癸酉吉 卯日次', '己酉')).toBe(true);
    expect(listed('乙酉 丁酉 己酉 癸酉吉 卯日次', '辛卯')).toBe(true);
    expect(listed('乙酉 丁酉 己酉 癸酉吉 卯日次', '辛巳')).toBe(false);
    expect(listed('犯坐三煞凶', '甲子')).toBe(false);
  });
  it('壬山 2027-01：两书年表、逐月表与每日标记', () => {
    const a = shanAnswer('壬', '', ['2027-01']);
    expect(Object.keys(a.yongji.years)).toEqual(['丙午']);
    expect(a.kezhe.years['丙午']).toHaveLength(2);
    expect(Object.keys(a.days)).toHaveLength(31);
    expect(Object.values(a.days).some((d) => d.shuzao)).toBe(true);
  });
  it('四维山须选兼向；服务器校验', () => {
    expect(answerMember({ kind: 'shan', shan: '艮', jian: '兼子午', months: ['2027-01'] }).status).toBe(400);
    expect(answerMember({ kind: 'shan', shan: '艮', jian: '兼丑未', months: ['2027-01'] }).status).toBe(200);
  });
  it('剋择二十四山第二遍补录：时宪、七政等九项，刺穴杀按原图自右而左', () => {
    const k = shanAnswer('壬', '', ['2027-01']).kezhe;
    expect(Object.keys(k.more)).toHaveLength(9);
    expect(k.sha['刺穴杀']).toContain('兼亥水 正线土 兼子木');
    expect(k.sha['冲山']).toContain('（');
  });
  it('造葬日课：竖造未选坐山不能定稿；坟的坐山可以不知道（第五轮 G-24）', () => {
    const c = newCommission('zaozang', '2027-01', new Date('2027-01-01'));
    const ps = finalizeProblems({ ...c, items: ['shuzao', 'anzang'], office: '某某堂', master: '某师傅' });
    expect(ps).toContain('竖造需要房子的坐山（四维山再选兼向或正向）'); // 第八轮 F14
    expect(ps.join()).not.toContain('坟的坐山');
  });
});
