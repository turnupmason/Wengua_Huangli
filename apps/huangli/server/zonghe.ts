/**
 * 综合评级与排序（规则集 1.13.0 起；决策记录 docs/decisions/0008-zonghe.md、0010-zonghe-liujia.md）。
 * 六票合看定等级（1.14.0，D-0010）：玉匣记专项、协纪（与诹吉便览合一票）、鳌头、臞仙逐月吉凶日、董公、历学会通；
 * 同一等级内依说宜减说忌的书数、《协纪辨方书》卷十「宜忌等第表」、大吉神、吉凶神数、臞仙等级、黄道、二十八宿依次比较排先后。
 */
import { YUEJI_YI, duizhaoOf, quxianLevel } from './duizhao';
import { classOf, xiangzhuOf, type Zhu } from './xiangzhu';
import { B050_BOOK, b050Ming, b050Of, b050Why } from './b050';
import { EVENTS, TIANZEI, isAnjinFuduan, XIU, XIU_HUN, XIU_ZANG, baishiJi, coupleChecks, dayFacts, dayHuangHei, jieInHours, judge, judgeMarriage, oldMonthFacts, wangGuiOf, type DayFacts } from './yuxiaji';
import { TIERS, TIP_DOWN, tipKind, tipName, type AlmanacDuizhao, type AlmanacZonghe, type Couple, type EventId, type Level, type ZongTier } from '../src/domain/almanacShared';

/** 这一宿对这件事是吉是凶：葬事、婚嫁照歌里单说的，别的照一般吉凶。只管写出来的话，不改等级、先后。 */
const xiuFor = (event: EventId, x: string): '吉' | '凶' => ((classOf(event) === '葬事' ? XIU_ZANG : event === 'jiaqu' ? XIU_HUN : '').includes(x) ? '凶' : XIU[x].luck);

/** 协纪卷十「宜忌等第表」（书页 382）按节气月展开：键为建除日或凶神，值为寅月起十二个月的等第。
 *  由 docs/sources/data/B007-p350-384.json 的 dengdi_table 推出，tests/zonghe.test.ts 逐格对照。 */
export const DENGDI: Record<string, string[]> = {
  平日: '中次 中次 下 上次 中次 下 中 中次 下 上 下 下'.split(' '),
  收日: '上 下 中 中 中次 中 上 中次 中次 中 中次 中次'.split(' '),
  闭日: '下 中次 中次 下 中次 中次 下 中次 中次 下 中次 中次'.split(' '),
  劫煞: '上 中次 上次 中 中次 上次 上 中次 上次 中 中次 上次'.split(' '),
  灾煞: '上次 下下 中 上次 下 中 上次 下下 中 上次 下 中'.split(' '),
  月煞: '下 上次 下 下 中次 下 下 上次 下 下 中次 下'.split(' '),
  月刑: '中次 下 中次 上次 下 下 下 中次 中次 中次 下 中次'.split(' '),
  月害: '中 上次 中 上次 中 上次 上次 上次 中 上次 中 上次'.split(' '),
  月厌: '中 下下 中次 中次 下 中 中 下下 中次 中次 下 中'.split(' '),
  大时: '上 下 上 上 中次 中 上 中次 上 上 中次 中'.split(' '),
  天吏: '中 中次 中次 中 中次 中次 中 中次 中次 中 下 中次'.split(' '),
};
export const DENG = ['上', '上次', '中', '中次', '下', '下下'];
const BIG_DE = ['天赦', '天愿', '天德', '月德', '天德合', '月德合', '母仓'];
/** 降一等，降到「凶」为止（与 1.20.0 婚嫁降等同一写法）。 */
export const down = (t: ZongTier): ZongTier => (TIERS.indexOf(t) <= TIERS.indexOf('平') ? TIERS[TIERS.indexOf(t) + 1] : t);
/** 《玉匣记》婚嫁判语里与新人单算重复的几条：妨夫主、妨本身月，冲、害新人生肖（1.25.0 F-38：同一条只算一次）。 */
const HUN_SAME = /^\S{1,2}月妨(夫主|本身)$|日冲(女方|男方)本命|本命相穿（六害）$/;

/** 1.32.0（D-0028 Q14）：逢冲岁日（日支冲太岁）降一等的九件大事（按规则算，修方、附葬祖坟、室内装修随修造、安葬、破土动工）。 */
const CHONG_SUI = new Set<EventId>(['banjia', 'xiuzao', 'anzang', 'dongtu', 'kaiye', 'chuxing', 'shangren', 'anmen', 'anchuang', 'shangliang', 'shuzhu']); // 1.38.0（R-YXJ-2B0-001 第 2 条）：《玉匣记》上梁篇「忌岁破日」，《鳌头》「岁破日亦不可修造」
const CHONG6 = (z: string) => '子丑寅卯辰巳午未申酉戌亥'[('子丑寅卯辰巳午未申酉戌亥'.indexOf(z) + 6) % 12];
/**
 * 1.32.0（D-0028 Q14、Q22、Q39、Q40、Q43）：几样各降一等的忌（与新人冲刑、《剋择讲义》同一层，排在「我家」之前；每条一句，以「，降一等」结尾，页面「为什么」逐条说）。
 * 赤口按农历月日（正、七月初三起每六日……）；天贼、咸池、六不成按节气月。
 */
export function d28Down(event: EventId, f: DayFacts): string[] {
  const m = f.monthNo - 1;
  const lm = Math.abs(f.lunarMonth);
  return [
    CHONG_SUI.has(event) && CHONG6(f.yearZhi) === f.zhi && `这天的地支冲当年太岁（${f.zhi}冲${f.yearZhi}，叫「冲岁日」），大事古书说要避，降一等`,
    event === 'yanke' && (f.lunarDay - [3, 2, 1, 6, 5, 4][(lm - 1) % 6]) % 6 === 0 && `这天是赤口日（农历${f.lunarLabel}），请客摆酒古书说忌，降一等`,
    event === 'chuxing' && TIANZEI[f.monthZhi] === f.zhi && '这天是天贼日，古书说忌出远门，降一等',
    event === 'anzang' && '房虚昴星'.includes(f.xiu) && `这天${f.xiu}宿值日（「太阳」四宿之一），安葬古书说忌，降一等`,
    event === 'jiebai' && '卯子酉午'[m % 4] === f.zhi && '这天是咸池日，结拜古书说忌，降一等',
    event === 'jiebai' && '寅午戌巳酉丑申子辰亥卯未'[m] === f.zhi && '这天是六不成日，结拜古书说忌，降一等',
    // 1.38.0（R-YXJ-2B0-001 第 5 条，改 D-0028 Q11 只提醒）：《鳌头》《永吉》《选择》种植章都列田痕为忌
    ['zaizhong', 'jingu', 'xiayang', 'zaihe'].includes(event) && (f.lunarMonthDays === 30 ? [6, 8, 22, 23] : [8, 11, 12, 17, 19]).includes(f.lunarDay) && `这天是田痕日（农历${f.lunarLabel}），《鳌头通书》《永吉通书》说忌下种、插秧，降一等`,
  ].filter((x): x is string => !!x);
}

/** 月忌日所宜（定义见 duizhao.ts）。 */
export { YUEJI_YI } from "./duizhao";
/** 杨公忌只管大事（D-0023 第 1 点）：理发、洗浴、看病、考试不降等、不算忌，只提醒。 */
export const YANGGONG_SMALL = new Set<EventId>(['titou', 'muyu', 'qiuyi', 'kaoshi']);
/** 综合评级里不算的百事忌（专项判语照旧）。 */
export const softBaishi = (event: EventId, f: DayFacts): string[] =>
  baishiJi(f).map((w) => w.name).filter((n) => (n === '月忌日' && YUEJI_YI.has(event)) || (n === '杨公忌日' && YANGGONG_SMALL.has(event)));
/** 往亡、气往亡、归忌降一等的事（1.26.0 出行、搬家往亡；1.27.0 D-0023 第 3、4 点：搬家归忌、嫁娶往亡气往亡）。求医只提醒（日子定死）。 */
export const wangGuiDown = (event: EventId, wg: string[]) => (event === 'chuxing' || event === 'banjia' ? wg : event === 'jiaqu' ? wg.filter((x) => x !== '归忌') : []);

/** 出行、搬家逢往亡、气往亡、归忌，和「我家」相合也不升等（1.28.0，D-0024 第 4 点；归忌为同日追加）；src/domain/plain.ts tierTrace 认这一句。 */
export const WANG_NO_UP = '逢往亡、归忌：和我家相合也不升等，降的一等不被相合抵掉';
/** 当日在协纪等第表中的等第（多项并见取最重；都不在表中为 null）。 */
export function dengdiOf(monthNo: number, jianchu: string, xiongshen: string[]): { grade: string | null; by: string[] } {
  const keys = [`${jianchu}日`, ...xiongshen].filter((k) => DENGDI[k]);
  if (!keys.length) return { grade: null, by: [] };
  const worst = Math.max(...keys.map((k) => DENG.indexOf(DENGDI[k][monthNo - 1])));
  return { grade: DENG[worst], by: keys.filter((k) => DENG.indexOf(DENGDI[k][monthNo - 1]) === worst) };
}

/** level：该日《玉匣记》专项判定；dz：该事的诸书对照。 */
/** zhu：事主生年干支与住宅坐山（1.15.0 相主扶山，D-0011）；没填照六票评级。 */
/** relax：婚嫁的降等项前几项不算（只给全年视图列「降一等也能办的周末」作参考，1.23.0 F-06；判定一律传 0）。 */
/** opt.ui：页面上的那件事（新名字沿用旧判定的入口，《剋择讲义》按它自己的表，1.30.0）；opt.zone：办事地时区（日月食、真灭没，D-0026 第 3、4 条）。 */
/** 1.38.0 第 13 条：伏断日本是这件事所宜（断乳、作厕、筑墙；灭白蚁只取暗金伏断），不再挂「伏断日诸事难成」 */
const fdYi = (event: EventId, f: DayFacts) => ['duanru', 'zuoce', 'zhuqiang'].includes(event) || (event === 'chuchong' && isAnjinFuduan(f));
export function zongheOf(date: string, event: EventId, level: Level, f: DayFacts = dayFacts(date), dz: AlmanacDuizhao = duizhaoOf(date, event, f), zhu?: Zhu, couple?: Couple, relax = 0, opt: { ui?: EventId; zone?: string } = {}): AlmanacZonghe {
  // 婚嫁：填了双方生肖时直接看新人（1.20.0，D-0018）——冲、刑新人生肖封顶凶；婚凶年、妨翁姑等月降一等。
  // 订婚定亲也看双方冲、刑（1.25.0，D-0021 第 12 点），不看婚凶年、忌月。
  // 1.25.0（D-0021 第 23 点，F-44）：只知道一方的，只看这一方（coupleChecks 里另一方的各条不算）
  const hun0 = (event === 'jiaqu' || event === 'dinghun') && (couple?.bride || couple?.groom) ? coupleChecks(f, couple!) : null;
  const hun = hun0 && event === 'dinghun' ? { veto: hun0.veto, minor: [], tips: [] } : hun0;
  // 1.25.0（F-38，D-0021 程序错）：《玉匣记》说不宜只因妨夫主／妨本身月、冲害新人的，这几条下面已按新人各算一次，不再记它一票
  if (hun && event === 'jiaqu' && level === '忌') {
    const jm = judgeMarriage(f, couple!);
    if (jm.ji.every((x) => HUN_SAME.test(x))) level = jm.monthClass === '大利' ? '上吉' : '吉';
  }
  // 1.27.0（D-0023 第 1 点）：《玉匣记》说不宜只因月忌（卷十所宜十事）、杨公忌（日常小事）的，这一票按不算这两样重判
  const soft = softBaishi(event, f);
  if (soft.length && level === '忌' && event !== 'jiaqu') {
    const j0 = judge(event, date, couple, f);
    if (j0.level === '忌' && j0.ji.every((x) => soft.includes(x))) level = judge(event, date, couple, f, (n) => soft.includes(n)).level;
  }
  const yes: string[] = [];
  const no: string[] = [];
  // 1.40.0（D-0035 F03 D，R-YXJ-2D0-002）：室内装修不破土，不再借《玉匣记》动土篇记一票（《玉匣记》没有室内装修专篇）
  if (opt.ui !== 'zhuangxiu') (level === '忌' ? no : yes).push('玉匣记');
  for (const b of dz.books) {
    if (b.one) continue; // 1.28.0（D-0024 第 1 点）：《鳌头》逐日表和那一栏的《鳌头》专门名单合成一票（duizhao.ts AO_SLOT）
    if (b.id === 'quxian') {
      const g = (b.grade ?? '').replace(/（.*/, ''), l = quxianLevel(g);
      if (l === '上吉') yes.push(`臞仙（${g}）`);
      else if (l === '凶') no.push(`臞仙（${g}）`);
    } else if (b.verdict === '宜') yes.push(b.short);
    else if (b.verdict === '忌') no.push(b.short);
  }
  // 诹吉便览依协纪逐日编成，与协纪合一票（D-0010）：协纪有宜忌以协纪为准，协纪未提时才记诹吉那一票。
  if (yes.includes('协纪辨方书') || no.includes('协纪辨方书')) for (const l of [yes, no]) if (l.includes('诹吉便览')) l.splice(l.indexOf('诹吉便览'), 1);
  const xj = dz.books.find((b) => b.id === 'xieji')!;
  const buyi = !!xj.buyi || xj.yi.concat(xj.ji).some((t) => /诸事不宜/.test(t));
  const dd = dengdiOf(f.monthNo, f.jianchu, xj.xiongshen);
  const grade = buyi ? '下下' : dd.grade;

  let tier: ZongTier;
  if (grade === '下下' || (no.length >= 3 && yes.length === 0)) tier = '大凶';
  else if (no.length >= yes.length) tier = '凶'; // 宜忌相当从忌（协纪等第「中」以下从忌不从宜）
  else if (no.length) tier = '平';
  else if (level !== '忌' && (yes.length >= 3 || (!dz.mapped && level === '上吉' && yes.length >= 2))) tier = '上吉';
  else tier = '次吉';
  // 《玉匣记》只作一票，不再一票否决。没填生肖时（今日撕页等）仍按旧法：玉匣记作忌的不高于「凶」。
  if (event === 'jiaqu' && !hun && level === '忌' && TIERS.indexOf(tier) < TIERS.indexOf('凶')) tier = '凶';
  // 几部书合看的等级（升降之前；1.27.0 起随结果给出，页面「为什么」从这里起算，不再自己倒推——第六轮 A-26 剃胎头推不出升等）
  const base = tier;
  // 1.29.0（D-0025 第 1 条，R-YXJ-1S0-001）：《剋择讲义》三级——大忌、俗忌另有一部书同说的不能用（封顶凶），只这本书说的俗忌降一等（同一天几样也只降一等），可制只提醒。
  // 和新人冲刑同一层算（src/domain/plain.ts tierTrace 按「，不宜」「，降一等」认）
  const b50 = b050Of(opt.ui ?? event, f, { ...(opt.zone ? { zone: opt.zone } : {}), ...(zhu?.wang ? { wang: true } : {}), ...(zhu?.fen ? { fen: zhu.fen, jian: zhu.jian } : {}) });
  // 1.31.0（D-0027 第 3、5 条）：本命三杀、回头贡杀（要生肖），刑又逢三杀、妻星天官天嗣（要生年干支）与上面同一层（同一天几样也只降一等）
  const bm = b050Ming(opt.ui ?? event, f, zhu, couple);
  const b5 = { ...b50, veto: [...b50.veto, ...bm.veto], down: [...b50.down, ...bm.down] };
  if (hun?.veto.length || b5.veto.length) tier = TIERS[Math.max(TIERS.indexOf(tier), TIERS.indexOf('凶'))];
  // 1.21.0：每一项各降一等（D-0019 第 5、6 条「各降一等」；1.20.0 时几项合降一等），降到「凶」为止
  else {
    for (const _ of (hun?.minor ?? []).slice(relax)) tier = down(tier);
    if (b5.down.length) tier = down(tier);
  }
  const d28 = d28Down(event, f);
  for (const _ of d28) tier = down(tier);
  // 相主扶山（D-0011 Y3、Y4）：否决项封顶「凶」；降等项降一等；命、山都有吉项且无忌项，升一等（只到上吉）。
  const xz = zhu && (zhu.gz || zhu.nv || zhu.shan || zhu.fen || zhu.wang) ? xiangzhuOf(date, event, f, zhu, undefined, opt.ui) : null;
  const wg = wangGuiOf(f);
  // 1.28.0（D-0024 第 4 点及同日追加，R-YXJ-1R0-004）：出行、搬家逢往亡、气往亡、归忌（降一等的那几样），和「我家」相合也不升等——降的那一等不被相合抵掉
  const noUp = (event === 'chuxing' || event === 'banjia') && wangGuiDown(event, wg).length > 0;
  let heldUp = false;
  if (xz && (xz.ming || xz.fushan)) {
    const i = TIERS.indexOf(tier);
    if (xz.veto.length) tier = TIERS[Math.max(i, TIERS.indexOf('凶'))];
    else {
      // 1.23.0（H-04①，D-0020）：山重类（动土、修造等）以坐山为体，没填房子的不因本人生肖升等
      if ((!xz.ming || xz.mingGood) && (xz.cls !== '山重' || (xz.fushan && xz.shanGood)) && (xz.mingGood || xz.shanGood) && (tier === '平' || tier === '次吉')) {
        if (noUp) heldUp = true;
        else tier = TIERS[i - 1];
      }
      // 1.25.0（A-21、F-56，D-0021 程序错）：相合照升，有不利再降一等——「降一等」是比不算这一条时低一等（原来有不利就不升，实际掉两等）
      if (xz.minor.length) tier = down(tier);
    }
  }

  // 杨公忌日降一等（1.21.0，D-0019 第 2 条）；《协纪》卷三十六辨其为伪，白话里注明
  const ygj = baishiJi(f).some((w) => w.name === '杨公忌日') && !soft.includes('杨公忌日');
  if (ygj) tier = down(tier);
  // 1.26.0（D-0022 第 3 点）：出行（含回老家）逢归忌、往亡，搬家逢往亡，降一等（同一天两样也只降一等）
  // 1.27.0（D-0023 第 3、4 点）：搬家逢归忌也降一等；嫁娶逢往亡、气往亡降一等；气往亡同往亡
  const wgDown = wangGuiDown(event, wg);
  if (wgDown.length) tier = down(tier);

  const big = BIG_DE.filter((s) => xj.jishen.includes(s));
  // 黄黑道用青龙起例（1.21.0，D-0019 第 1 条）；《玉匣记》建除口诀只在专项判语里用
  const hh = dayHuangHei(f).label;
  const xiu = XIU[f.xiu];
  const qx = (dz.books.find((b) => b.id === 'quxian')?.grade ?? '');
  // 同级排后（1.25.0，D-0021 第 7、8 点）：月忌日（1.27.0 起《协纪》卷十所宜十事不算）；搬家逢归忌 1.27.0 起改降一等，不再在这里
  const liuyi = baishiJi(f).some((w) => w.name === '月忌日') && !soft.includes('月忌日') ? ['月忌'] : [];
  // 排序键：越大越好，逐项比较（要留意的日子排后 → 说到的书都赞成排前 → 与我家配合 → 说宜减说忌的书数 → 等第 → 大吉神 → 吉神减凶神 → 臞仙 → 黄道 → 二十八宿 → 玉匣记上吉）。
  const key = [
    0 - liuyi.length,
    no.length ? 0 : 1,
    xz ? xz.score : 0,
    yes.length - no.length,
    -(grade ? DENG.indexOf(grade) : 0),
    big.length,
    xj.jishen.length - xj.xiongshen.length,
    { 上吉: 2, 中吉: 1, 凶: 0 }[quxianLevel(qx)],
    hh === '黄道' ? 1 : 0,
    xiu?.luck === '吉' ? 1 : 0,
    level === '上吉' && opt.ui !== 'zhuangxiu' ? 1 : 0, // 第九轮 X1：室内装修不借动土篇，最后一键也不看它
  ];
  const why = [
    `说宜：${yes.join('、') || '无'}；说忌：${no.join('、') || '无'}`,
    grade ? `协纪宜忌等第：${grade}${buyi ? '（诸事不宜）' : `（${dd.by.join('、')}）`}` : '协纪宜忌等第：不在表内（无等第表所列凶神）',
    ...(big.length ? [`大吉神：${big.join('、')}`] : []),
    `协纪吉神 ${xj.jishen.length}、凶神 ${xj.xiongshen.length}`,
    // 1.27.0（D-0023 第 9 点）：伏断日（子虚、丑斗、寅室……）值日宿不当吉利理由，只写伏断（等级、排序照旧）
    `${hh}${xiu ? `，${xiu.name}（${'虚斗室女箕房角张鬼觜胃壁'['子丑寅卯辰巳午未申酉戌亥'.indexOf(f.zhi)] === f.xiu && !fdYi(event, f) ? '伏断' : xiuFor(event, f.xiu)}）` : ''}`, // 排序那一键仍看一般吉凶（key），只有写出来的吉凶按事分
    ...(hun ? [...hun.veto, ...hun.minor] : []),
    ...b050Why(b5),
    ...d28,
    ...bm.notes.map((n) => `${B050_BOOK}：${n}（只提醒）`),
    ...(ygj ? ['杨公忌日，降一等（《协纪辨方书》卷三十六说这是假托的，《诹吉便览》也说没有根据）'] : []),
    ...(heldUp ? [WANG_NO_UP] : []),
    ...(wgDown.length ? [`${wgDown.join('、')}日（${[...new Set(wgDown.map((x) => (x === '归忌' ? (event === 'banjia' ? '《协纪》忌般移、远回' : '《协纪》忌远回、归家') : event === 'banjia' ? '《协纪》等忌入宅、移徙' : event === 'jiaqu' ? '《协纪》忌嫁娶' : '《协纪》《永吉》忌远行')))].join('；')}），降一等`] : []),
    // 1.27.0（D-0023 第 1 点）：不算的百事忌写明（只提醒）
    ...soft.map((n) => (n === '月忌日' ? '月忌日：《协纪辨方书》卷十说月忌日宜这件事，不算忌（只提醒）' : '杨公忌日：只管大事，这件事不降等（只提醒）')),
  ];
  const xzOut = xz && (xz.ming || xz.fushan) ? { cls: xz.cls, veto: xz.veto, minor: xz.minor, good: xz.good, notes: xz.notes } : undefined;
  // 第七轮 C4：《玉匣记》那一票用的是哪部书的专门名单（只给页面叫名字）
  const slot = /（《([^》]+)》）$/.exec(EVENTS.find((e) => e.id === event)?.section ?? '')?.[1];
  // fix14 K1：《董公》干支细判说到这件事却没算票的，汇总句如实带一句（不改等级）；1.28.0 起点名的都记票，只剩笼统说「百事皆吉」这类
  const dx = dz.books.find((b) => b.id === 'dong')?.xi;
  const unvoted = dx ? '《董公选择日要览》这天的干支细判只笼统说吉利，没说到这件事，没算票' : undefined;
  return { tier, key, yes, no, dengdi: grade, why, base, ...(xzOut ? { xz: xzOut } : {}), mapped: dz.mapped, ...(slot ? { slot } : {}), ...(unvoted ? { unvoted } : {}) }; // mapped 只给页面说明用（第六轮 A-26）
}

export const tipWhy = (n: number, names: string[]) => `另有 ${n} 条旧书讲究说这天不宜${names.length ? `（${names.slice(0, 3).join('、')}${n > Math.min(3, names.length) ? '等' : ''}）` : ''}，几条叠在一起`;
/**
 * 1.40.0（D-0035 F03 B，R-YXJ-2D0-002）：旧书讲究叠加只对动土、起造、开土下葬这类「动土的事」降等；
 * 不动土的事（室内装修、出行、开业、搬家……）只排序不降等。AI 按事目推定的名单，见规则记录。
 */
export const TIP_STACK_DOWN = new Set<EventId>(['dongtu', 'xiuzao', 'xiufang', 'pingji', 'zhuqiang', 'dingsang', 'shuzhu', 'shangliang', 'gaiwu', 'kaigou', 'chuanjing', 'kaitang', 'zuoce', 'cangku', 'chaiwu', 'anzang', 'fuzang', 'pochou', 'gaizang', 'shengji', 'shigu', 'libei']);
/** 1.34.0（D-0031，R-YXJ-1X0-001）：只提醒的旧书讲究放进结论——说忌的同一天两条以上降一等；排序键第二项＝说吉条数−说忌条数（插在原 key[0] 之后）。
 *  1.40.0：婚嫁（F01 ③）与不动土的事（F03 B）只排序不降等；event 不传时照降（旧调用）。 */
export function stackTips(z: AlmanacZonghe, cautions: string[], event?: EventId): AlmanacZonghe {
  const all = [...cautions, ...(z.xz?.notes ?? [])];
  const js = all.filter((c) => tipKind(c) === 'J'), nJ = js.length, nG = all.filter((c) => tipKind(c) === 'G').length;
  const t2 = nJ >= TIP_DOWN && (!event || TIP_STACK_DOWN.has(event)) ? down(z.tier) : z.tier;
  return { ...z, ...(t2 !== z.tier ? { tier: t2, why: [...z.why, `${tipWhy(nJ, [...new Set(js.map(tipName).filter(Boolean))])}，降一等`] } : {}), key: [z.key[0], nG - nJ, ...z.key.slice(1)] };
}
/**
 * 交节前按旧月看这一天（1.23.0 O-01，D-0020）：交节时刻落在这一天的时辰里时，节前按上一个月重判的综合等级，
 * 以及比按新月多犯的几条（《玉匣记》所忌、「我家」不宜、新人冲刑）。日子本身仍全天按新月（D-0006 不动），这里只给时辰与提醒用。
 * 婚嫁没填新人生肖的不算（返回 null）。
 */
export function beforeJieOf(date: string, event: EventId, zhu?: Zhu, couple?: Couple, f: DayFacts = dayFacts(date), opt: { ui?: EventId; zone?: string } = {}) {
  const jie = jieInHours(date);
  if (!jie || (event === 'jiaqu' && !couple)) return null;
  const old = oldMonthFacts(f, jie.name);
  const zOf = (g: DayFacts) => {
    const j = judge(event, date, couple, g);
    return { j, z: stackTips(zongheOf(date, event, j.level, g, duizhaoOf(date, event, g), zhu, couple, 0, opt), j.cautions, opt.ui ?? event) }; // 1.34.0：节前节后同样叠讲究
  };
  const now = zOf(f);
  const was = zOf(old);
  // 《玉匣记》所忌只取名目（「破日，安葬吉日所忌」→「破日」）；坐向一类说短些（葬事是坟，不说「房子」）
  const short = (s: string) => s.replace(/^房子坐向（(\S+)山）本月逢月三煞.*$/, '坐$1山逢月三煞').replace(/^本月月建(\S)冲房子坐向（(\S+)山）.*$/, '月建$1冲坐$2山').replace(/^房子坐向（(\S+)山）/, '坐$1山');
  const list = (x: typeof now) => [...x.j.ji.filter((s) => !s.includes('不在《')).map((s) => s.split(/[，：]/)[0]), ...(x.z.xz?.veto ?? []).map(short), ...(event === 'jiaqu' && couple ? coupleChecks(x.j.facts, couple).veto : [])];
  const more = [...new Set(list(was).filter((s) => !list(now).includes(s)))];
  // old：交节前按上个月这天的判语（1.26.0，D-0022 第 1 点：出日课定在交节前的时辰，理由按上月写）
  return { jie, monthZhi: old.monthZhi, tier: was.z.tier, worse: TIERS.indexOf(was.z.tier) > TIERS.indexOf(now.z.tier), more, old: { level: was.j.level, reasons: was.j.reasons, zonghe: was.z } };
}

