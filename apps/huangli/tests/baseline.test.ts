/**
 * 基线回归。
 * 1. 现行规则集（yuxiaji-compat@1.12.0）与自己的基线逐日一致：2025–2028 每个用事每一天的等级、婚嫁三对生肖、撕页与月历。
 * 2. 与 1.0.0（= 原问卦 App，Wengua_Meihua@1549c7c）相比，每一个变了的日子都必须能由以下改动解释：
 *    1.1.0 ① 交节当天按新月建（只影响「节」那一天，以及立春当天的年干支）；② 「壬成」认作「壬戌」（只影响搬家入宅的壬戌日）；
 *    1.2.0 ③ 正月短星二十七→二十一（只影响签约、收账、裁衣在农历正月二十一、二十七）；④ 动土加忌土符、天贼、土王用事后。
 * 3. 与 1.1.0 相比，每一个变化都只能由 1.2.0 的 ③④ 解释。
 * 4. 1.3.0 只新增 10 个入口（订婚定亲……除灵），原有入口与婚嫁逐日结论与 1.2.0 完全相同。
 * 5. 1.4.0 只把《上梁吉日》「乙己」认作「乙巳」：1.4.0 基线相对 1.3.0 基线，只有上梁的乙巳日变化。
 * 6. 1.5.0：「阴干＋已→巳」补收大偷修日丁巳（丁巳日九星恒害造作，修造等级不变，只多一条理由），并新增 16 个入口；原有入口与婚嫁等级逐日不变。
 * 7. 1.6.0：《入山伐木吉日》「王午」认作「壬午」：1.6.0 基线相对 1.5.0，只有伐木的壬午日变化。
 * 8. 1.7.0：天贼改用通书排法：相对 1.6.0，只有动土、上梁、安葬、分家、伐木在新旧天贼日上变化。
 * 10. 1.9.0：只新增 41 个入口（R-YXJ-C41-001），原有入口与婚嫁逐日结论与 1.8.0 相同。
 * 11. 1.10.0（R-YXJ-1A0-001）：新增「除白蚁灭鼠」；造船加忌火星、天贼、伏断、正四废，变化只在造船且都由这四条解释；其余入口与婚嫁不变（新加的都是提醒）。
 * 12. 1.11.0（R-YXJ-1B0-001，ZHENGLI 11.1）：栽种第二个「乙亥」认作「己亥」、开池塘补判死气、乘船危日入忌、动土补判天转地转；相对 1.10.0 每个变化都须由这几条解释，婚嫁不变。
 * 13. 1.12.0（R-YXJ-1C0-001，ZHENGLI 11.3）：只新增 24 个入口（日表出《鳌头通书》），原有入口与婚嫁逐日结论与 1.11.0 相同。
 * 16. 1.18.0（D-0014）时辰诸书合看：只改十二时辰，日子等级与 1.17.0 逐日相同；2026-12 每天十二时辰等级另存快照 hours2026_12。
 * 17. 1.19.0（D-0016）搬家、安床、安灶的坐向年家忌只提醒：只在填了坐向时起作用，不填与 1.18.0 逐日相同（含十二时辰）。
 * 18. 1.20.0（D-0018）婚嫁填了双方生肖时直接看新人：冲刑否决、婚凶年与妨翁姑等月降一等、玉匣记不再一票否决；只改婚嫁（带生肖），其余与 1.19.0 逐日相同。
 * 19. 1.21.0（D-0019，R-YXJ-1K0-001）：杨公忌日综合降一等；撕页、月历黄黑道改青龙起例；婚嫁加太岁冲、六害、《剋择讲义》婚凶年并各项各降一等；
 *     时辰时破封顶凶、五不遇降一等。《玉匣记》专项逐日不变；综合等级与十二时辰的每个变化都须由这几条解释。
 * 20. 1.22.0（R-YXJ-1L0-001）：只新增「剃胎头」「满月酒」两个入口（新名字、沿用理发剃头、宴客开席的判定）；其余逐日与 1.21.0 完全相同。
 * 21. 1.23.0（D-0020，R-YXJ-1M0-001）：第三轮裁决 13 条；对照表（不带「我家」、新人勾选、坐山）只有剃胎头农历初五、三十变为最多凶，
 *     其余逐日与 1.22.0 相同（交节前时辰按旧月见 tests/rule-1230.test.ts）。
 * 22. 1.24.0（D-0020 追加 B-30，R-YXJ-1N0-001）：剃头、剃胎头综合评级里《鳌头》一票改按卷三剃头篇；只有这两件事、且只在篇中说忌或说宜的日子变，
 *     《玉匣记》专项与其余逐日与 1.23.0 相同；撕页只有 2027-02-06 的忌项多了「理发剃头」。
 * 23. 1.25.0（D-0021，R-YXJ-1O0-001）：第四轮裁决；不带「我家」时只有带生肖的婚嫁变（F-38：《玉匣记》只因冲害新人、妨夫主／妨本身月说不宜的不再记一票），
 *     另新增「室内装修」（＝破土动工的判定），「动土装修」改名「破土动工」；其余逐日与 1.24.0 相同。
 * 24. 1.26.0（D-0022，R-YXJ-1P0-001～009）：第五轮裁决；《玉匣记》专项、带生肖的婚嫁、撕页、月历、搬家候选与 1.25.0 相同。
 *     综合等级 307 个「事×日」变化，都由两条解释：交节当天没有能用的时辰最多算「平」（240 个），出行逢往亡归忌、搬家逢往亡降一等（66 个），两样都有 1 个；
 *     2026-12 十二时辰只有搬家 6 日子时、7 日丑时变（旬空优先于贵人登天门）。
 * 25. 1.27.0（D-0023，R-YXJ-1Q0-001～010）：第六轮裁决；《玉匣记》专项、婚嫁专项、月历、搬家候选、2026-12 十二时辰与 1.26.0 相同；撕页只多每件事的综合等级（tiers）。
 *     综合等级 649 个「事×日」变化（不带「我家」），都由三条解释：月忌日十事、杨公忌日常小事不算忌（543 个，只会变好）；
 *     这件事的时段里没有能用的时辰最多「平」（75 个）；搬家逢归忌、出行搬家嫁娶逢气往亡、嫁娶逢往亡降一等（31 个）。
 * 26. 1.28.0（D-0024，R-YXJ-1R0-001～018）：第七轮裁决；《玉匣记》专项、婚嫁专项、月历、2026-12 十二时辰与 1.27.0 相同（新增入殓、出殡、百日宴三个入口另算）。
 *     综合等级的每个变化都由三条之一解释：《鳌头通书》专门名单与逐日表合成一票、《董公》干支细判点名的事记票、书里只写「破土」不算赞成安葬。
 * 27. 1.29.0（D-0025，R-YXJ-1S0-001～019）：《剋择讲义》下册三级口径等；《玉匣记》专项（旧入口）、婚嫁、月历、「今日」时辰与 1.28.0 相同，
 *     综合等级 1480 个变化逐条解释与计数见 tests/rule-1290.test.ts。
 * 28. 1.30.0（D-0026，R-YXJ-1T0-001～010）：《剋择讲义》营造各表整张照三级、真灭没、日月食、四个新入口等；《玉匣记》专项（旧入口）、婚嫁、月历、「今日」时辰与 1.29.0 相同，
 *     综合等级 1952 个变化逐条解释与计数见 tests/rule-1300.test.ts。
 * 29. 1.31.0（D-0027，R-YXJ-1U0-001～008）：《剋择讲义》上册各事忌例表照三级、周堂、本命三杀与回头贡杀、新入口裁寿衣等；《玉匣记》专项（旧入口）、
 *     婚嫁专项、月历、「今日」时辰与 1.30.0 相同，综合等级 522 个变化（含带生肖婚嫁 33 个）逐条解释与计数见 tests/rule-1310.test.ts。
 * 30. 1.32.0（D-0028，R-YXJ-1V0-001～008）：各书规则候选汇总裁决（董公只记点名之事、协纪卷三十五、冲岁日等降一等、《玉匣记》刻本校字等）；
 *     月历、「今日」时辰与 1.31.0 相同，综合等级 3235 个变化按原因计数见 docs/rules/CHANGES.md 1.32.0 节，逐条正反例见 tests/rule-1320.test.ts。
 * 31. 1.33.0（D-0030，R-YXJ-1W0-001～003）：天星地曜并入坐山忌日、《铅弹子》分三层、紫白到坐山排前排后——都只在填了坐山时起作用，
 *     基线不填坐山，逐日与 1.32.0 相同（只换版本号）；正反例见 tests/rule-1330.test.ts、tests/q77-bu.test.ts。
 * 32. 1.34.0（D-0031，R-YXJ-1X0-001）：只提醒的旧书讲究放进结论——说忌两条以上降一等、说忌说吉排后排前；综合等级 2025–2028 共 3908 个降一等，
 *     按原因计数见 docs/rules/CHANGES.md 1.34.0，正反例见 tests/rule-1340.test.ts。《玉匣记》专项、月历不变。
 * 33. 1.35.0（R-YXJ-1Y0-001）：竖造填了生年，本命真禄、真马、真贵人今年或本月飞到坐山、向首的同级排前；不填「我家」的对照表逐日不变（只版本号变）。
 * 34. 1.36.0（R-YXJ-1Z0-001）：祈福还愿按几部书合看进宜忌栏（不再单凭《玉匣记》祈福篇）；各事综合等级逐日不变，撕页样例只有 2026-12-31 忌栏多祈福还愿；正反例见 tests/rule-1360.test.ts。
 * 35. 1.37.0（R-YXJ-2A0-001）：忌栏也只看合看（大凶，或凶而两部以上书说忌），《玉匣记》没专篇的事也进宜忌栏；各事综合等级逐日不变，变的只是撕页宜忌两栏；正反例见 tests/rule-1370.test.ts。
 * 36. 1.38.0（R-YXJ-2B0-001）：选日子通读 16 处对不上的改正——上梁竖柱岁破、斩草破土七宿、田痕、泥壁修饰垣墙改等级（2025–2028 综合等级 458 个「事×日」变）；入殓吉时、本事所忌时辰、叠讲究不算整年与两说只动时辰和「我家」；正反例见 tests/rule-1380.test.ts。
 * 37. 1.39.0（R-YXJ-2C0-001）：受封授职补算《玉匣记》原文所忌的黑道、受死、休废、灭没（2025–2028《玉匣记》专项 189 天、综合等级 153 天变，只会变差）；送亲按新娘出生年只是提醒；正反例见 tests/rule-1390.test.ts。
 * 38. 1.40.0（D-0035，R-YXJ-2D0-001～008）：婚嫁组合 A、旧书讲究只对动土的事降等、室内装修不借动土篇、两种兀法合一、安床孕妇一句只给勾了的；
 *     2025–2028 综合等级 2793 个「事×日」变，逐条原因见 server/data/rule-change.json（scripts/build-rule-change.ts 按两版基线生成、认不出原因就报错），
 *     计数见 docs/rules/CHANGES.md 1.40.0；《玉匣记》专项、月历、2026-12 十二时辰与 1.39.0 相同；正反例见 tests/rule-1400.test.ts。
 * 39. 1.40.1（D-0036 追加，R-YXJ-2D0-010）：单身女性安床时辰不看六十女——只在填了「我家」一个人时起作用，基线逐日与 1.40.0 相同（只换版本号）；正反例见 tests/rule-1401.test.ts。
 * 40. 1.41.0（D-0037 Q5，R-YXJ-2E0-001）：女方 50 岁以上不看天嗣——要生年干支，基线（不填「我家」、新人只填生肖）各事综合等级逐日与 1.40.1 相同；
 *     Q1、Q3 只动排序（zonghe.jump、排序键第一项），2026-12 搬家样例里 zonghe 多 back、key 变的几天见 CHANGES；正反例见 tests/round9-da.test.ts。
 * 43. 1.43.0（D-0050，R-YXJ-2G0-001）：《臞仙》宁为上吉、和为中吉（原先录反）——《玉匣记》专项、时辰逐日不变；综合等级只在表中写和、宁的日子变，宁的不降、和的不升（见末尾那条）。
 * 42. 1.42.0（官网第二十七轮盲审择日师，R-YXJ-2F0-001、D-0049）：安葬填了过世的人的，时柱犯真三杀最多算凶、官符时与回头贡杀凑全只提醒——不填资料逐日、逐时与 1.41.1 相同（另见 tests/rule-1420.test.ts）。
 * 41. 1.41.1（第九轮收尾，创始人 2026-12-21 交 Claude 定）：事项「应试赴考」改叫「考试面试」（和今日页快捷按钮一致）——只改名字，各事综合等级、《玉匣记》专项、月历、时辰逐日与 1.41.0 相同，撕页宜忌栏里的名字跟着变。
 * 15. 1.15.0（D-0011）相主扶山只在填了「我家」资料时起作用，不填时逐日与 1.14.0 相同（另见 tests/xiangzhu.test.ts）。
 * 14. 1.13.0（D-0008）只加综合等级；1.14.0（D-0010）只改综合等级的计票（协纪、诹吉合一票，加董公、历学会通）：两版《玉匣记》专项逐日都与 1.12.0 相同。
 * 9. 1.8.0（ZHENGLI 第六节）：门光星大月十二、纳猫乙丑、安葬补判重丧等、七个入口补判原文已列忌项；相对 1.7.0 每个变化都须由这几条解释，婚嫁不变。
 *    （第 2、3 项只比对两边都有的事项，以 1.7.0 基线为终点；1.8.0 的变化由第 9 项解释。）
 *    出现解释不了的变化，测试失败。有意修正规则时，先按 docs/rules/RULE_PROCESS.md 升版本、记 CHANGES.md，
 *    再用 MAKE_BASELINE=1 重做新版本基线（旧基线保留），不要直接改断言。
 */
import base from './fixtures/baseline-yuxiaji-compat-1.43.0.json';
import v1420 from './fixtures/baseline-yuxiaji-compat-1.42.0.json';
import v1280 from './fixtures/baseline-yuxiaji-compat-1.28.0.json';
import v1270 from './fixtures/baseline-yuxiaji-compat-1.27.0.json';
import v1260 from './fixtures/baseline-yuxiaji-compat-1.26.0.json';
import v1250 from './fixtures/baseline-yuxiaji-compat-1.25.0.json';
import v1240 from './fixtures/baseline-yuxiaji-compat-1.24.0.json';
import v1230 from './fixtures/baseline-yuxiaji-compat-1.23.0.json';
import v1220 from './fixtures/baseline-yuxiaji-compat-1.22.0.json';
import v1210 from './fixtures/baseline-yuxiaji-compat-1.21.0.json';
import v1200 from './fixtures/baseline-yuxiaji-compat-1.20.0.json';
import v1190 from './fixtures/baseline-yuxiaji-compat-1.19.0.json';
import v1180 from './fixtures/baseline-yuxiaji-compat-1.18.0.json';
import v1170 from './fixtures/baseline-yuxiaji-compat-1.17.0.json';
import v1160 from './fixtures/baseline-yuxiaji-compat-1.16.0.json';
import v1150 from './fixtures/baseline-yuxiaji-compat-1.15.0.json';
import v1140 from './fixtures/baseline-yuxiaji-compat-1.14.0.json';
import v1130 from './fixtures/baseline-yuxiaji-compat-1.13.0.json';
import v1120 from './fixtures/baseline-yuxiaji-compat-1.12.0.json';
import v1110 from './fixtures/baseline-yuxiaji-compat-1.11.0.json';
import v1100 from './fixtures/baseline-yuxiaji-compat-1.10.0.json';
import v190 from './fixtures/baseline-yuxiaji-compat-1.9.0.json';
import v180 from './fixtures/baseline-yuxiaji-compat-1.8.0.json';
import v170 from './fixtures/baseline-yuxiaji-compat-1.7.0.json';
import v160 from './fixtures/baseline-yuxiaji-compat-1.6.0.json';
import v150 from './fixtures/baseline-yuxiaji-compat-1.5.0.json';
import v140 from './fixtures/baseline-yuxiaji-compat-1.4.0.json';
import v130 from './fixtures/baseline-yuxiaji-compat-1.3.0.json';
import v120 from './fixtures/baseline-yuxiaji-compat-1.2.0.json';
import prev from './fixtures/baseline-yuxiaji-compat-1.1.0.json';
import old from './fixtures/baseline-meihua-1549c7c.json';
import { EVENT_LIST, RULESET, ruleOf, type EventId } from '../src/domain/almanacShared';
import { b050Of } from '../server/b050';
import { eventMonth, leafOf, monthCells } from '../server/almanac';
import { baishiJi, coupleChecks, dayFacts, dayHuangHei, jieInHours, judge, judgeMarriage, wangGuiOf } from '../server/yuxiaji';
import { aoTitou, duizhaoOf } from '../server/duizhao';
import { shichenOf, wubuyu } from '../server/shichen';

/** 1.29.0 起另有《剋择讲义》三级的项或按事另忌的时辰（R-YXJ-1S0-001、009）。 */
/** 1.32.0（D-0028 Q21）起杨公忌六月去掉初二：旧版本的变化在这天仍按当时的杨公忌认。 */
const yg62 = (d: string) => { const f = dayFacts(d); return Math.abs(f.lunarMonth) === 6 && f.lunarDay === 2; };
const b050Later = (id: string, d: string) => { const b = b050Of(ruleOf(id as EventId), dayFacts(d)); return b.veto.length + b.down.length > 0 || ['dongtu', 'pochou', 'shangliang', 'rulian', 'kaiye', 'xietu'].includes(ruleOf(id as EventId)) || later139(id, d); };
/** 1.39.0（R-YXJ-2C0-001）：受封补算的黑道、受死、休废、灭没，现行「为什么」里多出来的。 */
const later139 = (id: string, d: string) => id === 'shoufeng' && judge('shoufeng', d).ji.some((x) => /^(黑道日|受死日|正四废日|灭没日)（?.*袭爵受封所忌/.test(x));
/** 1.2.0 的两条改动能否解释某日某事的变化。 */
function explain120(event: string, date: string): string | null {
  const f = dayFacts(date);
  if (['qiyue', 'shoucai', 'caiyi'].includes(event) && Math.abs(f.lunarMonth) === 1 && [21, 27].includes(f.lunarDay)) return '正月短星二十七→二十一';
  if (event === 'dongtu' && judge('dongtu', date).ji.some((x) => /^(土符日|天贼日|土王用事后)/.test(x))) return '动土加忌土符、天贼、土王用事后';
  return null;
}

const code = (l: string) => (l === '上吉' ? 'S' : l === '吉' ? 'Y' : 'X');
const zcode = (t?: string) => ({ 上吉: 'A', 次吉: 'B', 平: 'P', 凶: 'X', 大凶: 'Z' } as Record<string, string>)[t ?? ''] ?? '?';
const months = Object.keys(base.events.banjia);
// 整个文件同步算 90 多秒；每条测试后让出一次事件循环，免得测试进程的通信超时（「Timeout calling onTaskUpdate」）
afterEach(() => new Promise((r) => setTimeout(r)));
/** 十二「节」：交节即换月建。 */
const JIE = new Set(['立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪', '小寒']);

describe(`现行规则集 ${RULESET.id}@${RULESET.version} 与其基线一致`, () => {
  it('基线文件对应现行版本', () => {
    expect(base.ruleset).toBe(`${RULESET.id}@${RULESET.version}`);
    expect(months).toHaveLength(48);
  });
  for (const e of EVENT_LIST) {
    if (e.id === 'jiaqu') continue;
    it(`${e.label}: every day's level`, () => {
      const want = (base.events as Record<string, Record<string, string>>)[e.id];
      const wantZ = (base.zonghe as Record<string, Record<string, string>>)[e.id];
      for (const mo of months) {
        const ds = eventMonth(mo, e.id as EventId).days;
        expect(ds.map((d) => code(d.level)).join(''), `${e.id} ${mo}`).toBe(want[mo]);
        expect(ds.map((d) => zcode(d.zonghe?.tier)).join(''), `综合 ${e.id} ${mo}`).toBe(wantZ[mo]);
      }
    });
  }
  it('婚嫁: three couples, every day', () => {
    for (const [pair, byMonth] of Object.entries(base.jiaqu)) {
      const couple = { bride: [...pair][0], groom: [...pair][1] };
      for (const mo of months) {
        const ds = eventMonth(mo, 'jiaqu', couple).days;
        expect(ds.map((d) => code(d.level)).join(''), `${pair} ${mo}`).toBe((byMonth as Record<string, string>)[mo]);
        expect(ds.map((d) => zcode(d.zonghe?.tier)).join(''), `综合 ${pair} ${mo}`).toBe((base.zongheJiaqu as Record<string, Record<string, string>>)[pair][mo]);
      }
    }
  });
  it('撕页与月历', () => {
    // 时令（wu：数九、七十二候）只是资料、不判吉凶，不进基线，另由 round17-W 对
    for (const leaf of base.leaves) expect({ ...leafOf(leaf.date), wu: undefined }).toEqual(leaf);
    expect(monthCells('2026-12')).toEqual(base.cells);
  });
  it('2026 年 12 月搬家入宅候选仍为 5、8、18 日', () => {
    expect(eventMonth('2026-12', 'banjia').days.filter((d) => d.level !== '忌').map((d) => d.date)).toEqual(['2026-12-05', '2026-12-08', '2026-12-18']);
  });
});

describe('相对 1.0.0（原问卦 App）的变化全部可解释', () => {
  type Change = { event: string; date: string; from: string; to: string; why: string };
  const changes: Change[] = [];
  const explain = (event: string, date: string): string | null => {
    const f = dayFacts(date);
    if (JIE.has(f.jieqi)) return `交节日（${f.jieqi}）按新月建`;
    if (event === 'banjia' && f.ganzhi === '壬戌') return '壬成认作壬戌';
    return explain120(event, date);
  };
  const collect = (event: string, want: Record<string, string>, was: Record<string, string>) => {
    for (const mo of months) {
      const a = was[mo];
      const b = want[mo];
      for (let i = 0; i < b.length; i++)
        if (a[i] !== b[i]) {
          const date = `${mo}-${String(i + 1).padStart(2, '0')}`;
          changes.push({ event, date, from: a[i], to: b[i], why: explain(event.split(':')[0], date) ?? '未解释' });
        }
    }
  };
  for (const id of Object.keys(v170.events).filter((k) => k in old.events)) collect(id, (v170.events as Record<string, Record<string, string>>)[id], (old.events as Record<string, Record<string, string>>)[id]);
  for (const pair of Object.keys(v170.jiaqu)) collect(`jiaqu:${pair}`, (v170.jiaqu as Record<string, Record<string, string>>)[pair], (old.jiaqu as Record<string, Record<string, string>>)[pair]);

  it('每一个变化都由 1.1.0、1.2.0 的改动解释', () => {
    expect(changes.filter((c) => c.why === '未解释')).toEqual([]);
    expect(changes.length).toBeGreaterThan(0);
  });
  it('壬戌日搬家入宅：2027-02-12、2027-08-11 由「不在表内」变为可选', () => {
    const qx = changes.filter((c) => c.why === '壬成认作壬戌');
    expect(qx.map((c) => c.date)).toEqual(expect.arrayContaining(['2027-02-12', '2027-08-11']));
    for (const c of qx) expect(c.from).toBe('X');
  });
  it('2026-12-07 大雪当天：月建由亥改为子，与建除一致', () => {
    const f = dayFacts('2026-12-07');
    expect(f.monthZhi).toBe('子');
    expect(f.jianchu).toBe('平');
    expect(dayFacts('2027-02-04').yearGan + dayFacts('2027-02-04').yearZhi).toBe('丁未'); // 立春当天即新年
  });
});

describe('相对 1.1.0 的变化只由 1.2.0 的两条改动解释', () => {
  type Change = { event: string; date: string; from: string; to: string; why: string };
  const changes: Change[] = [];
  const collect = (event: string, want: Record<string, string>, was: Record<string, string>) => {
    for (const mo of months)
      for (let i = 0; i < want[mo].length; i++)
        if (was[mo][i] !== want[mo][i]) {
          const date = `${mo}-${String(i + 1).padStart(2, '0')}`;
          changes.push({ event, date, from: was[mo][i], to: want[mo][i], why: explain120(event.split(':')[0], date) ?? '未解释' });
        }
  };
  for (const id of Object.keys(v170.events).filter((k) => k in prev.events)) collect(id, (v170.events as Record<string, Record<string, string>>)[id], (prev.events as Record<string, Record<string, string>>)[id]);
  for (const pair of Object.keys(v170.jiaqu)) collect(`jiaqu:${pair}`, (v170.jiaqu as Record<string, Record<string, string>>)[pair], (prev.jiaqu as Record<string, Record<string, string>>)[pair]);

  it('全部可解释，且只涉及签约、收账、裁衣、动土', () => {
    expect(changes.filter((c) => c.why === '未解释')).toEqual([]);
    expect(new Set(changes.map((c) => c.event))).toEqual(new Set(['qiyue', 'shoucai', 'caiyi', 'dongtu']));
  });
  it('动土只会由可用变忌；正月短星两日互换', () => {
    for (const c of changes.filter((c) => c.event === 'dongtu')) expect(c.to).toBe('X');
    expect(changes).toEqual(expect.arrayContaining([
      expect.objectContaining({ event: 'qiyue', date: '2027-02-26', from: 'S', to: 'X' }),
      expect.objectContaining({ event: 'qiyue', date: '2027-03-04', from: 'X', to: 'Y' }),
    ]));
  });
});

describe('1.3.0 起只新增入口：原有入口与婚嫁结论与 1.2.0 逐日相同', () => {
  it('原有 13 个单项用事', () => {
    for (const id of Object.keys(v120.events)) expect((v130.events as Record<string, unknown>)[id], id).toEqual((v120.events as Record<string, unknown>)[id]);
  });
  it('婚嫁三对生肖', () => expect(v130.jiaqu).toEqual(v120.jiaqu));
  it('新增 10 个入口都在基线里', () => {
    for (const id of ['dinghun', 'shangliang', 'xiuzao', 'anzao', 'anmen', 'jizao', 'qiuyi', 'titou', 'anzang', 'chuling']) expect(Object.keys(v130.events)).toContain(id);
  });
});

describe('1.4.0：相对 1.3.0 只有上梁的乙巳日变化（「乙己」认作「乙巳」）', () => {
  const changed: string[] = [];
  for (const [id, byMonth] of Object.entries(v140.events as Record<string, Record<string, string>>))
    for (const mo of months) {
      const was = (v130.events as Record<string, Record<string, string>>)[id][mo];
      for (let i = 0; i < byMonth[mo].length; i++) if (byMonth[mo][i] !== was[i]) changed.push(`${id} ${mo}-${String(i + 1).padStart(2, '0')}`);
    }
  it('变化全在上梁的乙巳日，且有变化', () => {
    expect(changed.length).toBeGreaterThan(0);
    for (const c of changed) {
      const [id, date] = c.split(' ');
      expect(id, c).toBe('shangliang');
      expect(dayFacts(date).ganzhi, c).toBe('乙巳');
    }
  });
  it('婚嫁不变', () => expect(v140.jiaqu).toEqual(v130.jiaqu));
});

describe('1.5.0：原有入口等级与 1.4.0 逐日相同（丁巳补收为大偷修日，但丁巳日九星恒值立早／妖星／惑星，修造仍忌），另新增 16 个入口', () => {
  const changed: string[] = [];
  for (const id of Object.keys(v140.events))
    for (const mo of months) {
      const now = (v150.events as Record<string, Record<string, string>>)[id][mo];
      const was = (v140.events as Record<string, Record<string, string>>)[id][mo];
      for (let i = 0; i < now.length; i++) if (now[i] !== was[i]) changed.push(`${id} ${mo}-${String(i + 1).padStart(2, '0')}`);
    }
  it('原有入口等级逐日不变', () => expect(changed).toEqual([]));
  it('丁巳日理由里出现大偷修日（2027-10-05）', () => {
    expect(dayFacts('2027-10-05').ganzhi).toBe('丁巳');
    expect(judge('xiuzao', '2027-10-05').reasons).toContain('丁巳日为大偷修日（凶神朝天，修造大吉）');
  });
  it('婚嫁不变；新增 16 个入口都在基线里', () => {
    expect(v150.jiaqu).toEqual(v140.jiaqu);
    for (const id of ['guanji', 'qiusi', 'fenjia', 'jiechu', 'namao', 'naquan', 'zaizhong', 'maima', 'maoniu', 'xingchuan', 'xiuchu', 'cangku', 'zuoce', 'chuanjing', 'kaitang', 'famu'])
      expect(Object.keys(v150.events)).toContain(id);
  });
});

describe('1.6.0：相对 1.5.0 只有伐木的壬午日变化（「王午」认作「壬午」）', () => {
  const changed: string[] = [];
  for (const id of Object.keys(v150.events))
    for (const mo of months) {
      const now = (v160.events as Record<string, Record<string, string>>)[id][mo];
      const was = (v150.events as Record<string, Record<string, string>>)[id][mo];
      for (let i = 0; i < now.length; i++) if (now[i] !== was[i]) changed.push(`${id} ${mo}-${String(i + 1).padStart(2, '0')}`);
    }
  it('变化全在伐木的壬午日', () => {
    for (const c of changed) {
      const [id, date] = c.split(' ');
      expect(id, c).toBe('famu');
      expect(dayFacts(date).ganzhi, c).toBe('壬午');
    }
  });
  it('壬午日已在《入山伐木吉日》之列；婚嫁不变', () => {
    expect(dayFacts('2027-03-04').ganzhi).toBe('壬午');
    expect(judge('famu', '2027-03-04').reasons).toContain('壬午日在《入山伐木吉日》之列');
    expect(v160.jiaqu).toEqual(v150.jiaqu);
  });
});

describe('1.7.0：天贼改用通书排法，相对 1.6.0 只有五个入口在新旧天贼日上变化', () => {
  const OLD: Record<string, string> = { 寅: '丑', 卯: '子', 辰: '亥', 巳: '戌', 午: '酉', 未: '申', 申: '未', 酉: '午', 戌: '巳', 亥: '辰', 子: '卯', 丑: '寅' };
  const NEW: Record<string, string> = { 寅: '辰', 卯: '酉', 辰: '寅', 巳: '未', 午: '子', 未: '巳', 申: '戌', 酉: '卯', 戌: '申', 亥: '丑', 子: '午', 丑: '亥' };
  const changed: { id: string; date: string }[] = [];
  for (const id of Object.keys(v160.events))
    for (const mo of months) {
      const now = (v170.events as Record<string, Record<string, string>>)[id][mo];
      const was = (v160.events as Record<string, Record<string, string>>)[id][mo];
      for (let i = 0; i < now.length; i++) if (now[i] !== was[i]) changed.push({ id, date: `${mo}-${String(i + 1).padStart(2, '0')}` });
    }
  it('变化只在动土、上梁、安葬、分家、伐木，且都是新或旧天贼日', () => {
    expect(changed.length).toBeGreaterThan(0);
    for (const c of changed) {
      expect(['dongtu', 'shangliang', 'anzang', 'fenjia', 'famu'], `${c.id} ${c.date}`).toContain(c.id);
      const f = dayFacts(c.date);
      expect(OLD[f.monthZhi] === f.zhi || NEW[f.monthZhi] === f.zhi, `${c.id} ${c.date}`).toBe(true);
    }
  });
  it('婚嫁不变', () => expect(v170.jiaqu).toEqual(v160.jiaqu));
});

describe('1.8.0：相对 1.7.0 的变化全部由 ZHENGLI R18、R20、R22、R26 解释', () => {
  const changed: { id: string; date: string; from: string; to: string }[] = [];
  for (const id of Object.keys(v170.events))
    for (const mo of months) {
      const now = (v180.events as Record<string, Record<string, string>>)[id][mo];
      const was = (v170.events as Record<string, Record<string, string>>)[id][mo];
      for (let i = 0; i < now.length; i++) if (now[i] !== was[i]) changed.push({ id, date: `${mo}-${String(i + 1).padStart(2, '0')}`, from: was[i], to: now[i] });
    }
  const NEW_JI: Record<string, RegExp> = {
    anzang: /^(重丧日|重复日|天罡日|河魁日|阳错日|阴错日)/,
    caiyi: /^(天贼日|火星日)/,
    shangliang: /^正四废日/,
    famu: /^正四废日/,
    ruxue: /^正四废日/,
    dongtu: /^土瘟日/,
    kaitang: /^(天罡日|河魁日|土瘟日)/,
  };
  it('每个变化都可解释', () => {
    expect(changed.length).toBeGreaterThan(0);
    for (const c of changed) {
      const f = dayFacts(c.date);
      const tag = `${c.id} ${c.date} ${c.from}->${c.to}`;
      if (c.id === 'anmen') expect(f.lunarMonthDays === 30 && [11, 12].includes(f.lunarDay), tag).toBe(true);
      else if (c.id === 'namao') expect(f.ganzhi, tag).toBe('乙丑');
      else {
        expect(Object.keys(NEW_JI), tag).toContain(c.id);
        expect(c.to, tag).toBe('X');
        expect(judge(c.id as EventId, c.date).ji.some((x) => NEW_JI[c.id].test(x)), tag).toBe(true);
      }
    }
  });
  it('婚嫁三对生肖等级不变（新增的都是提醒）', () => expect(v180.jiaqu).toEqual(v170.jiaqu));
});

describe('1.9.0：只新增入口，原有入口与婚嫁逐日结论与 1.8.0 相同', () => {
  it('原有入口', () => {
    for (const id of Object.keys(v180.events)) expect((v190.events as Record<string, unknown>)[id], id).toEqual((v180.events as Record<string, unknown>)[id]);
  });
  it('婚嫁三对生肖', () => expect(v190.jiaqu).toEqual(v180.jiaqu));
  it('新增 41 个入口都在基线里', () => expect(Object.keys(v190.events).length - Object.keys(v180.events).length).toBe(41));
});

describe('1.10.0：新增除白蚁灭鼠；造船变化都由火星、天贼、伏断、正四废解释；其余不变', () => {
  const ev = v1100.events as Record<string, Record<string, string>>;
  const old = v190.events as Record<string, Record<string, string>>;
  it('除造船外原有入口不变', () => {
    for (const id of Object.keys(old)) if (id !== 'zaochuan') expect(ev[id], id).toEqual(old[id]);
  });
  it('造船：每个变化都是可用变忌，且由新加四条解释', () => {
    let n = 0;
    for (const mo of Object.keys(old.zaochuan))
      [...old.zaochuan[mo]].forEach((was, i) => {
        const now = ev.zaochuan[mo][i];
        if (now === was) return;
        n++;
        const date = `${mo}-${String(i + 1).padStart(2, '0')}`;
        expect(now, date).toBe('X');
        expect(judge('zaochuan', date).ji.some((x) => /^(火星日|天贼日|伏断日|正四废日)/.test(x)), date).toBe(true);
      });
    expect(n).toBeGreaterThan(0);
  });
  it('婚嫁三对生肖不变；新增 1 个入口', () => {
    expect(v1100.jiaqu).toEqual(v190.jiaqu);
    expect(Object.keys(ev).length - Object.keys(old).length).toBe(1);
  });
});

describe('1.11.0：栽种己亥、开池塘死气、乘船危日、动土天转地转；变化全部可解释', () => {
  const ev = v1110.events as Record<string, Record<string, string>>;
  const old = v1100.events as Record<string, Record<string, string>>;
  const why: Record<string, (date: string, was: string, now: string) => boolean> = {
    zaizhong: (d, was, now) => dayFacts(d).ganzhi === '己亥' && was === 'X' && now !== 'X',
    kaitang: (d, _was, now) => now === 'X' && judge('kaitang', d).ji.some((x) => x.startsWith('死气日')),
    xingchuan: (d, _was, now) => now === 'X' && dayFacts(d).jianchu === '危',
    dongtu: (d, _was, now) => now === 'X' && judge('dongtu', d).ji.some((x) => /^(天转|地转)日/.test(x)),
  };
  it('只有这四个入口变化，且每个变化都由对应改动解释', () => {
    const changed = new Set<string>();
    for (const id of Object.keys(old))
      for (const mo of Object.keys(old[id]))
        [...old[id][mo]].forEach((was, i) => {
          const now = ev[id][mo][i];
          if (now === was) return;
          changed.add(id);
          const date = `${mo}-${String(i + 1).padStart(2, '0')}`;
          expect(why[id]?.(date, was, now), `${id} ${date} ${was}→${now}`).toBe(true);
        });
    expect([...changed].sort()).toEqual(expect.arrayContaining(['kaitang', 'xingchuan', 'zaizhong']));
  });
  it('婚嫁三对生肖不变（新加的都是提醒）', () => expect(v1110.jiaqu).toEqual(v1100.jiaqu));
});

describe('1.12.0：只新增 24 个入口（《鳌头通书》），原有入口与婚嫁不变', () => {
  const ev = v1120.events as Record<string, Record<string, string>>;
  const old = v1110.events as Record<string, Record<string, string>>;
  it('原有入口逐日不变', () => {
    for (const id of Object.keys(old)) expect(ev[id], id).toEqual(old[id]);
  });
  it('婚嫁不变；新增 24 个', () => {
    expect(v1120.jiaqu).toEqual(v1110.jiaqu);
    expect(Object.keys(ev).length - Object.keys(old).length).toBe(24);
  });
});

describe('1.13.0：综合评级只加综合等级，《玉匣记》专项逐日不变', () => {
  it('原有入口与婚嫁的玉匣记等级与 1.12.0 相同', () => {
    expect(v1130.events).toEqual(v1120.events);
    expect(v1130.jiaqu).toEqual(v1120.jiaqu);
  });
  it('每个入口每天都有综合等级', () => {
    for (const byMonth of Object.values(v1130.zonghe as Record<string, Record<string, string>>)) for (const s of Object.values(byMonth)) expect(s).toMatch(/^[ABPXZ]+$/);
  });
});

describe('1.14.0：只改综合等级的计票（D-0010），《玉匣记》专项逐日不变', () => {
  it('原有入口与婚嫁的玉匣记等级与 1.13.0 相同', () => {
    expect(v1140.events).toEqual(v1130.events);
    expect(v1140.jiaqu).toEqual(v1130.jiaqu);
  });
  it('每个入口每天都有综合等级，且有变化', () => {
    const z = v1140.zonghe as Record<string, Record<string, string>>;
    for (const byMonth of Object.values(z)) for (const s of Object.values(byMonth)) expect(s).toMatch(/^[ABPXZ]+$/);
    expect(z).not.toEqual(v1130.zonghe);
  });
});

describe('1.15.0：相主扶山（D-0011）只在填了事主生年或坐山时起作用；不填与 1.14.0 逐日相同', () => {
  it('玉匣记专项、综合等级、婚嫁、撕页都与 1.14.0 相同', () => {
    expect(v1150.events).toEqual(v1140.events);
    expect(v1150.jiaqu).toEqual(v1140.jiaqu);
    expect(v1150.zonghe).toEqual(v1140.zonghe);
    expect(v1150.zongheJiaqu).toEqual(v1140.zongheJiaqu);
    expect(v1150.leaves).toEqual(v1140.leaves);
  });
});

describe('1.16.0：相主扶山修订（D-0012）只在填了「我家」资料时起作用；不填与 1.15.0 逐日相同', () => {
  it('玉匣记专项、综合等级、婚嫁、撕页都与 1.15.0 相同', () => {
    expect(v1160.events).toEqual(v1150.events);
    expect(v1160.jiaqu).toEqual(v1150.jiaqu);
    expect(v1160.zonghe).toEqual(v1150.zonghe);
    expect(v1160.zongheJiaqu).toEqual(v1150.zongheJiaqu);
    expect(v1160.leaves).toEqual(v1150.leaves);
  });
});

describe('1.17.0：年克山家、阴府改稍有不利（D-0013），只在填了坐向时起作用；不填与 1.16.0 逐日相同', () => {
  it('玉匣记专项、综合等级、婚嫁、撕页都与 1.16.0 相同', () => {
    expect(v1170.events).toEqual(v1160.events);
    expect(v1170.jiaqu).toEqual(v1160.jiaqu);
    expect(v1170.zonghe).toEqual(v1160.zonghe);
    expect(v1170.zongheJiaqu).toEqual(v1160.zongheJiaqu);
    expect(v1170.leaves).toEqual(v1160.leaves);
  });
});

describe('1.18.0：只改时辰（D-0014），日子等级与 1.17.0 逐日相同', () => {
  it('玉匣记专项、综合等级、婚嫁、撕页、月历都与 1.17.0 相同', () => {
    expect(v1180.events).toEqual(v1170.events);
    expect(v1180.jiaqu).toEqual(v1170.jiaqu);
    expect(v1180.zonghe).toEqual(v1170.zonghe);
    expect(v1180.zongheJiaqu).toEqual(v1170.zongheJiaqu);
    expect(v1180.leaves).toEqual(v1170.leaves);
    expect(v1180.cells).toEqual(v1170.cells);
  });
  it('2026-12 每天十二时辰等级与快照相同（今日、搬家入宅）', () => {
    const code = (v: string) => ({ 大吉: 'A', 吉: 'Y', 次吉: 'B', 平: 'P', 凶: 'X', 大凶: 'Z' } as Record<string, string>)[v];
    const month = (e?: 'banjia') => Array.from({ length: 31 }, (_, i) => shichenOf(`2026-12-${String(i + 1).padStart(2, '0')}`, e).hours.map((h) => code(h.verdict)).join(''));
    expect(month()).toEqual(base.hours2026_12.today);
    expect(month('banjia')).toEqual(base.hours2026_12.banjia);
  });
});

describe('1.19.0：搬家、安床、安灶的坐向年家忌只提醒（D-0016），不填资料与 1.18.0 逐日相同', () => {
  it('玉匣记专项、综合等级、婚嫁、撕页、月历、十二时辰都与 1.18.0 相同', () => {
    expect(v1190.events).toEqual(v1180.events);
    expect(v1190.jiaqu).toEqual(v1180.jiaqu);
    expect(v1190.zonghe).toEqual(v1180.zonghe);
    expect(v1190.zongheJiaqu).toEqual(v1180.zongheJiaqu);
    expect(v1190.leaves).toEqual(v1180.leaves);
    expect(v1190.cells).toEqual(v1180.cells);
    expect(v1190.hours2026_12).toEqual(v1180.hours2026_12);
  });
});

describe('1.20.0：婚嫁看新人（D-0018），只改带生肖的婚嫁综合等级', () => {
  it('玉匣记专项、不带生肖的综合等级、撕页、月历、十二时辰都与 1.19.0 相同；带生肖的婚嫁有变化', () => {
    expect(v1200.events).toEqual(v1190.events);
    expect(v1200.jiaqu).toEqual(v1190.jiaqu);
    expect(v1200.zonghe).toEqual(v1190.zonghe);
    expect(v1200.leaves).toEqual(v1190.leaves);
    expect(v1200.cells).toEqual(v1190.cells);
    expect(v1200.hours2026_12).toEqual(v1190.hours2026_12);
    expect(v1200.zongheJiaqu).not.toEqual(v1190.zongheJiaqu);
  });
});

describe('1.21.0：杨公忌、青龙黄黑道、婚嫁加项、时破五不遇（D-0019）；变化全部可解释', () => {
  const Z = ['A', 'B', 'P', 'X', 'Z'];
  const down = (c: string) => (Z.indexOf(c) <= 2 ? Z[Z.indexOf(c) + 1] : c);
  // 按日期缓存：原来逐事逐日重算历法约 15 万次，同步跑 30 多秒，会卡住测试进程的通信（断言不变）
  const ygjMemo = new Map<string, boolean>();
  const ygj = (d: string) => ygjMemo.get(d) ?? ygjMemo.set(d, yg62(d) || baishiJi(dayFacts(d)).some((w) => w.name === '杨公忌日')).get(d)!;
  const dates = (mo: string, n: number) => Array.from({ length: n }, (_, i) => `${mo}-${String(i + 1).padStart(2, '0')}`);
  it('《玉匣记》专项逐日不变', () => {
    expect(v1210.events).toEqual(v1200.events);
    expect(v1210.jiaqu).toEqual(v1200.jiaqu);
  });
  // 逐日逐事算 15 万次历法，机器忙时会超过默认 30 秒（断言不变）
  it('不带生肖的综合等级：只在杨公忌日变，且恰好降一等（到凶为止）', { timeout: 120_000 }, () => {
    let n = 0;
    for (const [id, byMonth] of Object.entries(v1210.zonghe as Record<string, Record<string, string>>))
      for (const mo of months)
        dates(mo, byMonth[mo].length).forEach((d, i) => {
          const was = (v1200.zonghe as Record<string, Record<string, string>>)[id][mo][i];
          const now = byMonth[mo][i];
          if (ygj(d)) expect(now, `${id} ${d}`).toBe(down(was));
          else expect(now, `${id} ${d}`).toBe(was);
          if (now !== was) n++;
        });
    expect(n).toBeGreaterThan(0);
  });
  it('带生肖的婚嫁：只会变差，且每个变化都有杨公忌、新加项或两项以上降等可解释', () => {
    let n = 0;
    for (const [pair, byMonth] of Object.entries(v1210.zongheJiaqu as Record<string, Record<string, string>>)) {
      const c = { bride: [...pair][0], groom: [...pair][1] };
      for (const mo of months)
        dates(mo, byMonth[mo].length).forEach((d, i) => {
          const was = (v1200.zongheJiaqu as Record<string, Record<string, string>>)[pair][mo][i];
          const now = byMonth[mo][i];
          if (now === was) return;
          n++;
          expect(Z.indexOf(now), `${pair} ${d}`).toBeGreaterThan(Z.indexOf(was));
          // 1.40.0 起婚凶年、太岁冲、六害挪到 tips（只提醒）；1.21.0 时它们都是降等项，这里照当时合起来认
          const h0 = coupleChecks(dayFacts(d), c);
          const hun = { minor: [...h0.minor, ...h0.tips] };
          const why = ygj(d) || hun.minor.length >= 2 || hun.minor.some((x) => /太岁冲|相害|剋择讲义/.test(x));
          expect(why, `${pair} ${d} ${hun.minor.join('；')}`).toBe(true);
        });
    }
    expect(n).toBeGreaterThan(0);
  });
  it('撕页、月历：黄黑道改青龙起例（2026-12-07 乙卯为玉堂黄道）', () => {
    expect(dayHuangHei(dayFacts('2026-12-07'))).toEqual({ label: '黄道', shen: '玉堂' });
    for (const c of v1210.cells) expect(c.huangdao, c.date).toBe(dayHuangHei(dayFacts(c.date)).label === '黄道');
    for (const l of v1210.leaves) expect(l.huangHei, l.date).toBe(dayHuangHei(dayFacts(l.date)).label);
  });
  it('十二时辰：每个变化都由时破（最多凶）或五不遇（降一等）解释', () => {
    const H = ['A', 'Y', 'B', 'P', 'X', 'Z'];
    let n = 0;
    for (const key of ['today', 'banjia'] as const)
      (v1210.hours2026_12[key] as string[]).forEach((row, k) => {
        const d = `2026-12-${String(k + 1).padStart(2, '0')}`;
        const f = dayFacts(d);
        const hs = shichenOf(d, key === 'banjia' ? 'banjia' : undefined).hours;
        [...row].forEach((now, i) => {
          let v = H.indexOf((v1200.hours2026_12[key] as string[])[k][i]);
          const tianmen = hs[i].good.some((x) => x.startsWith('贵人登天门'));
          if (wubuyu(f.gan, i) && !tianmen && v < 4) v++;
          if ('子丑寅卯辰巳午未申酉戌亥'[(i + 6) % 12] === f.zhi) v = Math.max(v, 4);
          expect(now, `${key} ${d} ${i}`).toBe(H[v]);
          if (now !== (v1200.hours2026_12[key] as string[])[k][i]) n++;
        });
      });
    expect(n).toBeGreaterThan(0);
  });
});

describe('1.22.0：只新增剃胎头、满月酒（R-YXJ-1L0-001），其余逐日与 1.21.0 完全相同', () => {
  const NEW = { titai: 'titou', manyue: 'yanke' } as const;
  const without = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([k]) => !(k in NEW)));
  it('原有入口、婚嫁、撕页、月历、十二时辰与 1.21.0 相同', () => {
    expect(without(v1220.events)).toEqual(v1210.events);
    expect(without(v1220.zonghe)).toEqual(v1210.zonghe);
    expect(v1220.jiaqu).toEqual(v1210.jiaqu);
    expect(v1220.zongheJiaqu).toEqual(v1210.zongheJiaqu);
    expect(v1220.leaves).toEqual(v1210.leaves);
    expect(v1220.cells).toEqual(v1210.cells);
    expect(v1220.hours2026_12).toEqual(v1210.hours2026_12);
    expect(v1220.banjia2026_12).toEqual(v1210.banjia2026_12);
  });
  it('新增两个入口，逐日等级与所沿用的入口相同', () => {
    expect(Object.keys(v1220.events).length - Object.keys(v1210.events).length).toBe(2);
    for (const [id, from] of Object.entries(NEW)) {
      expect((v1220.events as Record<string, unknown>)[id]).toEqual((v1210.events as Record<string, unknown>)[from]);
      expect((v1220.zonghe as Record<string, unknown>)[id]).toEqual((v1210.zonghe as Record<string, unknown>)[from]);
    }
  });
});

describe('1.23.0：第三轮裁决改规则（D-0020，R-YXJ-1M0-001）；不带「我家」、新人勾选时只有剃胎头初五、三十变', () => {
  const dates = (mo: string, n: number) => Array.from({ length: n }, (_, i) => `${mo}-${String(i + 1).padStart(2, '0')}`);
  it('《玉匣记》专项、婚嫁、撕页、月历、搬家候选、2026-12 十二时辰与 1.22.0 相同', () => {
    expect(v1230.events).toEqual(v1220.events);
    expect(v1230.jiaqu).toEqual(v1220.jiaqu);
    expect(v1230.zongheJiaqu).toEqual(v1220.zongheJiaqu);
    expect(v1230.leaves).toEqual(v1220.leaves);
    expect(v1230.cells).toEqual(v1220.cells);
    expect(v1230.banjia2026_12).toEqual(v1220.banjia2026_12);
    // 交节前按旧月（O-01）：2026-12-07 10:52 交大雪，这一快照里没有时辰因此改等级（巳时本已因五不遇定次吉）
    expect(v1230.hours2026_12).toEqual(v1220.hours2026_12);
  });
  it('综合等级：只有剃胎头在农历初五、三十变，且变后最多算凶（B-29）；其余入口逐日不变', () => {
    let n = 0;
    for (const [id, byMonth] of Object.entries(v1230.zonghe as Record<string, Record<string, string>>))
      for (const mo of months) {
        const was = (v1220.zonghe as Record<string, Record<string, string>>)[id][mo];
        const now = byMonth[mo];
        if (id !== 'titai') {
          expect(now, `${id} ${mo}`).toBe(was);
          continue;
        }
        dates(mo, now.length).forEach((d, i) => {
          const ld = dayFacts(d).lunarDay;
          if (ld === 5 || ld === 30) expect(['X', 'Z'], `${id} ${d}`).toContain(now[i]);
          else expect(now[i], `${id} ${d}`).toBe(was[i]);
          if (now[i] !== was[i]) n++;
        });
      }
    expect(n).toBeGreaterThan(0);
  });
});

describe('1.24.0：剃头《鳌头》一票按卷三剃头篇（D-0020 追加 B-30，R-YXJ-1N0-001）；只在剃头、剃胎头且篇中有说法的日子变', () => {
  const dates = (mo: string, n: number) => Array.from({ length: n }, (_, i) => `${mo}-${String(i + 1).padStart(2, '0')}`);
  const Z = ['A', 'B', 'P', 'X', 'Z'];
  it('《玉匣记》专项、婚嫁、月历、搬家候选、十二时辰与 1.23.0 相同；撕页只有 2027-02-06 忌项多了理发剃头', () => {
    expect(v1240.events).toEqual(v1230.events);
    expect(v1240.jiaqu).toEqual(v1230.jiaqu);
    expect(v1240.zongheJiaqu).toEqual(v1230.zongheJiaqu);
    expect(v1240.cells).toEqual(v1230.cells);
    expect(v1240.banjia2026_12).toEqual(v1230.banjia2026_12);
    expect(v1240.hours2026_12).toEqual(v1230.hours2026_12);
    v1240.leaves.forEach((l, i) => {
      const was = v1230.leaves[i];
      if (l.date !== '2027-02-06') return expect(l).toEqual(was);
      expect({ ...l, ji: [] }).toEqual({ ...was, ji: [] });
      expect(l.ji.filter((x) => x !== '理发剃头')).toEqual(was.ji);
      expect(was.ji).not.toContain('理发剃头');
    });
  });
  it('综合等级：只有剃头两件事变；篇中说忌的日子只会变差、只说宜的只会变好，篇中没说到的不变', () => {
    let n = 0;
    for (const [id, byMonth] of Object.entries(v1240.zonghe as Record<string, Record<string, string>>))
      for (const mo of months) {
        const was = (v1230.zonghe as Record<string, Record<string, string>>)[id][mo];
        const now = byMonth[mo];
        if (id !== 'titou' && id !== 'titai') {
          expect(now, `${id} ${mo}`).toBe(was);
          continue;
        }
        dates(mo, now.length).forEach((d, i) => {
          const f = dayFacts(d);
          const t = aoTitou(f, duizhaoOf(d, 'titou', f).books.find((b) => b.id === 'xieji')!.jishen);
          // 1.32.0（D-0028 Q49）起望日按天文望，1.24.0 当时只认十五
          if (t.ji.filter((x) => !x.startsWith('望日')).length) expect(Z.indexOf(now[i]), `${id} ${d}`).toBeGreaterThanOrEqual(Z.indexOf(was[i]));
          else if (t.yi.length) expect(Z.indexOf(now[i]), `${id} ${d}`).toBeLessThanOrEqual(Z.indexOf(was[i]));
          else expect(now[i], `${id} ${d}`).toBe(was[i]);
          if (now[i] !== was[i]) n++;
        });
      }
    expect(n).toBe(417); // 理发剃头 210 天、剃胎头 207 天（初五、三十另有专项封顶，3 天不变）
  });
});

describe('1.25.0：第四轮裁决（D-0021，R-YXJ-1O0-001）；不带「我家」时只有带生肖的婚嫁变，另新增「室内装修」', () => {
  const dates = (mo: string, n: number) => Array.from({ length: n }, (_, i) => `${mo}-${String(i + 1).padStart(2, '0')}`);
  const without = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'zhuangxiu'));
  it('《玉匣记》专项、不带生肖的综合等级、月历与 1.24.0 相同；室内装修逐日与破土动工相同', () => {
    expect(without(v1250.events)).toEqual(v1240.events);
    expect(without(v1250.zonghe)).toEqual(v1240.zonghe);
    expect((v1250.events as Record<string, unknown>).zhuangxiu).toEqual(v1240.events.dongtu);
    expect((v1250.zonghe as Record<string, unknown>).zhuangxiu).toEqual(v1240.zonghe.dongtu);
    expect(v1250.jiaqu).toEqual(v1240.jiaqu);
    expect(v1250.cells).toEqual(v1240.cells);
  });
  it('十二时辰（R-YXJ-1O0-002）：只变 14 个，都变差——司命入夜不算黄道（戌、子、酉）、时冲月建压过贵人登天门（12-07 巳）', () => {
    const ZHI = '子丑寅卯辰巳午未申酉戌亥';
    const order = ['A', 'B', 'P', 'X', 'Z'];
    const changed: string[] = [];
    for (const k of ['today', 'banjia'] as const)
      v1250.hours2026_12[k].forEach((row, i) =>
        [...row].forEach((c, h) => {
          const was = v1240.hours2026_12[k][i][h];
          if (c === was) return;
          changed.push(`${k} ${i + 1}日${ZHI[h]}`);
          expect(order.indexOf(c), `${k} ${i + 1} ${ZHI[h]}`).toBeGreaterThan(order.indexOf(was));
        }),
      );
    expect(changed).toEqual(['today 6日戌', 'today 7日巳', 'today 13日子', 'today 18日戌', 'today 19日子', 'today 24日戌', 'today 30日酉', 'today 30日戌', 'banjia 6日戌', 'banjia 7日巳', 'banjia 19日子', 'banjia 30日酉', 'banjia 30日戌', 'banjia 31日子']);
  });
  it('撕页：「动土装修」改名「破土动工」，宜忌的事项不变（同级排序键改了，先后可能变）；搬家候选与等级不变', () => {
    const norm = (x: string[]) => x.map((y) => (y === '动土装修' ? '破土动工' : y)).sort();
    v1250.leaves.forEach((l, i) => {
      const was = v1240.leaves[i];
      expect({ ...l, yi: norm(l.yi), ji: norm(l.ji) }, l.date).toEqual({ ...was, yi: norm(was.yi), ji: norm(was.ji) });
    });
    expect(v1250.banjia2026_12.map((d) => [d.date, d.zonghe!.tier])).toEqual(v1240.banjia2026_12.map((d) => [d.date, d.zonghe!.tier]));
  });
  it('带生肖的婚嫁：每个变化都是《玉匣记》只因冲害新人、妨夫主／妨本身月说不宜（F-38，同一条只算一次），且只会变好', () => {
    const Z = ['A', 'B', 'P', 'X', 'Z'];
    let n = 0;
    for (const [pair, byMonth] of Object.entries(v1250.zongheJiaqu as Record<string, Record<string, string>>)) {
      const c = { bride: [...pair][0], groom: [...pair][1] };
      for (const mo of months)
        dates(mo, byMonth[mo].length).forEach((d, i) => {
          const was = (v1240.zongheJiaqu as Record<string, Record<string, string>>)[pair][mo][i];
          const now = byMonth[mo][i];
          if (now === was) return;
          n++;
          expect(Z.indexOf(now), `${pair} ${d}`).toBeLessThan(Z.indexOf(was));
          const jm = judgeMarriage(dayFacts(d), c);
          expect(jm.level, `${pair} ${d}`).toBe('忌');
          expect(jm.ji.every((x) => /^\S{1,2}月妨(夫主|本身)$|日冲(女方|男方)本命|本命相穿（六害）$/.test(x)), `${pair} ${d} ${jm.ji.join('；')}`).toBe(true);
        });
    }
    expect(n).toBe(188);
  });
});

describe('1.26.0：第五轮裁决（D-0022，R-YXJ-1P0-001～009）；变化都由交节当天没有能用的时辰、往亡归忌降等、旬空优先解释', () => {
  const dates = (mo: string, n: number) => Array.from({ length: n }, (_, i) => `${mo}-${String(i + 1).padStart(2, '0')}`);
  const Z = ['A', 'B', 'P', 'X', 'Z'];
  const down = (c: string) => (Z.indexOf(c) <= 2 ? Z[Z.indexOf(c) + 1] : c);
  it('《玉匣记》专项、带生肖的婚嫁、撕页、月历、搬家候选与 1.25.0 相同', () => {
    expect(v1260.events).toEqual(v1250.events);
    expect(v1260.jiaqu).toEqual(v1250.jiaqu);
    expect(v1260.zongheJiaqu).toEqual(v1250.zongheJiaqu);
    expect(v1260.leaves).toEqual(v1250.leaves);
    expect(v1260.cells).toEqual(v1250.cells);
    expect(v1260.banjia2026_12.map((d) => [d.date, d.zonghe!.tier])).toEqual(v1250.banjia2026_12.map((d) => [d.date, d.zonghe!.tier]));
  });
  it('综合等级：每个变化都是交节当天（封顶「平」）或出行往亡归忌、搬家往亡（降一等），共 307 个', { timeout: 120_000 }, () => {
    const memo = new Map<string, { jie: boolean; wg: string[] }>();
    // 1.27.0 起 wangGuiOf 另给气往亡，1.26.0 没有
    const at = (d: string) => memo.get(d) ?? memo.set(d, { jie: !!jieInHours(d), wg: wangGuiOf(dayFacts(d)).filter((x) => x !== '气往亡') }).get(d)!;
    let n = 0;
    for (const [id, byMonth] of Object.entries(v1260.zonghe as Record<string, Record<string, string>>))
      for (const mo of months)
        dates(mo, byMonth[mo].length).forEach((d, i) => {
          const was = (v1250.zonghe as Record<string, Record<string, string>>)[id][mo][i];
          const now = byMonth[mo][i];
          const { jie, wg } = at(d);
          const wgDown = id === 'chuxing' ? wg.length > 0 : id === 'banjia' && wg.includes('往亡');
          const want = wgDown ? down(was) : was;
          if (jie && now !== want) expect([now, Z.indexOf(want) < 2], `${id} ${d}`).toEqual(['P', true]);
          else expect(now, `${id} ${d}`).toBe(want);
          if (now !== was) n++;
        });
    expect(n).toBe(307);
  });
  it('十二时辰：只变搬家 12-06 子时、12-07 丑时（入宅逢旬空，旬空优先于贵人登天门），都变差', () => {
    const ZHI = '子丑寅卯辰巳午未申酉戌亥';
    const changed: string[] = [];
    for (const k of ['today', 'banjia'] as const)
      v1260.hours2026_12[k].forEach((row, i) =>
        [...row].forEach((c, h) => {
          if (c !== v1250.hours2026_12[k][i][h]) changed.push(`${k} ${i + 1}日${ZHI[h]}`);
        }),
      );
    expect(changed).toEqual(['banjia 6日子', 'banjia 7日丑']);
    for (const [d, z] of [['2026-12-06', '子'], ['2026-12-07', '丑']]) {
      const h = shichenOf(d, 'banjia').hours.find((x) => x.zhi === z)!;
      expect(h.good.some((x) => x.startsWith('贵人登天门')) && h.bad.some((x) => x.startsWith('旬中空亡')), d).toBe(true);
      expect(h.verdict).toBe('凶');
    }
  });
});

describe('1.27.0：第六轮裁决（D-0023，R-YXJ-1Q0-001～010）；变化都由月忌杨公小事不算忌、时段里没有能用的时辰、往亡气往亡归忌降等解释', () => {
  const dates = (mo: string, n: number) => Array.from({ length: n }, (_, i) => `${mo}-${String(i + 1).padStart(2, '0')}`);
  const Z = ['A', 'B', 'P', 'X', 'Z'];
  it('《玉匣记》专项、婚嫁专项、月历、搬家候选、十二时辰与 1.26.0 相同；撕页只多 tiers', () => {
    expect(v1270.events).toEqual(v1260.events);
    expect(v1270.jiaqu).toEqual(v1260.jiaqu);
    expect(v1270.cells).toEqual(v1260.cells);
    expect(v1270.hours2026_12).toEqual(v1260.hours2026_12);
    expect(v1270.banjia2026_12.map((d) => [d.date, d.zonghe!.tier])).toEqual(v1260.banjia2026_12.map((d) => [d.date, d.zonghe!.tier]));
    expect(v1270.leaves.map((l) => { const { tiers, ...x } = l as typeof l & { tiers?: unknown }; expect(tiers).toBeTruthy(); return x; })).toEqual(v1260.leaves);
  });
  it('综合等级：每个变化都由三条之一解释，共 779 个（婚嫁三对 9 个：往亡 3、气往亡 6；第六轮回归 A-03 月忌日卷十所宜十事 130 个）', { timeout: 300_000 }, () => {
    let n = 0;
    const check = (id: string, mo: string, was: string, now: string, couple?: { bride: string; groom: string }) => {
      if (was === now) return;
      const ds = eventMonth(mo, id as EventId, couple).days;
      dates(mo, now.length).forEach((d, i) => {
        if (was[i] === now[i]) return;
        n++;
        const why = ds[i].zonghe!.why;
        const soft = why.some((w) => /^(月忌日|杨公忌日)：/.test(w)) || yg62(d);
        const cap = why.some((w) => /^(?:这件事的时段|办这件事的钟点)里没有能用的时辰，最多算「平」$/.test(w));
        const wg = why.some((w) => /^(往亡|气往亡|归忌)\S*日（/.test(w)) && (id !== 'chuxing' || why.some((w) => /气往亡\S*日（/.test(w))) && (id !== 'banjia' || why.some((w) => /(气往亡|归忌)\S*日（/.test(w)));
        if (cap) expect(now[i], `${id} ${d}`).toBe('P');
        else if (soft) expect(Z.indexOf(now[i]) < Z.indexOf(was[i]), `${id} ${d} 变好`).toBe(true);
        // 1.29.0（D-0025）起这天另有《剋择讲义》的项或按事忌时，现行的「为什么」不再只有 1.27.0 那一条（1.27.0 当时的原因仍可从 1.28.0 基线复现）
        else if (!(wg && Z.indexOf(now[i]) > Z.indexOf(was[i]))) expect(b050Later(id, d), `${id} ${d} 往亡归忌降等`).toBe(true);
      });
    };
    for (const [id, byMonth] of Object.entries(v1270.zonghe as Record<string, Record<string, string>>)) for (const mo of months) check(id, mo, (v1260.zonghe as Record<string, Record<string, string>>)[id][mo], byMonth[mo]);
    let nj = 0;
    for (const [pair, byMonth] of Object.entries(v1270.zongheJiaqu as Record<string, Record<string, string>>))
      for (const mo of months) {
        const before = n;
        check('jiaqu', mo, (v1260.zongheJiaqu as Record<string, Record<string, string>>)[pair][mo], byMonth[mo], { bride: [...pair][0], groom: [...pair][1] });
        nj += n - before;
      }
    expect(nj).toBe(9);
    expect(n).toBe(779);
  });
});

/** 1.28.0 相对 1.27.0 的变化（2025–2028，不带「我家」；婚嫁三对 31 个都是董公细判）。 */
const WHY_1280 = { 鳌头合票: 2933, 董公细判: 688, '鳌头合票+董公细判': 26, 破土: 42 };
const NJ_1280 = 31;
const N_1280 = 3689;
describe('1.28.0：第七轮裁决（D-0024，R-YXJ-1R0-001～018）；变化都由鳌头合票、董公细判记票、破土不算安葬解释', () => {
  const dates = (mo: string, n: number) => Array.from({ length: n }, (_, i) => `${mo}-${String(i + 1).padStart(2, '0')}`);
  const NEW = ['rulian', 'chubin', 'bairi'];
  it('《玉匣记》专项（旧入口）、婚嫁专项、月历、2026-12 十二时辰与 1.27.0 相同；新增三个入口，百日宴逐日同满月酒', () => {
    expect(Object.fromEntries(Object.entries(v1280.events).filter(([k]) => !NEW.includes(k)))).toEqual(v1270.events);
    expect(Object.keys(v1280.events).filter((k) => !(k in v1270.events)).sort()).toEqual(['bairi', 'chubin', 'rulian']);
    expect((v1280.events as Record<string, unknown>).bairi).toEqual(v1280.events.manyue);
    expect((v1280.zonghe as Record<string, unknown>).bairi).toEqual(v1280.zonghe.manyue);
    expect(v1280.jiaqu).toEqual(v1270.jiaqu);
    expect(v1280.cells).toEqual(v1270.cells);
    expect(v1280.hours2026_12).toEqual(v1270.hours2026_12);
    expect(v1280.banjia2026_12.map((d) => [d.date, d.zonghe!.tier])).toEqual(v1270.banjia2026_12.map((d) => [d.date, d.zonghe!.tier]));
  });
  it('综合等级：每个变化都由三条之一解释（2025–2028 共 3689 个：单项 3658、婚嫁三对 31 个都是董公细判）', { timeout: 300_000 }, () => {
    let n = 0;
    const why: Record<string, number> = {};
    const check = (id: string, mo: string, was: string, now: string) => {
      if (was === now) return;
      dates(mo, now.length).forEach((d, i) => {
        if (was[i] === now[i]) return;
        n++;
        const dz = duizhaoOf(d, id as EventId);
        const r = [
          dz.books.some((b) => b.one) && '鳌头合票',
          dz.books.some((b) => b.id === 'dong' && b.hits.some((h) => h.startsWith('干支细判'))) && '董公细判',
          id === 'anzang' && dz.books.some((b) => b.note?.includes('不能算它说可以安葬')) && '破土',
        ].filter(Boolean).join('+') ||
          // 1.32.0（D-0028 Q32 K3）起董公宜忌栏与细判同一张词表，点名的事可能先从宜忌栏认出、不再标「干支细判」，按当时口径仍算董公细判
          (dz.books.some((b) => b.id === 'dong' && b.verdict !== '未提') ? '董公细判' : '');
        expect(r, `${id} ${d}`).not.toBe('');
        why[r] = (why[r] ?? 0) + 1;
      });
    };
    for (const [id, byMonth] of Object.entries(v1270.zonghe as Record<string, Record<string, string>>)) for (const mo of months) check(id === 'manyue' ? 'yanke' : id === 'titai' ? 'titou' : id === 'zhuangxiu' ? 'dongtu' : id, mo, byMonth[mo], (v1280.zonghe as Record<string, Record<string, string>>)[id][mo]);
    let nj = 0;
    for (const [pair, byMonth] of Object.entries(v1270.zongheJiaqu as Record<string, Record<string, string>>))
      for (const mo of months) {
        const before = n;
        check('jiaqu', mo, byMonth[mo], (v1280.zongheJiaqu as Record<string, Record<string, string>>)[pair][mo]);
        nj += n - before;
      }
    expect(why).toEqual(WHY_1280);
    expect(nj).toBe(NJ_1280);
    expect(n).toBe(N_1280);
  });
});

it('1.43.0：专项与时辰不变；综合等级只在《臞仙》写和、宁的日子变，宁不降、和不升', () => {
  expect(base.events).toEqual(v1420.events);
  expect(base.jiaqu).toEqual(v1420.jiaqu);
  expect(base.hours2026_12).toEqual(v1420.hours2026_12);
  let n = 0;
  const cmp = (now: Record<string, Record<string, string>>, was: Record<string, Record<string, string>>) => {
    for (const [e, ms] of Object.entries(now)) for (const [mo, s] of Object.entries(ms)) [...s].forEach((c, i) => {
      const o = was[e][mo][i];
      if (c === o) return;
      const at = new Date(Date.parse(`${mo}-01`) + i * 864e5), dayOf = (x: Date) => dayFacts(x.toISOString().slice(0, 10)).monthNo;
      if (dayOf(at) !== dayOf(new Date(+at - 864e5))) return; // 交节那天，交节前的时辰按上个月的表算，两张表都牵连
      n++;
      const g = duizhaoOf(`${mo}-${String(i + 1).padStart(2, '0')}`).books.find((b) => b.id === 'quxian')!.grade!;
      expect(g, `${e} ${mo}-${i + 1} ${o}→${c}`).toMatch('ABPXZ'.indexOf(c) < 'ABPXZ'.indexOf(o) ? /^.宁（上吉）$/ : /^.和（中吉）$/);
    });
  };
  cmp(base.zonghe, v1420.zonghe);
  cmp(base.zongheJiaqu, v1420.zongheJiaqu);
  expect(n).toBeGreaterThan(1000);
});
