/**
 * 第九轮回归后修复 RF2（选日子与排序、服务器）：照 scratchpad round9/regress/rg2.md、rg3.md 的复现锁住。
 * 不改任何一天的等级；排序只照 D-0037 Q1（清明只提醒）、Q2（日胎神跨档）落实。
 */
import { describe, expect, it } from 'vitest';
import { pickSource } from './pickSource';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { eventMonth, leafAnswer, smallWhyOf, teaserOf } from '../server/almanac';
import { ruleChangeOf } from '../server/ruleChange';
import { dayFacts } from '../server/yuxiaji';
import { compareTier, sortTier, sujiDay, type AlmanacJudgedData } from '../src/domain/almanacShared';
import { hourWhy } from '../src/domain/hourSay';
import { plainXz } from '../src/domain/plain';
import { compareWith, fewTag, rankMonth } from '../src/domain/rank';
import { say, sayLite } from '../src/domain/say';
import { taishenPrefer } from '../src/domain/taishen';
import { noKao } from '../src/ui/common';

const common = readFileSync(resolve(__dirname, '../src/ui/common.tsx'), 'utf8') + '\n' + readFileSync(resolve(__dirname, '../src/ui/AlmanacLeaf.tsx'), 'utf8');

describe('v7-B1（Q2）：当天胎神正在床的上吉不压过只碰上胎神月的次吉', () => {
  // 孕妇，预产期 2027-03-05。1.43.0 换例：原来晨晨／小刘那套（乙亥、丁丑）1/23「天宁」多一票，也成了上吉；换辛未、癸酉这一家，1/23 仍是次吉
  const days = eventMonth('2027-01', 'anchuang', undefined, { gz: '辛未', nv: '癸酉', shan: '子' }).days as AlmanacJudgedData[];
  const pf = taishenPrefer('anchuang', '2027-03-05');
  const d = (x: string) => days.find((y) => y.date === x)!;
  it('1/14 上吉（月、日胎神都在床）排在 1/23 次吉（只是胎神月）后面，本月最好是 1/23', () => {
    expect(d('2027-01-14').zonghe!.tier).toBe('上吉');
    expect(d('2027-01-23').zonghe!.tier).toBe('次吉');
    expect(compareWith(pf)(d('2027-01-23'), d('2027-01-14'))).toBeLessThan(0);
    const r = rankMonth(days.filter((x) => x.date >= '2027-01-01'), true, pf, {});
    expect(r.best[0].date).toBe('2027-01-23');
    expect(r.skipped).toMatch(/^1月14日虽是「上吉」，但当天胎神就在床/ /* z7-N1：和「这个月在床」分开说 */);
    expect(r.behind.find((b) => b.date === '2027-01-14')!.why).toMatch(/^「上吉」，但这个月胎神在床，这天胎神也正在床/);
  });
  it('跨档的轻重分开：胎神月（1）排在日胎神（2）前面，等级照比', () => {
    const z = (tier: string) => ({ level: '吉', zonghe: { tier, key: [0] } }) as unknown as AlmanacJudgedData;
    expect(sortTier(z('上吉'), 2)).toEqual([1, 2]);
    expect(sortTier(z('次吉'), 1)).toEqual([1, 1]);
    expect(compareTier(z('次吉'), z('上吉'), 1, 2)).toBeLessThan(0);
    expect(compareTier(z('上吉'), z('次吉'), 1, 1)).toBeLessThan(0); // 两天都是胎神月：照等级
  });
  it('免费预告同一挑法：最好的一天也是 1/23', () => {
    expect(teaserOf('2027-01', 'anchuang', undefined, null, { gz: '辛未', nv: '癸酉', shan: '子' }, undefined, true, '2026-12-19', '2027-03-05').best!.date).toBe('2027-01-23');
  });
});

describe('Q1：清明、法定假日不跨档，只同级排后、卡上提醒（D-0022 第 8 点、F06 B 照旧）', () => {
  it('sujiDay 认清明（同级排后）；初一照认', () => {
    expect(sujiDay(['民间习俗：清明是扫墓祭祖的日子，民间少办喜事（只提醒，等级不变）'])).toBe(true);
    expect(sujiDay(['民间习俗：正月初一（春节）一般不办喜事（只提醒，等级不变）'])).toBe(true);
  });
  it('开业 2027-04-05 清明：zonghe.jump 不含清明（不跨档），排序键第一项同级排后', () => {
    const d = (eventMonth('2027-04', 'kaiye').days as AlmanacJudgedData[]).find((x) => x.date === '2027-04-05')!;
    expect(d.cautions.some((c) => c.startsWith('民间习俗：清明'))).toBe(true);
    expect(d.zonghe!.jump ?? []).toEqual([]);
    expect(d.zonghe!.key[0]).toBeLessThan(0);
  });
});

describe('免费预告也说俗忌（Q1 ①②、v10-B5）', () => {
  it('安床 2027-02 周末好日子 2/20 带「元宵」', () => { // 1.43.0 换例：2/20「人和」不再算票，订婚成了凶；安床仍是次吉
    const t = teaserOf('2027-02', 'anchuang', undefined, '2026-12-19', undefined, undefined, false, '2026-12-19');
    expect(t.weekend).toMatchObject({ date: '2027-02-20', tier: '次吉', sj: '元宵' });
  });
  it('搬家 2027-02（我家）只有「平」：不先推大年初一，给 2/20（第十七轮盲审 y16，原给 2/6 带「正月初一（春节）」）', () => {
    // 1.43.0 换例：原来那家（庚午、壬申）2/21「人宁」多一票成了次吉；换丁亥年生的，这个月仍只有「平」（2/6、2/20、2/21）
    const t = teaserOf('2027-02', 'banjia', undefined, null, { gz: '丁亥', shan: '子' }, undefined, false, '2026-12-19');
    expect(t.best).toMatchObject({ date: '2027-02-20', tier: '平' });
    expect(t.best!.sj ?? '').not.toContain('春节');
  });
  it('出殡 12 月最近 12/20 逢辰日、在三天内：给 soon，页面说「入殓、出殡不能等」', () => {
    const t = teaserOf('2026-12', 'chubin', undefined, '2026-12-19', undefined, undefined, false, '2026-12-19');
    expect(t.best).toMatchObject({ date: '2026-12-20', soon: 3 });
    // 第三十三批：不再读源码找字样，改看页面：round40-2「原来读源码找字样的几条」
  });
});

describe('说法（n1-T2、N1、N3、N4、N6、N9、N10、N13）', () => {
  it('n1-T2：很合之后的不利改「不过：」', () => {
    expect(sayLite('和我很合：这天和我（属狗）的生肖三合；和我的配合：这天是我出生年的「羊刃」日（小有不利）')).toBe('和我很合：这天和我（属狗）的生肖三合；不过：这天是我出生年的「羊刃」日（小有不利）');
  });
  it('N1：正冲夫星不说「出生年正好相冲」（生肖并不冲）', () => {
    const t = say('女方己卯命正冲夫星（庚辰日）：只这部书说冲夫星，官修的书不忌，留意即可');
    expect(t).toBe('按老书推，这天正冲新娘出生年的「夫星」（不是生肖相冲），旧书说对夫妻和睦不顺（官修的书不忌，留意即可）');
    expect(t).not.toContain('出生年正好相冲');
  });
  it('N3：「（本事所忌）」不剩空括号', () => {
    expect(sayLite('两说：贵人登天门，《协纪》说神藏煞没；但这件事逢旬中空亡（本事所忌），旬空优先，按诸书合看算凶')).toBe('贵人登天门，《协纪》说凶神都躲开；但这件事逢旬中空亡，以空亡为重，算凶');
  });
  it('N4：列到晚上的不叫「白天」', () => {
    expect(fewTag({ few: '未时（13–15 点，下午）、戌时（19–21 点，晚上）' })).toBe('能用的时辰只有未时（13–15 点，下午）、戌时（19–21 点，晚上）');
    expect(fewTag({ few: '巳时（9–11 点，上午）' })).toBe('白天能用的时辰只有巳时（9–11 点，上午）');
  });
  it('N6：规则变化原因不说「出生年」（不按你家算时）', () => {
    const c = ruleChangeOf('dinghun', '2027-01-14', undefined, { gz: '甲子' });
    expect(c?.say ?? '').not.toContain('出生年');
  });
  it('v13-T2、N9：禄不说两遍；时刑不并进「所以差一点」再说不碍事', () => {
    const h = { zhi: '巳', range: '9–11 点', verdict: '次吉', huang: true, dao: '明堂黄道', yi: '', good: ['你家：本命禄到时（庚禄）', '八禄'], bad: ['时刑', '时害'], notes: ['时刑注意：巳时与这天相刑'], ref: [], other: [] } as never;
    const t = hourWhy(h, (w) => plainXz(w, false, false, { 申: '糖糖' }), undefined, undefined, true);
    expect(t).not.toMatch(/主财禄.*主财禄|「禄」（主福气、财禄）、主财禄/);
    expect(t).not.toMatch(/所以差一点（/);
    expect(t).toContain('所以差一点');
  });
  it('N10：「辰时与新娘的生肖相害（属兔）」改「和新娘（属兔）的生肖相害」', () => {
    expect(plainXz('辰时与新娘的生肖相害（属兔）：婚嫁不推荐')).toBe('和新娘（属兔）的生肖相害，婚嫁不推荐');
    expect(plainXz('戌时冲新郎的生肖（属龙）')).toBe('和新郎（属龙）的生肖相冲');
  });
  it('N13：底本缺字的一项不列', () => {
    expect(sayLite('出行、動土、修築、□禁、祭祀')).toBe('出行、動土、修築、祭祀');
    expect(sayLite('□禁、祭祀')).toBe('祭祀');
    expect(sayLite('□（原书此处一字是罕用字，无法显示）')).toBe('□（原书此处一字是罕用字，无法显示）');
  });
});

describe('N2：考试页先说照常去考，通用那句不再说「考试这天不宜」', () => {
  it('noKao', () => {
    expect(noKao('宜祭祀拜神、入学拜师、学手艺等；理发、考试这天不宜')).toBe('宜祭祀拜神、入学拜师、学手艺等；理发这天不宜');
    expect(noKao('洗澡照常；考试也不宜；真有病照常看医生')).toBe('洗澡照常；真有病照常看医生');
    expect(noKao('宜祭祀；考试这天也不宜，不急的改天')).toBe('宜祭祀');
  });
  it('撕页在考试不是好日子时用它（另拷一份）', () => expect(common).toContain("const s = event === 'kaoshi' && !jGood ? { ...s0, text: noKao(s0.text) } :"));
});

describe('z8-B2（rg3）：理发 1/12 今日与选日子同一个主因', () => {
  it('《剋择讲义》天瘟日把它压到凶：今日这句先点天瘟', () => {
    const w = smallWhyOf('2027-01-12', leafAnswer('2027-01-12').tiers ?? {}, dayFacts('2027-01-12'));
    expect(w.titou).toEqual(['天瘟']);
    expect(w.qiuyi).toEqual(['灾煞']);
  });
});

describe('页面接线（源码核对）', () => {
  it('ios17-15：婚嫁没选生肖撕页第一句先说婚嫁', () => {
    expect(common).toContain("const nc = event === 'jiaqu' && needCouple;"); // 2026-12-24：头一句就请人选生肖
    expect(pickSource).toContain('needCouple={needCouple && toCouple}'); // 「去选生肖」带到哪两个框
  });
  it('x9-B2、u2-T2：签约推荐窗口里没有好时辰时按能用的 7–19 点挑', () => expect(readFileSync(resolve('src/domain/decisive.ts'), 'utf8')).toContain("ev === 'qiyue' && hours && !bestHours(hours, ban, win0).hours.length ? usableWindow('qiyue') : win0"));
  it('w5-B1、m3-T1：不是丧事的页不说丧事俗忌', () => expect(common).toContain("replace('，丧事逢辰日、寅日', gentle ? '，丧事逢辰日、寅日' : '')"));
  it('y2-T2：最好卡不再冒号连冒号', () => {
    expect(common).not.toContain('rank.skipped ? `：${rank.skipped}');
    expect(common).toContain('rank.skipped ?');
  });
  it('w9-B2、v4-B1：页顶「新娘」按这一页叫法', () => expect(pickSource).toContain('(nextGood ? <>{tidy(sayPage(gapSay))') /* 合主线 17–19 轮：外面套了 nearStatus ?? (…) */);
  it('z6-A1：开业页顶说初四到初八为什么不列', () => expect(pickSource).toContain('老店年后开门，照习俗开工就好，点那天看几点开门。新店头一次开张：') /* D-0042 L06-4：老店、新店分两句 */);
  // Q7「考试先说照常去考」第三十三批：不再读源码找字样，改看页面：round40-2「原来读源码找字样的几条」
  it('N7：全年折叠的逗号随「点开看」收起（复审已去掉「点开看」，不再有落单的逗号）', () => expect(pickSource).not.toContain('<Shut t="，点开看'));
});
