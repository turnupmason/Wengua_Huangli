/**
 * 迁自 Wengua_Meihua@1549c7c apps/mobile/server/yuxiaji.ts。改任何规则须升版本，见 docs/rules/RULE_PROCESS.md。
 * yuxiaji-compat@1.1.0（2026-12-06，创始人定，docs/rules/CHANGES.md）：
 *   ①《入宅移居吉日》原文末字「壬成」认作「壬戌」（ganzhiList 加「壬成→壬戌」）；
 *   ② 交节当天按新月建：月建、月干支取 lunar-javascript 按日的 getMonthZhi/getMonthInGanZhi（交节日即属新月），
 *      年干支取按立春日的 getYearGanByLiChun/ZhiByLiChun（立春当天即属新年）。此前（1.0.0）用按时刻的 *Exact，
 *      交节当天 00:00 尚未交节，整天算上一个月——而建除（getZhiXing）本来就按日取新月，两者在交节日不一致。
 * yuxiaji-compat@1.2.0（2026-12-06，创始人定，docs/rules/ZHENGLI.md R4、R8；记录 R-YXJ-CHANGDUAN-001、R-YXJ-DONGTU-002）：
 *   ③ 正月短星由二十七改为二十一（《协纪辨方书》卷三十五推法与月表、《象吉通书》正月逐日表一致）；
 *   ④ 动土开基加忌：土符、天贼、土王用事后（推法据《协纪辨方书》卷六、卷十；土府即建日、九土鬼须与建破平收并，原已在忌）。
 *   另只改展示：毕宿歌引文改回原文「主无光」；杨公忌六月注明两说出处；月德二六十月取甲的依据见注释。
 * yuxiaji-compat@1.3.0（2026-12-06，创始人定，ZHENGLI.md 第三节 A 级；记录 R-YXJ-A10-001）：
 *   新增十个入口：订婚定亲、上梁、修造起房、安灶、安门、祭灶、求医就诊、理发剃头、安葬、除灵（均以《玉匣记》本篇为准）。
 *   原有入口与婚嫁的逐日结论不变（tests/baseline.test.ts 断言）。
 * yuxiaji-compat@1.4.0（2026-12-06，创始人裁决）：《上梁吉日》原文「乙己」认作「乙巳」（ganzhiList 加「乙己→乙巳」），只影响上梁。
 * yuxiaji-compat@1.5.0（2026-12-06，创始人定 ZHENGLI.md 第三节 B 级全部做；记录 R-YXJ-B16-001）：
 *   ① ganzhiList 加「阴干＋已→巳」（大偷修日「丁已」1.3.0 起被丢弃，修造起房漏收丁巳日）；
 *   ② 新增十六个入口：冠笄成人礼、求子、分家、借出钱款、养猫、养狗、栽种、买马、买牛、乘船出行、修厨房、造修仓库、作厕、穿井修井、开池塘、伐木。
 * yuxiaji-compat@1.6.0（2026-12-06，创始人裁决）：《入山伐木吉日》原文「王午」认作「壬午」（ganzhiList 加「王午→壬午」），只影响伐木。
 * yuxiaji-compat@1.7.0（2026-12-06，创始人裁决 ZHENGLI R11）：天贼改用通书排法（正月辰……），影响动土、上梁、安葬、分家、伐木。
 * yuxiaji-compat@1.8.0（2026-12-06，创始人「按建议执行」ZHENGLI 第六节；记录 R-YXJ-180-001）：
 *   R18 门光星大月「十一」认作「十二」；R22 纳猫「乙辰」认作「乙丑」；
 *   R20 安葬补判原文所列重丧、重复（巳亥）、天罡、河魁、阴错、阳错；
 *   R26 补判原文已列而未判的忌项：裁衣天贼火星、上梁伐木入学正四废、动土开池塘土瘟、开池塘魁罡。
 *   另只加提醒（不降级）：R19 十恶异文、R23 婚嫁本命三杀三刑回头贡杀、R24 官修删大利月、R25 嫁娶周堂与俗忌、R27 入宅归忌往亡、R28 安门债木日。
 * yuxiaji-compat@1.9.0（2026-12-06，创始人「确定入口如果有新的就加新的」；记录 R-YXJ-C41-001）：
 *   新增 41 个入口，均据《玉匣记》本篇（盖屋、平基、筑墙、起工架马、定磉、竖柱、开沟、谢土、安碓磨、安机经络、彩画、写真、作染、学技艺、
 *   断乳、穿耳、造船、渔猎、收蜜、造酒、合酱、上书、受封、兴贩、浸谷、下秧、栽禾、割禾、入仓、养蚕、马厩、牛栏、买猪、猪圈、买禽、禽舍、
 *   抱雏、破土、合寿木、塑像、开光）；原有入口与婚嫁逐日结论不变。
 * 玉匣记择日（2026-12-03，用户定：加入玉匣记，让人每天都用；婚嫁择日要放；符咒、医药、缠足纳婢等不收）。
 *
 * 原文：许真君《玉匣记》，维基文库 https://zh.wikisource.org/zh-hans/玉匣記 （用户提供全文）。
 * 2026-12-03 起只在服务器上运行（server/almanac.ts），不随网页或 App 下发。
 * 本文件只收择日所需的篇目：每条规则旁附原文（照录，含原本笔误；干支表在解析时校正「已→己、末→未、戍→戌」
 * 并丢弃不成立的干支）。日历事实（日干支、节气月建、农历日、建除、二十八宿、节气）取自 lunar-javascript。
 *
 * 月份：凡按月论的（建除、天德月德、九星、应试逐月、行嫁大利月）一律按节气月（月建：寅为正月），交节当天即属新月；
 * 杨公忌、月忌、长短星、四不祥按农历日。
 */
import { hunXiongYears } from '../src/domain/calendarShare';
import { LunarMonth, Solar, ShouXingUtil } from 'lunar-javascript';
import '../src/domain/lunarCache';
import { EVENT_LIST, ymd, type Couple, type EventId, type Level } from '../src/domain/almanacShared';
import { jieClock } from '../src/domain/jiaojie';
import { TIANDE, YUEDE } from '../src/domain/ganzhi';
// 《剋择讲义》六十女逐女列便吉凶总局（docs/sources/data/B050-60nv.json 的副本；tests/rule-1100.test.ts 校验两份一致）。
import NV60 from './data/B050-60nv.json';

export { EVENT_LIST, ymd };
export type { Couple, EventId, Level };

import { aoList, aoMonth, aoMonths, aoTable, aoUse } from './aotou';
import { eclipseOn, miemoOf, phaseOn } from './astro';
import { memo } from '../src/domain/memo';

const GAN = [...'甲乙丙丁戊己庚辛壬癸'];
const ZHI = [...'子丑寅卯辰巳午未申酉戌亥'];
const JIAZI = Array.from({ length: 60 }, (_, i) => GAN[i % 10] + ZHI[i % 12]);
export const ANIMAL: Record<string, string> = { 子: '鼠', 丑: '牛', 寅: '虎', 卯: '兔', 辰: '龙', 巳: '蛇', 午: '马', 未: '羊', 申: '猴', 酉: '鸡', 戌: '狗', 亥: '猪' };
const MONTH_CN = ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];

/** 原文干支串 → 成立的六十甲子（校正常见笔误，丢弃不成立的）。 */
function ganzhiList(text: string): Set<string> {
  // 1.5.0：阴干后的「已」是「巳」之误（丁已→丁巳、辛已→辛巳）；须在「已→己」之前处理。
  const fixed = text.replace(/([乙丁己辛癸])已/g, '$1巳').replace(/已(?=[子丑寅卯辰巳午未申酉戌亥])/g, '己').replace(/末/g, '未').replace(/戍/g, '戌').replace(/壬成/g, '壬戌').replace(/乙己/g, '乙巳').replace(/王午/g, '壬午').replace(/乙辰/g, '乙丑');
  const out = new Set<string>();
  for (const m of fixed.matchAll(/[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]/g)) if (JIAZI.includes(m[0])) out.add(m[0]);
  return out;
}

// ---------------------------------------------------------------- 日历事实

export interface DayFacts {
  date: string; // YYYY-MM-DD
  ganzhi: string;
  gan: string;
  zhi: string;
  /** 节气月建（寅…丑）与月序（寅=1）。 */
  monthZhi: string;
  monthNo: number;
  yearGan: string;
  yearZhi: string;
  lunarMonth: number; // 闰月为负
  lunarDay: number;
  /** 本农历月天数（30 大月、29 小月），门光星用（1.3.0）。 */
  lunarMonthDays: number;
  lunarLabel: string;
  /** 日历格里显示的农历：初一写月名，其余写日。 */
  lunarDayLabel: string;
  jianchu: string;
  xiu: string;
  /** 次日为二分二至（四离）或四立（四绝）。 */
  siLiJue: string | null;
  /** 当日交节气（如「冬至」），否则空。 */
  jieqi: string;
  /** 传统节日（春节、端午、中秋、除夕等）与元旦，否则空。 */
  festival: string;
  /** 年、月干支（年以立春、月以节气为界）与年生肖。 */
  yearGanzhi: string;
  monthGanzhi: string;
  yearAnimal: string;
  /** 冲煞：本日日支所冲的生肖（附冲日干支），煞方。 */
  chong: string;
  chongGanzhi: string;
  sha: string;
  /** 土王用事后：自土王用事那天起，至四立前一日（1.2.0，动土忌）。 */
  tuWang: boolean;
}

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * 土王用事：四立前太阳黄经少 18° 的时刻（黄经 297°、27°、117°、207°，时宪历同法），按北京时间取日。
 * 用 lunar-javascript 的寿星算法 qiAccurate：先找出与该年四立时刻吻合的节气格，再退 18°。
 * 返回该公历年四段「土王用事日 ≤ 日期 < 四立日」的区间（YYYY-MM-DD）。
 */
const J2000 = 2451545;
const tuWangCache = new Map<number, [string, string][]>();
function tuWangSpans(year: number): [string, string][] {
  let spans = tuWangCache.get(year);
  if (spans) return spans;
  const table = Solar.fromYmd(year, 6, 1).getLunar().getJieQiTable();
  spans = ['立春', '立夏', '立秋', '立冬'].map((name) => {
    const li = table[name];
    const t0 = li.getJulianDay() - J2000;
    const k0 = Math.round(((t0 + 293) / 365.2422) * 24);
    const k = [k0 - 1, k0, k0 + 1].reduce((a, b) => (Math.abs(ShouXingUtil.qiAccurate((b * Math.PI) / 12) - t0) < Math.abs(ShouXingUtil.qiAccurate((a * Math.PI) / 12) - t0) ? b : a));
    const tw = Solar.fromJulianDay(J2000 + ShouXingUtil.qiAccurate((k * Math.PI) / 12 - Math.PI / 10));
    return [tw.toYmd(), li.toYmd()] as [string, string];
  });
  tuWangCache.set(year, spans);
  return spans;
}
export const isTuWang = (date: string) => tuWangSpans(Number(date.slice(0, 4))).some(([a, b]) => date >= a && date < b);

/** 同一天只算一次：选日子扫一整年时每件事、每个钟点都要看，原来 400 天重算一万七千多次，线上要两秒多（2026-12-29）。冻住，谁也别改它。 */
export const dayFacts = memo((date: string): DayFacts => Object.freeze(dayFacts0(date)));
function dayFacts0(date: string): DayFacts {
  const [y, m, d] = date.split('-').map(Number);
  const solar = Solar.fromYmd(y, m, d);
  const l = solar.getLunar();
  const ganzhi = l.getDayInGanZhi();
  // 交节当天按新月建（1.1.0）。
  const monthZhi = l.getMonthZhi();
  const next = solar.next(1).getLunar().getJieQi();
  const siLiJue = ['春分', '秋分', '夏至', '冬至'].includes(next) ? `四离日（明日${next}）` : ['立春', '立夏', '立秋', '立冬'].includes(next) ? `四绝日（明日${next}）` : null;
  return {
    date,
    ganzhi,
    gan: ganzhi[0],
    zhi: ganzhi[1],
    monthZhi,
    monthNo: ((ZHI.indexOf(monthZhi) - 2 + 12) % 12) + 1,
    yearGan: l.getYearGanByLiChun(),
    yearZhi: l.getYearZhiByLiChun(),
    lunarMonth: l.getMonth(),
    lunarDay: l.getDay(),
    lunarMonthDays: LunarMonth.fromYm(l.getYear(), l.getMonth()).getDayCount(),
    // getMonthInChinese() 对闰月已带「闰」字（如「闰六」），不再另加（2026-12-06 修显示缺陷「闰闰六月」，不影响判定）。
    lunarLabel: `${l.getMonthInChinese()}月${l.getDayInChinese()}`,
    lunarDayLabel: l.getDay() === 1 ? `${l.getMonthInChinese()}月` : l.getDayInChinese(),
    jianchu: l.getZhiXing(),
    xiu: l.getXiu(),
    siLiJue,
    jieqi: l.getJieQi(),
    festival: [...l.getFestivals(), ...solar.getFestivals().filter((x: string) => x === '元旦节').map(() => '元旦')][0] ?? '',
    yearGanzhi: l.getYearInGanZhiByLiChun(),
    monthGanzhi: l.getMonthInGanZhi(),
    yearAnimal: l.getYearShengXiaoByLiChun(),
    chong: l.getDayChongShengXiao(),
    chongGanzhi: l.getDayChongDesc().replace(/[()（）]/g, '').slice(0, 2),
    sha: l.getDaySha(),
    tuWang: isTuWang(date),
  };
}

/**
 * 交节时刻落在这一天的十二时辰里（1.23.0 O-01，D-0020）：子时从前一天 23 点起，到当天 23 点为止。
 * min：交节时刻距当天 0 点的分钟数（前一天 23 点后交节为负）；没有返回 null。时刻为北京时间（lunar-javascript）。
 */
const JIE_MEMO = new Map<string, { name: string; min: number; clock: string } | null>();
export function jieInHours(date: string): { name: string; min: number; clock: string } | null {
  // 1.27.0 起每件事都要看一次（hourCaution），同一天只算一次
  if (JIE_MEMO.has(date)) return JIE_MEMO.get(date)!;
  if (JIE_MEMO.size > 5000) JIE_MEMO.clear();
  const r = jieInHours0(date);
  JIE_MEMO.set(date, r);
  return r;
}
function jieInHours0(date: string): { name: string; min: number; clock: string } | null {
  const [y, m, d] = date.split('-').map(Number);
  const day0 = Date.UTC(y, m - 1, d);
  for (const k of [0, -1]) {
    const jie = Solar.fromJulianDay(Solar.fromYmd(y, m, d).getJulianDay() + k).getLunar().getCurrentJie();
    if (!jie) continue;
    const s = jie.getSolar();
    const min = (Date.UTC(s.getYear(), s.getMonth() - 1, s.getDay(), s.getHour(), s.getMinute(), s.getSecond()) - day0) / 60_000;
    // 第四轮 O-01：按秒四舍五入到分，和页面（src/domain/jiaojie.ts）同一个钟点；前后时辰也按这一分钟分
    if (min >= -60 && min < 1380) return { name: jie.getName(), min: Math.max(-60, Math.round(min)), clock: `${k ? '前一天' : ''}${jieClock(s)}` };
  }
  return null;
}

const JIANCHU12 = '建除满平定执破危成收开闭';
/** 交节之前按上一个月看的历法事实：月建、月序、月干支、建除退回上个月；交立春之前还属上一年（日子本身仍全天按新月，D-0006 不动）。 */
export function oldMonthFacts(f: DayFacts, jie: string): DayFacts {
  const monthZhi = ZHI[(ZHI.indexOf(f.monthZhi) + 11) % 12];
  const back = (gz: string) => JIAZI[(JIAZI.indexOf(gz) + 59) % 60];
  const yearGanzhi = jie === '立春' ? back(f.yearGanzhi) : f.yearGanzhi;
  return {
    ...f,
    monthZhi,
    monthNo: ((ZHI.indexOf(monthZhi) - 2 + 12) % 12) + 1,
    monthGanzhi: back(f.monthGanzhi),
    jianchu: JIANCHU12[(ZHI.indexOf(f.zhi) - ZHI.indexOf(monthZhi) + 12) % 12],
    yearGanzhi,
    yearGan: yearGanzhi[0],
    yearZhi: yearGanzhi[1],
    yearAnimal: '鼠牛虎兔龙蛇马羊猴鸡狗猪'[ZHI.indexOf(yearGanzhi[1])],
  };
}

// ---------------------------------------------------------------- 通论

/** 《玉匣记》专项的黄黑道（以建除论）：只用于《玉匣记》判语；撕页与综合排序用青龙起例（dayHuangHei，1.21.0）。 */
export function yxjHuangHei(jianchu: string): { label: '黄道' | '黑道' | '可用' | '不宜'; quote: string } {
  const quote = '建满平收黑，除危定执黄；成开皆可用，闭破不相当。';
  if ('除危定执'.includes(jianchu)) return { label: '黄道', quote };
  if ('建满平收'.includes(jianchu)) return { label: '黑道', quote };
  if ('成开'.includes(jianchu)) return { label: '可用', quote };
  return { label: '不宜', quote };
}

const DAO_SHEN = ['青龙', '明堂', '天刑', '朱雀', '金匮', '天德', '白虎', '玉堂', '天牢', '元武', '司命', '勾陈'];
/**
 * 日的黄黑道，青龙起例（1.21.0，D-0019 第 1 条；《协纪辨方书》卷七「黄道黑道」引《考原》）：
 * 「寅申青龙起子，卯酉起寅，辰戌起辰，巳亥起午，子午起申，丑未起戌，顺行十二辰」，以月建（节气月，交节当天按新月）起日。
 */
export function dayHuangHei(f: Pick<DayFacts, 'monthZhi' | 'zhi'>): { label: '黄道' | '黑道'; shen: string } {
  const qinglong = (((ZHI.indexOf(f.monthZhi) - 2 + 12) % 6) * 2) % 12;
  const shen = DAO_SHEN[(ZHI.indexOf(f.zhi) - qinglong + 12) % 12];
  return { label: ['青龙', '明堂', '金匮', '天德', '玉堂', '司命'].includes(shen) ? '黄道' : '黑道', shen };
}

const PENGZU_GAN: Record<string, string> = {
  甲: '甲不开仓，财物耗亡', 乙: '乙不栽植，千株不长', 丙: '丙不修灶，必见火殃', 丁: '丁不剃头，头主生疮', 戊: '戊不受田，田主不祥',
  己: '己不破券，二主并亡', 庚: '庚不经络，织机虚张', 辛: '辛不合酱，主人不尝', 壬: '壬不决水，难更堤防', 癸: '癸不词讼，理弱敌强',
};
const PENGZU_ZHI: Record<string, string> = {
  子: '子不问卜，自惹灾殃', 丑: '丑不冠带，主不还乡', 寅: '寅不祭祀，鬼神不尝', 卯: '卯不穿井，泉水不香', 辰: '辰不哭泣，必主重丧', 巳: '巳不远行，财物伏藏',
  午: '午不苫盖，室主更张', 未: '未不服药，毒气入肠', 申: '申不安床，鬼祟入房', 酉: '酉不会客，宾主有伤', 戌: '戌不吃犬，作怪上床', 亥: '亥不嫁娶，必主分张',
};
const PENGZU_JIANCHU: Record<string, string> = {
  建: '建宜出行，不可开仓', 除: '除可服药，针灸亦良', 满: '满可肆市，服药遭殃', 平: '平可涂泥，安机吉昌', 定: '定宜进畜，入学名扬', 执: '执可捕捉，盗贼难藏',
  破: '破宜治病，必主安康', 危: '危可捕鱼，不利行船', 成: '成可入学，争讼不强', 收: '收宜纳财，却忌安葬', 开: '开可求治，针灸不祥', 闭: '闭不竖造，只许安康',
};
export const pengzu = (f: DayFacts) => ({ gan: PENGZU_GAN[f.gan], zhi: PENGZU_ZHI[f.zhi], jianchu: PENGZU_JIANCHU[f.jianchu] });

/** 二十八宿值日吉凶歌（造作、婚姻、埋葬、开门放水）。 */
export const XIU: Record<string, { name: string; luck: '吉' | '凶'; song: string }> = {
  角: { name: '角木蛟', luck: '吉', song: '角星造作主荣昌，外进田财及女郎；嫁取婚姻生贵子，文人及第见君王。惟有葬埋不可用，三年之后主瘟癀。' },
  亢: { name: '亢金龙', luck: '凶', song: '亢星造作长房当，十日之中主有殃；田地消磨官失职，投军定是虎狼伤。嫁娶婚姻用此日，儿孙新妇守空房。' },
  氐: { name: '氐土貉', luck: '凶', song: '氐星造作主灾凶，费尽田园仓库空；若是婚姻离别散，夜招浪子入房中。' },
  房: { name: '房日兔', luck: '吉', song: '房星造作田园进，血财牛马遍山冈；更招外处田庄宅，荣华富贵福寿康。嫁娶嫦娥归月殿，三年抱子至朝堂。' },
  心: { name: '心月狐', luck: '凶', song: '心星造作大为凶，更遭刑讼狱囚中；婚姻若是逢此日，子死儿亡泪满胸。' },
  尾: { name: '尾火虎', luck: '吉', song: '尾星造作得天恩，富贵荣华福寿宁；招财进宝置田地，和合婚姻贵子孙。' },
  箕: { name: '箕水豹', luck: '吉', song: '箕星造作主高强，岁岁年年大吉昌；开门放水招财谷，箧满金银谷满仓。' },
  斗: { name: '斗木獬', luck: '吉', song: '斗星造作主招财，文武官员位鼎台；田宅钱财千万进，旺财男女主和谐。' },
  牛: { name: '牛金牛', luck: '凶', song: '牛星造作主灾危，九横三灾不可推；家宅不安人口退，嫁娶婚姻皆自损。' },
  女: { name: '女土蝠', luck: '凶', song: '女星造作损婆娘，兄弟相嫌似虎狼；为事遭官财失散，开门放水全家散。' },
  虚: { name: '虚日鼠', luck: '凶', song: '虚星造作生灾殃，男女孤眠不一双；开门放水招灾祸，三三五五连年病。' },
  危: { name: '危月燕', luck: '凶', song: '危星不可造高堂，自吊遭刑见血光；开门放水遭刑杖，三年五载亦悲伤。' },
  室: { name: '室火猪', luck: '吉', song: '室星造作进田牛，儿孙代代近王侯；开门放水招财帛，和合婚姻生贵儿。' },
  壁: { name: '壁水貐', luck: '吉', song: '壁星造作进庄园，丝蚕大熟福滔天；婚姻吉利生贵子，早播名声著祖鞭。' },
  奎: { name: '奎木狼', luck: '凶', song: '奎星造作得祯祥，家下荣和大吉昌；若是埋葬阴卒死，开门放水招灾祸。' },
  娄: { name: '娄金狗', luck: '吉', song: '娄星竖柱起门庭，财旺家和事事兴；婚姻进益生贵子，玉帛金银箱满盈。' },
  胃: { name: '胃土雉', luck: '吉', song: '胃星造作事如何，富贵荣华喜气多；婚姻遇此家富贵，夫妇齐眉永保和。' },
  昴: { name: '昴日鸡', luck: '凶', song: '昴星造作进田牛，埋葬官灾不得休；婚姻不可逢此日，死别生离实可愁。' },
  毕: { name: '毕月乌', luck: '吉', song: '毕星造作主无光，买得田园有粟钱；婚姻若能逢此日，生得孩儿福寿全。' },
  觜: { name: '觜火猴', luck: '凶', song: '觜星造作有徒刑，三年必定主伶仃；家门田地皆退败，仓库金银化作尘。' },
  参: { name: '参水猿', luck: '吉', song: '参星造作旺人家，文星照耀大光华；开门放水加官职，婚姻许定遭刑克。' },
  井: { name: '井木犴', luck: '吉', song: '井星造作旺蚕田，金榜题名第一先；开门放水招财帛，儿孙兴旺有余钱。' },
  鬼: { name: '鬼金羊', luck: '凶', song: '鬼星起造卒人亡，堂前不见主人郎；开门放水须伤死，嫁娶夫妻不久长。' },
  柳: { name: '柳土獐', luck: '凶', song: '柳星造作主遭官，昼夜偷闲不暂安；开门放水招聋瞎，更有棒刑宜谨慎。' },
  星: { name: '星日马', luck: '凶', song: '星宿日好造新房，进职加官近帝王；不可埋葬并放水，生离死别无心恋。' },
  张: { name: '张月鹿', luck: '吉', song: '张星日好造龙轩，年年便见进庄园；开门放水招财帛，婚姻和合福绵绵。' },
  翼: { name: '翼火蛇', luck: '凶', song: '翼星不利架高堂，三年二载见瘟癀；婚姻此日不宜利，开门放水家须破。' },
  轸: { name: '轸水蚓', luck: '吉', song: '轸星临水造龙宫，代代为官受敕封；富贵荣华增福寿，婚姻龙子出龙宫。' },
};

/** 同一首歌里单说埋葬、婚姻不好的几宿（《玉匣记》原歌；殡葬另忌七宿，娄、鬼、牛在内）：参宿造作吉、葬事「招疾丧黄沙」，不能拿来夸出殡的日子（2026-12-30 官网盲审）。 */
export const XIU_ZANG = '角亢氐心牛女虚危奎娄昴觜参井鬼柳星翼', XIU_HUN = '亢氐心牛女虚昴参鬼星翼';

/** 九星值日（金符经）。 */
const JIUXING = ['妖星', '惑星', '禾刀', '煞贡', '直星', '卜木', '角己', '人专', '立早'] as const;
type Star = (typeof JIUXING)[number];
const JIUXING_TEXT: Record<Star, { good: boolean; harms: string[]; text: string }> = {
  妖星: { good: false, harms: ['上官', '嫁娶', '起造', '开店', '移徙', '入宅'], text: '凡上官、嫁娶、起造、开店、移徙、入宅，犯此，一年之内，人口灾凶，官司，失盗，田宅退败。' },
  惑星: { good: false, harms: ['造作', '嫁娶', '移徙', '上官', '开店', '葬埋'], text: '凡造作、嫁娶、移徙、上官、开店、葬埋，犯此，一年之内，百事衰败。' },
  禾刀: { good: false, harms: ['上官', '造作', '起盖', '嫁娶', '移徙', '开店'], text: '凡上官、造作、起盖、嫁娶、移徙、开店，犯此，一年之内，主疾病、孝服、血光之灾。' },
  煞贡: { good: true, harms: [], text: '凡造作、起盖、嫁娶、移徙、上官、造桥、葬埋，遇此，三年之内，有官者禄位高迁，无官者田宅进益，所为多吉。' },
  直星: { good: true, harms: [], text: '凡上官、嫁娶、开店、修造、葬埋，遇此，三年之内，有吉庆事，庶人百事称心，生财致富。' },
  卜木: { good: false, harms: ['造作', '嫁娶', '移徙', '开店', '葬埋'], text: '凡造作、嫁娶、移徙、开店、葬埋，遇此，三年之内，主大惊，口舌，财物耗散，百事衰败。' },
  角己: { good: false, harms: ['造作', '嫁娶', '移徙', '开店', '葬埋', '上官'], text: '凡造作、嫁娶、移徙、开店、葬埋、上官，犯此，二年之内，主失盗之厄，家业退败之祸。' },
  人专: { good: true, harms: [], text: '凡造作、嫁娶、移徙、上官、入宅、开店、葬埋，遇此，三年之内，有官者升官，无官者所为吉庆，大发财谷。' },
  立早: { good: false, harms: ['造作', '嫁娶', '开店', '上官', '赴任', '修造'], text: '凡造作、嫁娶、开店、上官、赴任、修造，犯此，一年之内，人口散失，所为不利。' },
};
export function jiuxing(f: DayFacts) {
  const start = '寅巳申亥'.includes(f.monthZhi) ? 0 : '子卯午酉'.includes(f.monthZhi) ? 1 : 2;
  const star = JIUXING[(start + JIAZI.indexOf(f.ganzhi)) % 9];
  return { star, ...JIUXING_TEXT[star], note: '以上九星，惟煞贡、直星、人专三星能解诸凶，百事大吉。' };
}

/** 天德、月德、月德合（节气月）。天德、月德两张表在 src/domain/ganzhi.ts（推算「小儿关煞」同用一份，第三十批）。 */
const YUEDEHE: Record<string, string> = { 寅: '辛', 午: '辛', 戌: '辛', 亥: '己', 卯: '己', 未: '己', 申: '丁', 子: '丁', 辰: '丁', 巳: '乙', 酉: '乙', 丑: '乙' };
export function deShen(f: DayFacts): string[] {
  const out: string[] = [];
  const td = TIANDE[f.monthZhi];
  if (td === f.gan || td === f.zhi) out.push('天德');
  if (YUEDE[f.monthZhi] === f.gan) out.push('月德');
  if (YUEDEHE[f.monthZhi] === f.gan) out.push('月德合');
  return out;
}

/** 百事所忌：杨公忌、月忌、十恶大败、四离四绝、破日。 */
const YANGGONG: Record<number, number[]> = { 1: [13], 2: [11], 3: [9], 4: [7], 5: [5], 6: [3], 7: [1, 29], 8: [27], 9: [25], 10: [23], 11: [21], 12: [19] };
const SHIE: Record<string, Record<number, string[]>> = {
  甲己: { 3: ['戊戌'], 7: ['癸亥'], 10: ['丙申'], 12: ['丁亥'] },
  乙庚: { 4: ['壬申'], 9: ['乙巳'] },
  丙辛: { 3: ['辛巳'], 9: ['庚辰'], 10: ['甲辰'] },
  戊癸: { 6: ['己丑'] },
  丁壬: {},
};
export interface Warning {
  name: string;
  quote: string;
}
export function baishiJi(f: DayFacts): Warning[] {
  const out: Warning[] = [];
  const lm = Math.abs(f.lunarMonth);
  if (YANGGONG[lm]?.includes(f.lunarDay))
    out.push({ name: '杨公忌日', quote: '神仙留下十三日，举动须防多损失。一切起造与兴工，不遭火盗定遭凶。婚姻嫁娶亦非宜，不得到头终不吉。（六月：《玉匣记》作初二；《协纪辨方书》立成与《象吉通书》卷二十一作初三，《象吉通书》卷二十五又作初二；这里按初三，闰六月同。）通书（象吉、永宁、鳌头）只说杨公忌「忌入宅、分居、归火」，余不忌；专项按《玉匣记》作百事忌。' });
  if ([5, 14, 23].includes(f.lunarDay)) out.push({ name: '月忌日', quote: '初五十四二十三，年年月月在人间。百事忌。（《永宁通书》只说月忌「忌经商、出行」；专项按《玉匣记》作百事忌。）' });
  const group = Object.keys(SHIE).find((k) => k.includes(f.yearGan))!;
  if (SHIE[group][f.monthNo]?.includes(f.ganzhi)) {
    // ZHENGLI R19（1.8.0）：只加注异文，判定从《玉匣记》。
    const alt = group === '甲己' && f.monthNo === 12 ? '（《元经》（见《永吉通书》）与《董公选择日要览》作十一月丁亥；这里照《玉匣记》作十二月。）' : '';
    out.push({ name: '十恶大败日', quote: `十干无禄……人依禄养生，禄空何以养命？所以谓「十恶大败」。百事忌。${alt}（《禽星易见》《六壬大全》所列十恶日另有出入；这里照《玉匣记》。）` });
  }
  if (f.siLiJue) out.push({ name: f.siLiJue, quote: '四离日：春分、秋分、夏至、冬至，俱前一日；四绝日：立春、立夏、立秋、立冬，俱前一日。忌行军、出行、上官、赴任、嫁娶、进人口、迁移。' });
  if (f.jianchu === '破') out.push({ name: '月破（破日）', quote: '成开皆可用，闭破不相当。' });
  return out;
}

// ---------------------------------------------------------------- 各事


interface EventRule {
  id: EventId;
  label: string;
  section: string;
  list?: Set<string>;
  listQuote?: string;
  /** 宜建除（入其一为上吉）。 */
  yi?: string;
  /** 忌建除。 */
  ji?: string;
  /** 宜天德、月德。 */
  wantDe?: boolean;
  /** 九星所害之事名。 */
  star?: string[];
  /** 额外忌（返回理由，可多条）。 */
  extraJi?: (f: DayFacts) => string | string[] | null;
  /** 逐月吉日（应试）。 */
  byMonth?: Record<number, Set<string>>;
  /** 是否受「四离四绝」所忌。 */
  liJue?: boolean;
  /**
   * 不按单张干支表、改用自定条件判「在表内」（1.3.0：按农历日、按大小月、表内或宜日两可）。
   * 返回 null 为不合；不合理由须含「不在《」，撕页才不把它当作实质之忌。
   */
  match?: (f: DayFacts) => { top: boolean; reason: string } | null;
  miss?: (f: DayFacts) => string;
  /** 只提醒、不降级的事项（如冲命、民俗参考声明）。 */
  notes?: (f: DayFacts) => string[];
}

// 正月短星取二十一（1.2.0）：《玉匣记》作二十七；《协纪辨方书》卷三十五「正月二十一」并给推法，月表同，《象吉通书》正月逐日表同。
const LONG_SHORT: Record<number, number[]> = { 1: [7, 21], 2: [4, 19], 3: [1, 16], 4: [9, 25], 5: [15, 25], 6: [10, 20], 7: [8, 22], 8: [2, 5, 18, 19], 9: [3, 4, 16, 17], 10: [1, 14], 11: [12, 22], 12: [9, 25] };
const isLongShort = (f: DayFacts) => LONG_SHORT[Math.abs(f.lunarMonth)]?.includes(f.lunarDay) ?? false;

const EXAM = (text: string) => ganzhiList(text);

/** 土符（按节气月建）：《协纪辨方书》卷六引《历例》正月丑、二月巳、三月酉、四月寅、五月午、六月戌、七月卯、八月未、九月亥、十月辰、十一月申、十二月子。 */
const TUFU: Record<string, string> = { 寅: '丑', 卯: '巳', 辰: '酉', 巳: '寅', 午: '午', 未: '戌', 申: '卯', 酉: '未', 戌: '亥', 亥: '辰', 子: '申', 丑: '子' };
// ---- 1.3.0 新增入口所用的表（原文见各 listQuote 与 docs/rules/R-YXJ-*.md；listQuote 只写校读后的结论，原印、错字的说明只留在 docs，创始人 2026-12-13）
const LUNAR_DAY = ['', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];
/** 上梁、殡葬所忌二十八宿中七星。 */
const QIXING = ['角', '亢', '奎', '娄', '鬼', '牛', '星'];
/** 岁破：日支冲太岁（年支以立春为界）。 */
const suiPo = (f: DayFacts) => (CHONG[f.yearZhi] === f.zhi ? `岁破日（日支${f.zhi}冲太岁${f.yearZhi}）` : null);
const QIZAO = ganzhiList('己巳，辛未，甲戌，乙亥，乙酉，壬子，乙卯，己未，庚申。');
const DATOUXIU = ganzhiList('壬子，癸丑，丙辰，丁已，戊午，已未，庚申，辛酉。');
const ZUOZAO = ganzhiList('甲子，乙丑，己巳，庚午，辛未，癸酉，甲戌，乙亥，癸未，甲申，壬辰，乙未，辛亥，癸丑，甲寅，乙卯，乙未，庚申。');
/** 作灶逐月宜支（节气月）：正二月戌丑，三四月子卯，五六月寅巳，七八月辰未，九十月午酉，十一十二月申亥。 */
const ZUOZAO_MONTH: Record<number, string> = { 1: '戌丑', 2: '戌丑', 3: '子卯', 4: '子卯', 5: '寅巳', 6: '寅巳', 7: '辰未', 8: '辰未', 9: '午酉', 10: '午酉', 11: '申亥', 12: '申亥' };
/**
 * 门光星（农历日）。原文大月一行误作「六月」，与下文「小月」对举，校作大月。
 * 原文「初八十一」缺逗号；1.8.0 起认作「初八、十二」（ZHENGLI R18：《剋择讲义》门光星诗推法与定局、《永吉通书》吉凶图均为大月初九至十一凶、十二吉）。
 */
const MENGUANG_BIG = [1, 2, 3, 7, 8, 12, 13, 14, 18, 19, 20, 24, 25, 29, 30];
const MENGUANG_SMALL = [1, 2, 6, 7, 11, 12, 13, 17, 18, 19, 23, 24, 28, 29];
const JIZAO = ganzhiList('丁卯，壬申，癸酉，甲戌，乙亥，已卯，庚辰，甲申，乙酉，丁亥，已丑，丁酉，癸卯，甲辰，丙午，已酉，辛亥，癸丑，乙卯，辛酉，癸亥。');
const QIUYI = ganzhiList('己酉，丙辰，壬辰。');
/** 正槟榔杀日（《剋择讲义》上册书页 90）：前五日「俗虽忌，宪书不忌宜合」，后五日「禄贵化则可用」。 */
const BINLANG_XIAN = ['己巳', '庚辰', '辛卯', '壬寅', '癸丑'];
const BINLANG_HUA = ['己卯', '庚寅', '戊辰', '辛丑', '壬子'];
/** 正槟榔杀月（书页 90，按女命地支、节气月）：子午卯酉女正五七月、寅申巳亥女二四八月、辰戌丑未女三六九月。 */
export const binlangMonth = (bride: string, monthNo: number) => ({ 子: [1, 5, 7], 午: [1, 5, 7], 卯: [1, 5, 7], 酉: [1, 5, 7], 寅: [2, 4, 8], 申: [2, 4, 8], 巳: [2, 4, 8], 亥: [2, 4, 8] } as Record<string, number[]>)[bride]?.includes(monthNo) ?? [3, 6, 9].includes(monthNo);
const SHUZHU = ganzhiList('丙寅，辛巳，戊申，己亥。');
const ZAOJIU = ganzhiList('丁卯，癸未，庚午，甲午，己未。');
const ZAOQU = ganzhiList('辛未，乙未，庚子。');
const YANGCAN = ganzhiList('甲子，丁卯，庚午，壬午，戊午。');
const CHUCAN = ganzhiList('甲子，庚午，癸酉，庚辰，乙酉，甲午，乙巳，甲申，壬午，乙未，癸卯，丙午，丁未，戊申，甲寅，戊午。');
/** 小儿剃头吉日（农历日）。 */
const TITOU: Record<number, string> = { 3: '欢', 4: '富贵', 5: '饮食', 7: '大吉', 8: '长命', 9: '吉', 10: '职禄', 11: '聪明', 13: '大吉', 14: '得财', 15: '大吉', 16: '盈利', 19: '吉庆', 22: '吉', 23: '大吉', 25: '财福', 26: '祥瑞', 29: '吉祥' };
const TITOU_PLAIN: Record<string, string> = { 欢: '欢喜', 饮食: '有吃有喝', 长命: '长寿', 职禄: '升职得禄', 盈利: '进财', 财福: '有财有福' };
const DAZANG = ganzhiList('壬申，癸酉，壬午，甲申，乙酉，丙申，丁酉，壬寅，丙午，己酉．庚申，辛酉。');
const XIAOZANG = ganzhiList('庚午，壬辰，甲辰，乙巳，甲寅，丙辰，庚寅。');

// ---- 1.5.0 新增入口所用的表（原文见各 listQuote 与 docs/rules/R-YXJ-B16-001.md）
/** 伏断日：日支配宿（《玉匣记》伏断日）。 */
const FUDUAN: Record<string, string> = { 子: '虚', 丑: '斗', 寅: '室', 卯: '女', 辰: '箕', 巳: '房', 午: '角', 未: '张', 申: '鬼', 酉: '觜', 戌: '胃', 亥: '壁' };
const isFuduan = (f: DayFacts) => FUDUAN[f.zhi] === f.xiu;
/** 火星日（节气月）：正四七十月、二五八十一月、三六九十二月各一组（《玉匣记》火星日）。 */
const HUOXING = [ganzhiList('乙丑，甲戌，癸末，壬辰，辛丑，庚戌，己未。'), ganzhiList('甲子，癸酉，壬午，辛卯，庚子，已酉，戊午。'), ganzhiList('壬申，辛巳，庚寅，已亥，戊申，丁巳。')];
const isHuoxing = (f: DayFacts) => HUOXING[(f.monthNo - 1) % 3].has(f.ganzhi);
/** 求男乞女：许真君《玉匣记》日期中明写「求男乞女」之日。 */
const QIUSI = ganzhiList('甲子乙丑丁卯戊辰己巳壬申'); // 甲子 1.32.0 补（D-0028 Q28）
/** 分家产吉日（节气月）。 */
const FENJIA: Record<number, Set<string>> = {
  1: ganzhiList('己卯；壬午，癸卯，丙午'), 2: ganzhiList('已酉，辛未，癸未，乙未，已亥，己未'), 3: ganzhiList('甲子，已卯，辛卯，庚子，癸卯'),
  4: ganzhiList('乙丑，庚午，壬午，辛亥，己卯，癸卯'), 5: ganzhiList('辛末，丙辰，己未，甲辰，戊辰'), 6: ganzhiList('乙亥，已卯，辛卯，己亥，癸卯'),
  7: ganzhiList('丙辰，戊辰，庚辰，壬辰'), 8: ganzhiList('乙丑，乙巳，甲戌，乙亥，乙亥，庚申'), 9: ganzhiList('庚午，壬午，丙午，辛酉'),
  10: ganzhiList('甲子，丙子，戊子，庚子'), 11: ganzhiList('乙丑，乙亥，丁丑，已丑，癸丑'), 12: ganzhiList('辛卯，癸卯，庚申，乙卯，壬申'),
};
/** 水痕日（农历日；小月原文《水痕日》作初三、《行船附忌日》作初二，两日并忌）。 */
const SHUIHEN_BIG = [1, 7, 11, 17, 23, 30];
const SHUIHEN_SMALL = [2, 3, 7, 12, 26];
/** 龙神会日（农历月→日；原文只列正月至十月，「月尽」为该月最后一日，记作 0）。 */
const LONGSHEN: Record<number, number[]> = { 1: [3, 8, 11, 25, 0], 2: [3, 9, 12, 0], 3: [3, 7, 27], 4: [8, 12, 17, 19], 5: [5, 11, 29], 6: [9, 27], 7: [7, 9, 15, 27], 8: [3, 8, 27], 9: [8, 15, 17], 10: [8, 15, 27] };
/** 造仓库吉日（按节气季）与修仓库吉日。 */
const CANG_ZAO: Record<string, Set<string>> = { 春: ganzhiList('己巳，丁巳，丁未'), 夏: ganzhiList('己巳，甲午'), 秋: ganzhiList('乙亥，壬午'), 冬: ganzhiList('辛未，庚寅，壬辰，乙未，乙亥，丙辰') };
const CANG_XIU = ganzhiList('甲子，乙丑，丙寅，丁卯，壬午，甲午，乙未');
const SEASON = (f: DayFacts) => '春春春夏夏夏秋秋秋冬冬冬'[f.monthNo - 1];
/** 作厕：天聋日、地哑日。 */
// 1.32.0（D-0028 Q36）：刻本首个天聋日作「丙子」，迁移本「甲子」系误
const TIANLONG = ganzhiList('丙子，丙寅，戊辰，丙申．庚子，壬子，丙辰');
const DIYA = ganzhiList('乙丑，丁卯，已卯，辛巳，乙未，丁酉，已亥，辛丑，辛亥，癸丑，辛酉');
/** 穿井、修井吉日。 */
const CHUANJING = ganzhiList('甲子，乙丑，甲午，庚子，辛丑，壬寅，乙巳，辛亥，辛酉，癸酉');
const XIUJING = ganzhiList('庚子，辛丑，甲申，癸丑，乙巳，丁巳，辛亥');
/** 天百空亡（农历日，开凿池塘所忌）。 */
const TIANBAIKONG = [5, 7, 13, 16, 17, 19, 21, 27, 29];

/**
 * 天贼（节气月建→日支）。1.7.0 起用通书排法：正辰、二酉、三寅、四未、五子、六巳、七戌、八卯、九申、十丑、十一午、十二亥
 * （《象吉通书》、《永宁通书》日家凶神杂忌定局、《鳌头通书大全》卷六正月戊辰庚辰列天贼；创始人 2026-12-06 裁决 ZHENGLI R11）。
 * 1.2.0–1.6.0 用《协纪辨方书》卷六「正月在丑，逆行十二辰」，留给将来的官修口径。
 */
export const TIANZEI: Record<string, string> = { 寅: '辰', 卯: '酉', 辰: '寅', 巳: '未', 午: '子', 未: '巳', 申: '戌', 酉: '卯', 戌: '申', 亥: '丑', 子: '午', 丑: '亥' };
// ---- 1.8.0（ZHENGLI R20、R26）：原文已列的忌项，推法取多书一致者。
/** 正四废（按节气季）：春庚申辛酉、夏壬子癸亥、秋甲寅乙卯、冬丙午丁巳（《永吉通书》《剋择讲义》《董公》一致）。 */
const SIFEI = ['庚申辛酉', '壬子癸亥', '甲寅乙卯', '丙午丁巳'];
const isSiFei = (f: DayFacts) => SIFEI[Math.floor((f.monthNo - 1) / 3)].includes(f.ganzhi);
/** 土瘟（节气月→日支）：正辰、二巳……十二卯（《永吉通书》卷十、《剋择讲义》动土忌例一致）。 */
const tuWen = (f: DayFacts) => ZHI[(f.monthNo + 3) % 12];
/** 天罡、河魁（节气月→日支；《永吉通书》嫁娶凶日表，与《协纪》同）。 */
const TIANGANG = '巳子未寅酉辰亥午丑申卯戌';
const HEKUI = '亥午丑申卯戌巳子未寅酉辰';
const kuiGang = (f: DayFacts) => (TIANGANG[f.monthNo - 1] === f.zhi ? '天罡' : HEKUI[f.monthNo - 1] === f.zhi ? '河魁' : null);
/** 阳错、阴错（节气月→日干支；《永吉通书》嫁娶凶日表，与《协纪》同）。 */
const YANGCUO = ['甲寅', '乙卯', '甲辰', '丁巳', '丙午', '丁未', '庚申', '辛酉', '庚戌', '癸亥', '壬子', '癸丑'];
const YINCUO = ['庚戌', '辛酉', '庚申', '丁未', '丙午', '丁巳', '甲辰', '乙卯', '甲寅', '癸丑', '壬子', '癸亥'];
/** 重丧（节气月→日干）：正甲二乙三戊四丙五丁六己七庚八辛九戊十壬十一癸十二己（《永吉通书》卷十三、《剋择讲义》三表一致）。 */
const ZHONGSANG = '甲乙戊丙丁己庚辛戊壬癸己';
/** 归忌（正丑二寅三子，三月一轮）、往亡（正寅二巳三申……）：入宅提醒用（ZHENGLI R27）。 */
const GUIJI = '丑寅子';
const WANGWANG = '寅巳申亥卯午酉子辰未戌丑';
/**
 * 气往亡（1.27.0，D-0023 第 4 点，R-YXJ-1Q0-004）：立春后七日、惊蛰后十四日、清明后二十一日、立夏后八日、芒种后十六日、小暑后二十四日、
 * 立秋后九日、白露后十八日、寒露后二十七日、立冬后十日、大雪后二十日、小寒后三十日。交节当天算第一日：《协纪》卷六「皆自交节日数之」；
 * 《鳌头通书》卷四钟义明按语例「正月十二立春，气往亡在正月十八」；《剋择讲义》表九「立春第七日」，两书一致。
 */
const QI_WANG = [7, 14, 21, 8, 16, 24, 9, 18, 27, 10, 20, 30];
const JIE12 = ['立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪', '小寒'];
export function isQiWang(f: Pick<DayFacts, 'date' | 'monthNo'>): boolean {
  return dayFacts(ymdNext(f.date, 1 - QI_WANG[f.monthNo - 1])).jieqi === JIE12[f.monthNo - 1];
}
/** 当天逢往亡、气往亡、归忌（1.25.0 D-0021 第 7 点；1.27.0 加气往亡）。 */
export const wangGuiOf = (f: Pick<DayFacts, 'monthNo' | 'zhi' | 'date'>): string[] =>
  [WANGWANG[f.monthNo - 1] === f.zhi && '往亡', isQiWang(f) && '气往亡', GUIJI[(f.monthNo - 1) % 3] === f.zhi && '归忌'].filter((x): x is string => !!x);
// ---- 1.9.0 新入口所用（推法见 docs/rules/R-YXJ-C41-001.md）
/** 月厌（节气月→日支）：正戌逆行。 */
const YUEYAN = '戌酉申未午巳辰卯寅丑子亥';
/** 血忌：正丑二未三寅四申五卯六酉七辰八戌九巳十亥十一午十二子（《六壬大全》《剋择讲义》一致）。 */
const XUEJI = '丑未寅申卯酉辰戌巳亥午子';
/** 血支：正丑顺行十二（《六壬大全》）。 */
const xueZhi = (f: DayFacts) => ZHI[f.monthNo % 12];
/** 破群日（《玉匣记》买猪篇）：庚寅、庚申、壬辰、戊辰、甲寅、己卯。 */
const POQUN = ['庚寅', '庚申', '壬辰', '戊辰', '甲寅', '己卯'];
/** 傍四废（按节气季，日干）：春庚辛、夏壬癸、秋甲乙、冬丙丁。 */
const PANGSIFEI = ['庚辛', '壬癸', '甲乙', '丙丁'];
/** ZHENGLI R37（1.10.0，只提醒）：白虎大杀入中宫日（甲子日起坎顺行九宫遇中宫者，《选择求真》卷四）。 */
const BAIHU_ZHONG = ['戊辰', '丁丑', '丙戌', '乙未', '甲辰', '癸丑', '壬戌'];
/** ZHENGLI R38（只提醒）：太岁神煞出游到中宫五日，不宜修中宫（《选择求真》卷七）。 */
const ZHONG_YOU = ['戊子', '己丑', '庚寅', '辛卯', '壬辰'];
/** ZHENGLI R41（只加注）：胡晖所列合寿木「木建日」（各月建日之纳音属木者，《选择求真》卷四）。 */
const MU_JIAN = ['庚寅', '辛卯', '戊辰', '己巳', '壬午', '癸未', '庚申', '辛酉', '戊戌', '己亥', '壬子', '癸丑'];
/** 受死（正戌二辰……）、月杀（正丑二戌三未四辰，四季循环），除虫用（R40）。 */
const SHOUSI = '戌辰亥巳子午丑未寅申卯酉';
const YUESHA = '丑戌未辰';
/** 造酒灭没日（《玉匣记》造曲造酒篇，按节气季的值日宿）：春氐箕、夏亢、秋奎、冬危。 */
const JIU_MIEMO = ['氐箕', '亢', '奎', '危'];
/** 季序：节气月寅卯辰为春（0）……亥子丑为冬（3）。 */
const jiOf = (f: DayFacts) => Math.floor((f.monthNo - 1) / 3);
/** 天转、地转日（按季，春夏秋冬）：《永吉通书》《鳌头通书》《六壬大全》同。 */
const ZHUAN_SHA = [['乙卯', '辛卯'], ['丙午', '戊午'], ['辛酉', '癸酉'], ['壬子', '丙子']];
/** 斧头杀（按季）：《鳌头通书》春辰夏未秋酉冬子。 */
const FUTOU = '辰未酉子';
/** 反支日（《玉匣记》进表上疏篇）：初一日支子丑→初六，寅卯→初五，辰巳→初四，午未→初三，申酉→初二，戌亥→初一。 */
function isFanZhi(f: DayFacts): boolean {
  const d = new Date(`${f.date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - (f.lunarDay - 1));
  const first = dayFacts(d.toISOString().slice(0, 10)).zhi;
  return f.lunarDay === 6 - Math.floor(ZHI.indexOf(first) / 2);
}


/** 人隔日（正七酉、二八未、三九巳、四十卯、五十一丑、六十二亥；《鳌头通书》养子纳婿）。 */
const RENGE = '酉未巳卯丑亥';
const isRenge = (f: DayFacts) => RENGE[(f.monthNo - 1) % 6] === f.zhi;
// ---- 1.32.0（D-0028）补用的几样神煞（按节气月，寅月起）
/** 益后、续世、天喜（《协纪》月表同；Q56 收养）。 */
const YIHOU = '子午丑未寅申卯酉辰戌巳亥';
const XUSHI = '丑未寅申卯酉辰戌巳亥午子';
const TIANXI = '戌亥子丑寅卯辰巳午未申酉';
/** 地贼（《永吉通书》卷六竖造日凶，与上梁、定磉同表；Q52）。 */
const DIZEI = '子子亥戌酉午午午巳辰卯子';
/** 荒芜（一月一字，《协纪》《永吉》同；Q58 第 5 条）。 */
const HUANGWU = '巳酉丑申子辰亥卯未寅午戌';
/** 上朔（按年干：甲年癸亥、乙年己巳……；Q42 宴客忌作乐）。 */
const SHANGSHUO: Record<string, string> = { 甲: '癸亥', 乙: '己巳', 丙: '乙亥', 丁: '辛巳', 戊: '丁亥', 己: '癸巳', 庚: '己亥', 辛: '乙巳', 壬: '辛亥', 癸: '丁巳' };
/** 三伏（Q33）：夏至后第三庚起初伏，立秋后第一庚起末伏，末伏十日止；节气当天逢庚算第一个。 */
const SANFU = new Map<number, [string, string]>();
export function inSanfu(date: string): boolean {
  const y = Number(date.slice(0, 4));
  if (!SANFU.has(y)) {
    const t = Solar.fromYmd(y, 6, 1).getLunar().getJieQiTable();
    const geng = (s: ReturnType<typeof Solar.fromYmd>, nth: number) => {
      let d = Solar.fromYmd(s.getYear(), s.getMonth(), s.getDay());
      for (let n = 0; ; d = d.next(1)) if (d.getLunar().getDayGan() === '庚' && ++n === nth) return d;
    };
    SANFU.set(y, [geng(t['夏至'], 3).toYmd(), geng(t['立秋'], 1).next(9).toYmd()]);
  }
  const [a, b] = SANFU.get(y)!;
  return date >= a && date <= b;
}
/** 暗金伏断（Q27，《选择求真》卷四）：七元禽星值年（1684 年毕宿起）定七政，按其起宿数十二支，逢亢娄牛鬼之支，且当日伏断。 */
const XIU28 = '角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸';
const QIZHENG: Record<string, string> = { 日: '房虚昴星', 月: '心危毕张', 火: '尾室觜翼', 水: '箕壁参轸', 木: '角斗奎井', 金: '亢娄牛鬼', 土: '氐女胃柳' };
const QZ_START: Record<string, string> = { 日: '虚', 月: '鬼', 火: '箕', 水: '毕', 木: '氐', 金: '奎', 土: '翼' };
export function isAnjinFuduan(f: DayFacts): boolean {
  const y0 = Number(f.date.slice(0, 4));
  const y = [y0, y0 - 1].find((c) => JIAZI[(((c - 1984) % 60) + 60) % 60] === f.yearGanzhi)!;
  const xiu = XIU28[(XIU28.indexOf('毕') + y - 1684) % 28];
  const star = Object.keys(QIZHENG).find((k) => QIZHENG[k].includes(xiu))!;
  const s = XIU28.indexOf(QZ_START[star]);
  const zhis = [...Array(12).keys()].filter((n) => '亢娄牛鬼'.includes(XIU28[(s + n) % 28])).map((n) => ZHI[n]);
  return zhis.includes(f.zhi) && isFuduan(f);
}
const AO = '《鳌头通书》';
const YONGJI = '《永吉通书》';
/** 《永吉通书》卷十三逐日大殓吉时（书页 485–486；docs/sources/data/B078-j12b-13.json j13-dalian-jishi，原印「己」读作巳时，「丁巳」第十四日当作丁丑）。 */
export const DALIAN: Record<string, string> = Object.fromEntries('甲子申酉 乙丑寅卯 丙寅申酉 丁卯巳申 戊辰巳申 己巳巳申 庚午辰巳 辛未辰巳 壬申未申 癸酉申酉 甲戌申酉 乙亥申酉 丙子卯辰 丁丑卯辰 戊寅巳申 己卯巳申 庚辰巳申 辛巳巳未 壬午巳午 癸未巳未 甲申巳酉 乙酉申酉 丙戌申酉 丁亥巳未 戊子寅申 己丑巳酉 庚寅未申 辛卯卯辰 壬辰申酉 癸巳丑未 甲午丑未 乙未申酉 丙申寅卯 丁酉卯申 戊戌申巳 己亥巳酉 庚子申丑 辛丑卯辰 壬寅亥子 癸卯丑未 甲辰巳申 乙巳申酉 丙午寅卯 丁未亥子 戊申巳申 己酉巳寅 庚戌巳申 辛亥巳未 壬子巳未 癸丑巳未 甲寅巳申 乙卯申酉 丙辰申酉 丁巳巳未 戊午申酉 己未酉巳 庚申未申 辛酉卯辰 壬戌申酉 癸亥申酉'.split(' ').map((x) => [x.slice(0, 2), x.slice(2)]));

function aoMonthRule(id: EventId, label: string, name: string, extra: Partial<EventRule> = {}): EventRule {
  const { byMonth, outer } = aoMonth(name);
  return {
    id, label, section: `${name}（${AO}）`, byMonth,
    listQuote: `${AO}「${name}」按月列了吉日，分主日、外日两档。`,
    ...extra,
    notes: (f) => [
      ...(outer[f.monthNo]?.has(f.ganzhi) ? [`${f.ganzhi}为本月「外」日，次吉`] : []),
      ...(byMonth[f.monthNo]?.size === 0 ? [`${AO}本月无${label}吉日`] : []),
      ...(extra.notes?.(f) ?? []),
    ],
  };
}

function AO_EVENTS(): EventRule[] {
  const susong = aoUse('公庭訴訟') as { 六壬理訟: Record<string, string[]> };
  const [zhiRi, faRi] = Object.values(susong.六壬理訟) as string[][];
  const zuolan = aoUse('小兒坐欄') as { 猖鬼敗亡: string[]; 逐月: Record<string, { 主: string[]; 外?: string[] }> };
  const kezhang = aoUse('雕刻印板') as { 逐月: Record<string, { 主: string[]; 外?: string[] }> };
  const muyu = aoUse('洗頭沐浴') as { 吉日: string[] };
  const chengfu = aoTable('逐月成服吉日') as { months: Record<string, { 主: string[]; 外?: string[] }> };
  const gaimu = aoTable('五音改墓吉月吉日') as { 會同改墓吉日: string[] };
  const fazan = aoTable('發攢棺厝鳴吠對日') as { 通用: string[] };
  const zl = aoMonths(zuolan.逐月);
  const kz = aoMonths(kezhang.逐月);
  const cf = aoMonths(chengfu.months);
  const SANFU_NOTE = (f: DayFacts) => (['立秋'].includes(f.jieqi) ? ['立秋日：洗头沐浴所忌'] : []);
  return [
    // E1 常用
    {
      id: 'jisi', label: '祭祀拜神', section: `祭祀鬼神通用日（${AO}）`, list: aoList('祭祀鬼神通用日'), ji: '建破',
      listQuote: `${AO}卷四《祭祀鬼神通用日》：宜祭祀、祈神、作福；忌天狗、游祸、寅日，建、破日。`,
      extraJi: (f) => (f.zhi === '寅' ? '寅日：祭祀所忌（《鳌头通书》）' : null),
      // 1.29.0（D-0025 第 7 点）：天狗、游祸照《剋择讲义》逐月值补判，在综合评级里不能用（server/b050.ts）
      notes: () => ['送灶、祭灶看「祭灶」那一项'],
    },
    {
      id: 'saomu', label: '扫墓祭墓', section: `祭墓吉日（${AO}）`, list: aoList('祭墓吉日'),
      listQuote: `${AO}卷四《祭墓吉日》22 日。`,
      notes: (f) => (['清明'].includes(f.jieqi) ? ['清明当日：俗例扫墓，不拘日表'] : []),
    },
    aoMonthRule('chuhuo', '出火移香火', '逐月避宅出火吉日', { notes: () => ['请出香火、安神位都看这里；跟着搬家一起安的，用搬家那天就行'] }),
    {
      id: 'chaiwu', label: '拆屋拆旧', section: `拆屋吉日（${AO}）`, list: aoList('拆屋吉日'), yi: '除破',
      listQuote: `${AO}卷四《拆屋吉日》34 日，除、破日；忌正四废、赤口、天贼日。`,
      extraJi: (f) => [
        isSiFei(f) && `正四废日（${f.ganzhi}）：拆屋所忌`,
        TIANZEI[f.monthZhi] === f.zhi && '天贼日：拆屋所忌（排法据通书）',
      ].filter((x): x is string => !!x),
      // 赤口、成日 1.32.0 起只提醒（d28Notes）
    },
    {
      id: 'muyu', label: '洗头沐浴', section: `洗头沐浴（${AO}）`, list: new Set(muyu.吉日),
      listQuote: `${AO}卷三《洗头沐浴》16 日；忌立秋、三伏、二社、四煞之神。`,
      notes: (f) => [...SANFU_NOTE(f), '四煞之神这里没算，在意的可以再请懂行的人看'], // 三伏、社日 1.32.0 起逐日提醒（d28Tips）
    },
    {
      id: 'yanke', label: '宴客开席', section: `铺筵设席（${AO}）`, ji: '破',
      match: (f) => ('除满定执危成开'.includes(f.jianchu) ? { top: false, reason: `${f.jianchu}日，铺筵设席所宜` } : null),
      miss: (f) => `${f.jianchu}日，不在《铺筵设席》所宜除、满、定、执、危、成、开之列`,
      listQuote: `${AO}卷三《铺筵设席》：宜除、满、定、执、危、成、开日；忌赤口、破日、酉日、上朔日（忌作乐）。`,
      notes: (f) => [
        ...(f.zhi === '酉' ? ['这天是酉日，不宜大摆酒席，几个人小聚、临时待客不忌；书里的化解法是写个大大的「酉」字倒着挂'] : []),
        ...(BAIHU_ZHONG.includes(f.ganzhi) ? ['白虎入中宫：忌坐中席'] : []),
      ],
      // 1.32.0（D-0028 Q42）：上朔日（按年干：甲年癸亥、乙年己巳……）忌作乐；赤口在综合评级降一等（Q22，server/zonghe.ts）
      extraJi: (f) => (SHANGSHUO[f.yearGan] === f.ganzhi ? `这天是上朔日（${f.yearGan}年${f.ganzhi}），古书说摆酒席不宜奏乐` : null),
    },
    {
      id: 'chengfu', label: '成服戴孝', section: `逐月成服吉日（${AO}）`, byMonth: cf.byMonth,
      listQuote: `${AO}卷五《逐月成服吉日》。`,
    },
    {
      id: 'gaizang', label: '修坟改葬', section: `会同改墓吉日（${AO}）`, list: new Set(gaimu.會同改墓吉日), ji: '建破',
      listQuote: `${AO}卷五《五音改墓吉月吉日》会同改墓吉日；忌月建、转杀同日。`,
      extraJi: (f) => (ZHUAN_SHA[jiOf(f)].includes(f.ganzhi) ? '转杀日：改墓所忌' : null),
      notes: (f) => [...(new Set(fazan.通用).has(f.ganzhi) ? ['这天是鸣吠对日，特别适合捡骨、移棺'] : []), '五音（宫商角徵羽）改墓吉月需墓主五音，未计'],
    },
    // E2 次常用
    {
      id: 'yangzi', label: '收养入赘', section: `养子纳婿（${AO}）`,
      match: (f) => {
        const de = deShen(f);
        const hd = yxjHuangHei(f.jianchu).label === '黄道';
        // 1.32.0（D-0028 Q56）：书列益后、续世、天喜也宜（按月建，同《协纪》），只升不降
        const m = f.monthNo - 1;
        const more = [YIHOU[m] === f.zhi && '益后', XUSHI[m] === f.zhi && '续世', TIANXI[m] === f.zhi && '天喜'].filter((x): x is string => !!x);
        return de.length || hd || more.length ? { top: de.length > 0 && hd, reason: [de.length && `值${de.join('、')}`, hd && '黄道日', more.length && `值${more.join('、')}`].filter(Boolean).join('、') + '，养子所宜' } : null;
      },
      miss: (f) => `${f.ganzhi}日无天德月德、益后续世天喜，非黄道日，不在《养子纳婿》所宜之列`,
      extraJi: (f) => (isRenge(f) ? `人隔日（${f.zhi}）：养子纳婿所忌` : null),
      listQuote: `${AO}卷三《养子纳婿》：养子宜天德、月德、天月德合、黄道、益后、续世、六合、天喜；纳婿宜忌与嫁娶同，忌人隔日。`,
      notes: () => ['入赘办婚礼的，日子按「婚嫁」挑'],
    },
    {
      id: 'jiebai', label: '认亲结拜', section: `兄弟结义（${AO}）`, ji: '破',
      match: (f) => {
        const de = deShen(f);
        const hd = yxjHuangHei(f.jianchu).label === '黄道';
        return de.length || hd ? { top: de.length > 0 && hd, reason: [de.length && `值${de.join('、')}`, hd && '黄道日'].filter(Boolean).join('、') + '，结义所宜' } : null;
      },
      miss: (f) => `${f.ganzhi}日无天德月德、非黄道日，不在《兄弟结义》所宜之列`,
      extraJi: (f) => (isRenge(f) ? `人隔日（${f.zhi}）：结义契拜所忌` : null),
      listQuote: `${AO}卷三《兄弟结义（小儿契拜父母）》：宜司命、黄道、生炁、天德、月德、天月德合、五合、六合、三合；忌五离、八绝、人隔、赤口、咸池、天败、六不成、破日。`,
      notes: () => ['五离、八绝、天败这几样这里没算，在意的可以再请懂行的人看'], // 1.32.0（D-0028 Q43）：咸池、六不成在综合评级降一等，赤口只提醒（server/zonghe.ts）
    },
    {
      id: 'susong', label: '诉讼打官司', section: `公庭诉讼（${AO}）`, ji: '破', wantDe: true,
      match: (f) => (new Set(zhiRi).has(f.ganzhi) ? { top: false, reason: `${f.ganzhi}为制日（干剋支），上讼下用` } : new Set(faRi).has(f.ganzhi) ? { top: false, reason: `${f.ganzhi}为伐日（支剋干），下讼上用` } : null),
      miss: (f) => `${f.ganzhi}日非六壬理讼制日、伐日（不在《公庭诉讼》所用之列）`,
      extraJi: (f) => [kuiGang(f) && `${kuiGang(f)}日（魁罡）：诉讼所忌`, f.gan === '癸' && '癸日：诉讼所忌'].filter((x): x is string => !!x),
      listQuote: `${AO}卷三《公庭诉讼》：宜天德、月德、天月德合、成、定日；忌破、罪至、刑狱、伏罪、牢日、天狱、天吏、魁罡、勾绞、癸日。六壬理讼：制日上讼下、伐日下讼上。`,
      notes: (f) => ['仅作民俗参考，不构成法律意见；刑狱、伏罪、牢日、天狱、天吏、勾绞这几样这里没算，在意的可以再请懂行的人看' /* 1.38.0 第 14 条：罪至 1.32.0 起已提醒 */, ...('成定'.includes(f.jianchu) ? [`${f.jianchu}日：本篇说诉讼宜成日、定日`] : [])],
    },
    aoMonthRule('xiuqiao', '修路建桥', '逐月竖桥下桥石上石板行桥通用吉日'),
    { id: 'nibi', label: '泥壁粉刷', section: `泥壁吉日（${AO}）`, list: aoList('泥壁吉日'), ji: '破', listQuote: `${AO}卷四《泥壁吉日》24 日。` },
    aoMonthRule('zhuanglian', '打造首饰妆奁', '逐月造作妆奁吉日'),
    {
      id: 'kezhang', label: '刻章刻碑', section: `雕刻印板牌坊（${AO}）`, byMonth: kz.byMonth, wantDe: true, yi: '成开除满',
      listQuote: `${AO}卷三《雕刻印板牌坊》逐月开列；宜天月德、二德合、成开除满日；忌天火、天贼、荒芜、正四废、伏断、灭没等。`,
      extraJi: (f) => [
        TIANZEI[f.monthZhi] === f.zhi && '天贼日：雕刻所忌（排法据通书）',
        isSiFei(f) && `正四废日（${f.ganzhi}）：雕刻所忌`,
        isFuduan(f) && `伏断日（${f.zhi}日${f.xiu}宿）：雕刻所忌`,
      ].filter((x): x is string => !!x),
      notes: (f) => [...(kz.outer[f.monthNo]?.has(f.ganzhi) ? [`${f.ganzhi}为本月「外」日，次吉`] : []), '天火、天地独火、天休废、灭没、亡赢、天穷、财离这几样这里没算，在意的可以再请懂行的人看'],
    },
    {
      id: 'zuolan', label: '小儿学坐', section: `小儿坐栏（${AO}）`, byMonth: zl.byMonth,
      extraJi: (f) => (zuolan.猖鬼敗亡.includes(f.ganzhi) ? `猖鬼败亡日（${f.ganzhi}）：小儿坐栏所忌` : null),
      listQuote: `${AO}卷三《小儿坐栏》逐月开列；忌猖鬼败亡日；坐栏轿日时另按命干忌三合（甲己命忌巳酉丑等）。`,
      notes: () => ['勾绞、六不成、空亡、关煞这几样这里没算，在意的可以再请懂行的人看'], // 1.32.0（D-0028 Q80）
    },
    aoMonthRule('zaochuang', '造床', '逐月造床吉日', { extraJi: (f) => (['心', '昴', '奎', '娄', '箕', '尾', '参', '危'].includes(f.xiu) ? `造床忌宿歌：心昴奎娄箕尾参，危宿逢之总不安（今日${f.xiu}宿）` : null) }),
    aoMonthRule('shezhai', '设斋建醮', '设斋建醮·逐月设斋建醮吉日', { notes: (f) => (['戊辰', '戊戌'].includes(f.ganzhi) ? [`这天是${f.ganzhi}日，《道门定制》说不可上章（焚化表文）`] : []) }),
    // E3 农牧
    aoMonthRule('jiaoniu', '教牛', '逐月教牛吉日'),
    aoMonthRule('chuanniu', '穿牛鼻', '逐月穿牛吉日'),
    aoMonthRule('jiaomaju', '教马驹', '逐月教马驹吉日'),
    aoMonthRule('yangzhan', '作羊栈', '逐月作羊栈吉日'),
    aoMonthRule('shixin', '五谷试新', '逐月试新吉日'),
    {
      id: 'zaihua', label: '栽接花果', section: `栽接移花果吉日（${AO}）`, list: aoList('栽接移花果吉日'), yi: '满成收开闭',
      listQuote: `${AO}卷四《栽接移花果吉日》：宜满、成、收、开、闭日；甲子、丙子、丁丑、己卯、癸未、壬辰；正月丙日。`,
      match: (f) => (aoList('栽接移花果吉日').has(f.ganzhi) || (f.monthNo === 1 && f.gan === '丙') ? { top: '满成收开闭'.includes(f.jianchu), reason: `${f.ganzhi}日，栽接移花果所宜` } : null),
      extraJi: (f) => (f.gan === '乙' ? '彭祖百忌：乙不栽植，千株不长' : null),
    },
  ];
}

export const EVENTS: EventRule[] = [
  {
    id: 'chuxing', label: '出行远行', section: '出行通用吉日', liJue: true, ji: '闭破', yi: '满成开',
    list: ganzhiList('甲子，乙丑，丙寅，丁卯，庚午，辛未，甲戌，乙亥，丁丑，己卯，甲申，丙戌，庚寅，辛卯，甲午，庚子，辛丑，壬寅，癸卯，丙午，丁未，已酉，癸丑，甲寅，乙卯，庚申。'),
    listQuote: '甲子，乙丑，丙寅，丁卯，庚午，辛未，甲戌，乙亥，丁丑，己卯，甲申，丙戌，庚寅，辛卯，甲午，庚子，辛丑，壬寅，癸卯，丙午，丁未，己酉，癸丑，甲寅，乙卯，庚申。宜满、成、开日。',
    extraJi: (f) => (f.zhi === '巳' ? '彭祖百忌：巳不远行，财物伏藏' : f.zhi === '申' ? '四逆日：申不行' : null),
    // 1.11.0（ZHENGLI 11.1 D4）：《玉匣记》出行原文无往亡、归忌，专项不忌；1.26.0（D-0022 第 3 点）起综合评级降一等；1.27.0 加气往亡（D-0023 第 4 点）。
    notes: (f) => [
      WANGWANG[f.monthNo - 1] === f.zhi && '往亡日：《协纪辨方书》《永吉通书》均忌远行；《玉匣记》不忌，合看降一等',
      isQiWang(f) && '气往亡日：《协纪辨方书》与往亡同忌远行；《玉匣记》不忌，合看降一等',
      GUIJI[(f.monthNo - 1) % 3] === f.zhi && '归忌日：《协纪辨方书》忌远回、归家；《玉匣记》不忌，合看降一等',
    ].filter((x): x is string => !!x),
  },
  {
    id: 'kaiye', label: '开业开张', section: '开张店肆吉日', yi: '成满开', ji: '闭破', star: ['开店'],
    list: ganzhiList('甲子，乙丑，丙寅，己巳，庚午，辛未，甲戌，乙亥，丙子，乙卯，壬午，癸未，甲申，庚寅，辛卯，乙未，已亥，庚子，癸卯，丙午，壬子，甲寅，乙卯，己未，庚申，辛酉。'),
    listQuote: '与开仓、入仓、出宝、藏宝日同用，宜成、满、开日。甲子，乙丑，丙寅，己巳，庚午，辛未，甲戌，乙亥，丙子……己未，庚申，辛酉。',
  },
  {
    id: 'qiyue', label: '签约交易', section: '立契交易吉日', yi: '执成', ji: '破', wantDe: true,
    list: ganzhiList('辛未，丙子，丁丑，壬午，癸未，甲申，辛卯，乙未，壬辰，庚子，戊申，壬子，癸卯，丁未，乙未，甲寅，乙卯，辛酉。'),
    listQuote: '辛未，丙子，丁丑，壬午，癸未，甲申，辛卯，乙未，壬辰，庚子，戊申，壬子，癸卯，丁未，甲寅，乙卯，辛酉。宜天德、月德，执、成日。忌长、短星。',
    extraJi: (f) => (isLongShort(f) ? '长短星日：忌签约交易' : f.gan === '己' ? '彭祖百忌：己不破券，二主并亡' : null),
  },
  {
    id: 'banjia', label: '搬家入宅', section: '入宅移居吉日', ji: '破', star: ['移徙', '入宅'], liJue: true,
    list: ganzhiList('甲子，乙丑，丙寅，戊辰，庚午，丁丑，戊寅，乙酉，庚寅，壬辰，癸巳，乙未，壬寅，癸卯，甲辰，丙午，辛亥，癸丑，丙辰，丁巳，壬成。'),
    listQuote: '甲子，乙丑，丙寅，戊辰，庚午，丁丑，戊寅，乙酉，庚寅，壬辰，癸巳，乙未，壬寅，癸卯，甲辰，丙午，辛亥，癸丑，丙辰，丁巳，壬戌。',
    // ZHENGLI R27（1.8.0）：《玉匣记》入宅无宜忌文字，只加提醒，不降级；1.26.0（D-0022 第 3 点）起往亡合看降一等；
    // 1.27.0（D-0023 第 3、4 点）：归忌也降一等（《协纪》卷十「归忌：忌般移、远回；与德合赦愿并犹忌」，与往亡同一分量），加气往亡。
    notes: (f) => [
      GUIJI[(f.monthNo - 1) % 3] === f.zhi && '归忌日：《协纪》《象吉通书》《永吉通书》《剋择讲义》均忌入宅、移徙；《玉匣记》不忌，合看降一等',
      WANGWANG[f.monthNo - 1] === f.zhi && '往亡日：《协纪》《永吉通书》《剋择讲义》均忌入宅、移徙；《玉匣记》不忌，合看降一等',
      isQiWang(f) && '气往亡日：《协纪辨方书》与往亡同忌入宅、移徙；《玉匣记》不忌，合看降一等',
    ].filter((x): x is string => !!x),
  },
  {
    id: 'maifang', label: '买房置产', section: '买田地房产吉日', yi: '定成', ji: '破',
    list: ganzhiList('辛未，丙子，丁丑，壬午，癸末，甲申，辛卯，壬辰，乙未，庚子，癸卯，丁未，戊申，壬子，甲寅，乙卯，己未，辛酉。'),
    listQuote: '辛未，丙子，丁丑，壬午，癸未，甲申，辛卯，壬辰，乙未，庚子，癸卯，丁未，戊申，壬子，甲寅，乙卯，己未，辛酉。宜定、成日。',
    extraJi: (f) => (f.gan === '戊' ? '彭祖百忌：戊不受田，田主不祥' : null),
  },
  {
    id: 'dongtu', label: '破土动工', section: '动土开基吉日', yi: '除定执成开', ji: '建破平收', wantDe: true, star: ['造作', '起造', '起盖', '修造'],
    list: ganzhiList('甲子，癸酉，戊寅，已卯，庚辰，辛巳，甲申，丙戌，甲午，丙申，戊戌，已亥，庚子、甲辰。癸丑。'),
    listQuote: '甲子，癸酉，戊寅，己卯，庚辰，辛巳，甲申，丙戌，甲午，丙申，戊戌，己亥，庚子，甲辰，癸丑。宜天德、月德、月空、天恩、黄道，及除、定、执、成、开日。忌土瘟、土府、土忌、天贼、月建与天地转杀、九土鬼与建、破、平、收日，同前凶。',
    extraJi: (f) => {
      const out: string[] = [];
      if (f.ganzhi === '戊午') out.push('戊午日，黄帝死日，忌动土');
      if (TUFU[f.monthZhi] === f.zhi) out.push('土符日：土神所在，忌破土、兴造动土（推法据《协纪辨方书》卷六）');
      if (TIANZEI[f.monthZhi] === f.zhi) out.push('天贼日：《动土开基吉日》所忌（排法据通书）');
      if (f.tuWang) out.push('土王用事后（至四立前一日）：忌兴造动土（《协纪辨方书》卷十）');
      if (tuWen(f) === f.zhi) out.push('土瘟日：《动土开基吉日》所忌（推法据《永吉通书》《剋择讲义》）');
      // 1.11.0（ZHENGLI 11.1 D3）：原文「天地转杀」；天转、地转日据《永吉通书》《鳌头通书》《六壬大全》三书一致。
      const zz = ZHUAN_SHA[jiOf(f)];
      if (zz.includes(f.ganzhi)) out.push(`${zz[0] === f.ganzhi ? '天转' : '地转'}日（${f.ganzhi}）：动土所忌（天地转杀）`);
      return out;
    },
    notes: (f) => [
      f.tuWang && '土王用事：胡晖《选择求真》只忌此段内戊己日（并忌修中宫）；《协纪辨方书》说整段都忌，这里按《协纪》算',
      ZHONG_YOU.includes(f.ganzhi) && `${f.ganzhi}日：太岁神煞出游到中宫（戊子至壬辰五日），不宜修中宫（《选择求真》；已出火移居者不拘）`,
      f.ganzhi === '癸未' && '癸未日：只有《永吉通书》说是土公死日，忌动土（只作提醒）',
    ].filter((x): x is string => !!x),
  },
  {
    id: 'shangren', label: '上任入职', section: '上官赴任吉日', ji: '建破平收满闭', star: ['上官', '赴任'], liJue: true,
    list: ganzhiList('甲子，丙寅，丁卯，戊辰，己巳，庚午，乙亥，丙子，已卯，壬午，甲申，乙酉，丙戌，戊子，癸巳，已亥，庚子，壬寅，丙午，戊申，庚戌，辛亥，壬子，癸丑，庚申，辛酉。'),
    listQuote: '甲子，丙寅，丁卯，戊辰，己巳，庚午，乙亥，丙子，己卯，壬午，甲申，乙酉，丙戌，戊子，癸巳，己亥，庚子，壬寅，丙午，戊申，庚戌，辛亥，壬子，癸丑，庚申，辛酉。忌建、破、平、收、满、闭日。',
    extraJi: (f) => ([4, 7, 16, 19, 28].includes(f.lunarDay) ? '四不祥日：上官初四不为祥，初七十六最堪伤，十九更嫌二十八' : null),
  },
  {
    id: 'ruxue', label: '入学拜师', section: '入学吉日', yi: '平定成开', ji: '闭破',
    list: ganzhiList('甲戌，乙亥，丙子，癸未，甲申，丁亥，庚寅，辛卯，壬辰，乙未，丙申，癸卯，甲辰，乙巳，丙午，丁未，甲寅，乙卯，丙辰，庚申，辛酉。'),
    listQuote: '甲戌，乙亥，丙子，癸未，甲申，丁亥，庚寅，辛卯，壬辰，乙未，丙申，癸卯，甲辰，乙巳，丙午，丁未，甲寅，乙卯，丙辰，庚申，辛酉。宜平、定、成、开日。忌闭、破、先贤死葬并四废日。',
    extraJi: (f) => [
      ['乙丑', '丙寅', '辛未'].includes(f.ganzhi) && '先贤死葬日（孔子乙丑日死、葬；仓颉丙寅日死、辛未日葬）：忌入学求师',
      isSiFei(f) && `正四废日（${f.ganzhi}）：《入学吉日》所忌四废日`,
    ].filter((x): x is string => !!x),
  },
  {
    id: 'kaoshi', label: '考试面试', section: '应试赴举吉日', ji: '破',
    byMonth: {
      1: EXAM('乙丑，辛未，乙未，丁酉'), 2: EXAM('丙寅，已卯，辛卯，壬寅，癸卯，丙申，丁巳'), 3: EXAM('癸酉，庚辰，丁酉，己酉'),
      4: EXAM('庚辰，甲辰，壬辰，甲子，庚子'), 5: EXAM('甲申，乙亥，庚辰，甲辰，丁亥'), 6: EXAM('丙寅，庚寅，甲寅'), 7: EXAM('辛未，丁未'),
      8: EXAM('丙寅，庚寅，癸巳，乙巳，丁巳'), 9: EXAM('己巳，癸巳，丁酉，已卯'), 10: EXAM('庚辰，庚午，甲午，壬辰'), 11: EXAM('甲子，庚子，乙巳'),
      12: EXAM('甲申，丙申，辛卯，癸卯，甲子，庚子，庚午'),
    },
    listQuote: '应试赴举吉日，逐月开列（正月：乙丑，辛未，乙未，丁酉；二月：丙寅，己卯，辛卯，壬寅，癸卯，丙申，丁巳……）。',
  },
  {
    id: 'shoucai', label: '收账纳财', section: '纳财收债吉日', yi: '收满', ji: '破', wantDe: true,
    list: ganzhiList('乙丑，丙寅，壬午，庚寅，庚子，乙巳，丙午，甲寅，辛酉。'),
    listQuote: '乙丑，丙寅，壬午，庚寅，庚子，乙巳，丙午，甲寅，辛酉。宜天、月德，收、满日。',
    extraJi: (f) => (isLongShort(f) ? '长短星日：忌纳财' : null),
  },
  {
    id: 'anchuang', label: '安床', section: '安床吉日', yi: '开危', ji: '建破平收',
    list: ganzhiList('甲子，乙丑，丙寅，丁卯，己巳，庚午，辛未，甲戌，丙子，丁丑，庚辰，辛巳，乙酉，丙戌，丁亥，戊子，癸巳，丁酉，戊戌，已亥，庚子，壬寅，癸卯，甲辰，乙巳，丙午，甲寅，乙卯，丙辰，丁巳，戊午，己未，辛酉，壬戌。'),
    listQuote: '甲子，乙丑，丙寅，丁卯，己巳……己未，辛酉，壬戌。宜开、危日。忌建、破、平、收日，及申日。',
    notes: (f) => (f.siLiJue ? [`${f.siLiJue}：《剋择讲义》列为大忌，合看不宜`] : []),
    extraJi: (f) => (f.zhi === '申' ? '彭祖百忌：申不安床，鬼祟入房' : ['心', '昴', '奎', '娄', '箕', '尾', '参', '危'].includes(f.xiu) ? `造床忌宿歌：心昴奎娄箕尾参，危宿逢之总不安（今日${f.xiu}宿）` : null),
  },
  {
    id: 'caiyi', label: '裁衣做衣', section: '合帐裁衣吉日', yi: '成开', ji: '破',
    list: ganzhiList('甲子，乙丑，戊辰，己巳，癸酉，甲戌，丙子，丁丑，已卯，丙戌，丁亥，戊子，已丑，庚寅，壬辰，癸巳，甲午，乙未，丙申，戊戌，庚子，辛丑，癸卯，甲辰，乙巳，癸丑，甲寅，乙卯，丙辰，戊申，辛酉，壬戍。'),
    listQuote: '甲子，乙丑，戊辰，己巳，癸酉……辛酉，壬戌。裁衣喜：成、开日。忌天贼、火星、长短星。',
    extraJi: (f) => [
      isLongShort(f) && '长短星日：忌裁衣',
      TIANZEI[f.monthZhi] === f.zhi && '天贼日：《合帐裁衣吉日》所忌（排法据通书）',
      isHuoxing(f) && '火星日：《合帐裁衣吉日》所忌',
    ].filter((x): x is string => !!x),
    notes: (f) => (f.siLiJue ? [`${f.siLiJue}：《剋择讲义》列为大忌，合看不宜`] : []),
  },
  // ---------------- 1.3.0 新增（docs/rules/ZHENGLI.md 第三节 A 级；各条规则记录 docs/rules/R-YXJ-*.md）
  {
    id: 'dinghun', label: '订婚定亲', section: '纳婿定亲吉日', yi: '定成', ji: '建破',
    list: ganzhiList('丙寅，丁卯，戊寅，已卯，丙戌，戊子，壬辰，癸巳，壬寅，癸卯，丙午，丁未，壬子，甲寅．乙卯，丁巳，戊午，己未。'),
    listQuote: '丙寅，丁卯，戊寅，己卯，丙戌，戊子，壬辰，癸巳，壬寅，癸卯，丙午，丁未，壬子，甲寅，乙卯，丁巳，戊午，己未。忌建、破、魁星、勾绞日，宜黄道、三合、定、成等日。',
    notes: (f) => [
      ...(f.siLiJue ? [`${f.siLiJue}：《剋择讲义》列为大忌，合看不宜`] : []),
      // 1.30.0（ZHENGLI N4「按建议执行」，R-YXJ-1T0-008）：槟榔杀只忌纳采、送聘，不忌嫁娶日（《剋择讲义》上册书页 90–91）
      ...(BINLANG_XIAN.includes(f.ganzhi) ? [`${f.ganzhi}日是闽台俗说的槟榔杀日（只忌订婚纳采、送聘）：官修历书不忌；台湾最讲究，漳州、厦门一带不太管（只提醒）`] : []),
      ...(BINLANG_HUA.includes(f.ganzhi) ? [`${f.ganzhi}日是闽台俗说的槟榔杀日（只忌订婚纳采、送聘）：取禄、贵人化解就可以用；台湾最讲究，漳州、厦门一带不太管（只提醒）`] : []),
    ],
  },
  {
    id: 'shangliang', label: '上梁', section: '上梁吉日', yi: '满平成闭', ji: '破', wantDe: true, star: ['造作', '起造', '起盖', '修造'],
    // 原文「乙己」不成立，1.4.0 起认作「乙巳」（创始人 2026-12-06 裁决，同「壬成→壬戌」之例），表内 36 日。
    list: ganzhiList('甲子，乙丑，丁卯，戊辰，己巳，庚午，辛未，壬申，甲戌，丙子，戊寅，庚辰，壬午，甲申，丙戌，戊子，庚寅，甲午，丙申，丁酉，戊戌，己亥，庚子，辛丑，壬寅，癸卯，乙己，丁未，已酉，丁巳，辛亥，癸丑，乙卯，己未，辛酉，癸亥。'),
    listQuote: '甲子，乙丑，丁卯，戊辰……己未，辛酉，癸亥。宜忌与「定磉」同：宜天月德、天月德合、天福、天富、天喜、天恩、月恩，及满、平、成、闭日；忌四正废、天地贼、天地火日。上梁日忌二十八宿中七星：角、亢、奎、娄、鬼、牛、星。忌冲宅主命，忌岁破日。',
    extraJi: (f) => {
      const out: string[] = [];
      if (QIXING.includes(f.xiu)) out.push(`上梁忌二十八宿中七星：角、亢、奎、娄、鬼、牛、星（今日${f.xiu}宿）`);
      if (TIANZEI[f.monthZhi] === f.zhi) out.push('天贼日：「定磉」所忌天地贼（排法据通书）');
      if (isSiFei(f)) out.push(`正四废日（${f.ganzhi}）：「定磉」所忌四正废`);
      const sp = suiPo(f);
      if (sp) out.push(sp);
      return out;
    },
    notes: (f) => [`日冲属${f.chong}：宅主属${f.chong}者不用（上梁忌冲宅主命）`],
  },
  {
    id: 'xiuzao', label: '修造起房', section: '起造吉日', yi: '成开', ji: '破', star: ['造作', '起造', '起盖', '修造'],
    match: (f) => {
      const a = QIZAO.has(f.ganzhi);
      const b = DATOUXIU.has(f.ganzhi);
      if (!a && !b) return null;
      return { top: b, reason: [a && `${f.ganzhi}日在《起造吉日》之列`, b && `${f.ganzhi}日为大偷修日（凶神朝天，修造大吉）`].filter(Boolean).join('；') };
    },
    miss: (f) => `${f.ganzhi}日不在《起造吉日》之列，亦非大偷修日`,
    listQuote: '己巳，辛未，甲戌，乙亥，乙酉，壬子，乙卯，己未，庚申。宜成、开日。（大偷修日：壬子，癸丑，丙辰，丁巳，戊午，己未，庚申，辛酉。此八日，凶神朝天，修造大吉。）',
  },
  {
    id: 'anzao', label: '安灶', section: '作灶吉日',
    match: (f) => {
      const a = ZUOZAO.has(f.ganzhi);
      const b = ZUOZAO_MONTH[f.monthNo].includes(f.zhi);
      if (!a && !b) return null;
      return { top: a && b, reason: [a && `${f.ganzhi}日在《作灶吉日》之列`, b && `${MONTH_CN[f.monthNo]}月宜${ZUOZAO_MONTH[f.monthNo].split('').join('、')}日`].filter(Boolean).join('；') };
    },
    miss: (f) => `${f.ganzhi}日不在《作灶吉日》之列，亦非本月宜用之支`,
    listQuote: '宜向西南，吉；东北，凶。甲子，乙丑，己巳，庚午，辛未，癸酉，甲戌，乙亥，癸未，甲申，壬辰，乙未，辛亥，癸丑，甲寅，乙卯，乙未，庚申。正、二月：戌、丑日；三、四月：子、卯日；五、六月：寅、巳日；七、八月：辰、未日；九、十月：午、酉日；十一、十二月：申、亥日。',
    extraJi: (f) => (f.gan === '丙' ? '彭祖百忌：丙不修灶，必见火殃' : null),
    // 1.30.0（ZHENGLI 16B-14，16C-15）：换燃气灶不算作灶；灶的坐向另有一说；拆旧灶另忌（综合评级里的《剋择讲义》拆灶凶日）
    notes: (f) => [
      '《玉匣记》说作灶宜向西南、忌向东北，只是这一部书的说法；灶口朝哪边看「推算」里的「安灶方位」',
      `灶的坐向，《剋择讲义》按年定：申子辰、寅午戌年灶坐东向西，巳酉丑、亥卯未年坐北向南；今年${f.yearZhi}年，${'申子辰寅午戌'.includes(f.yearZhi) ? '坐东向西' : '坐北向南'}`,
      '只换燃气灶（电磁炉同理）的不必另择日：古书说的「作灶」指砌的灶，《剋择讲义》注解本注明「现时瓦斯炉非灶」',
    ],
  },
  {
    id: 'anmen', label: '安门', section: '门光星吉日',
    match: (f) => ((f.lunarMonthDays === 30 ? MENGUANG_BIG : MENGUANG_SMALL).includes(f.lunarDay) ? { top: false, reason: `${f.lunarMonthDays === 30 ? '大' : '小'}月${LUNAR_DAY[f.lunarDay]}，值门光星` } : null),
    // 1.30.0（ZHENGLI 16B-44）：《剋择讲义》门光星分三等，半吉的几天「从权可用」
    miss: (f) => `${f.lunarMonthDays === 30 ? '大' : '小'}月${LUNAR_DAY[f.lunarDay]}不在《门光星吉日》之列${(f.lunarMonthDays === 30 ? [4, 5, 6, 15, 16, 17, 26, 27, 28] : [3, 4, 5, 14, 15, 16, 25, 26, 27]).includes(f.lunarDay) ? '（《剋择讲义》作半吉，从权可用）' : ''}`,
    listQuote: '庚寅日、门大夫死日忌。大月：初一，初二，初三，初七，初八，十二，十三，十四，十八，十九，二十，二十四，二十五，二十九，三十。小月：初一，初二，初六，初七，十一，十二，十三，十七，十八，十九，二十三，二十四，二十八，二十九。附作门忌：春不作东门，夏不作南门，秋不作西门，冬不作北门。',
    extraJi: (f) => (f.ganzhi === '庚寅' ? '庚寅日，门大夫死日，忌作门' : null),
    notes: (f) => [
      `${['', '春', '春', '春', '夏', '夏', '夏', '秋', '秋', '秋', '冬', '冬', '冬'][f.monthNo]}不作${['', '东', '东', '东', '南', '南', '南', '西', '西', '西', '北', '北', '北'][f.monthNo]}门`,
      // ZHENGLI R28（1.8.0）：安门周堂债木日，只作提醒。
      (f.lunarMonthDays === 30 ? [3, 11, 19, 27] : [2, 10, 18, 26]).includes(f.lunarDay) &&
        '安门周堂值「债木」：《剋择讲义》《永吉通书》（债不星日）均忌安门；专项按《玉匣记》门光星，只作提醒',
    ].filter((x): x is string => !!x),
  },
  {
    id: 'jizao', label: '祭灶', section: '祈祀灶神吉日', yi: '除成开',
    match: (f) => {
      const a = JIZAO.has(f.ganzhi);
      const b = f.gan === '癸';
      if (!a && !b) return null;
      return { top: b, reason: [a && `${f.ganzhi}日在《祈祀灶神吉日》之列`, b && '六癸日，祀灶所宜'].filter(Boolean).join('；') };
    },
    miss: (f) => `${f.ganzhi}日不在《祈祀灶神吉日》之列，亦非癸日`,
    listQuote: '丁卯，壬申，癸酉，甲戌，乙亥，己卯，庚辰，甲申，乙酉，丁亥，己丑，丁酉，癸卯，甲辰，丙午，己酉，辛亥，癸丑，乙卯，辛酉，癸亥。宜除、成、开日，每月六癸日，二、八月社日。',
    extraJi: (f) => (f.zhi === '寅' ? '彭祖百忌：寅不祭祀，鬼神不尝' : null),
  },
  {
    id: 'qiuyi', label: '求医就诊', section: '求医治病吉日',
    match: (f) =>
      QIUYI.has(f.ganzhi) ? { top: true, reason: `${f.ganzhi}日在《求医治病吉日》之列` } : '执除成开'.includes(f.jianchu) ? { top: false, reason: `${f.jianchu}日，《求医治病吉日》所宜` } : null,
    miss: (f) => `${f.ganzhi}日不在《求医治病吉日》之列，亦非执、除、成、开日`,
    listQuote: '己酉，丙辰，壬辰。宜生气、普护、要安、神在，及执、除、成、开日。',
    // 1.27.0（D-0023 第 3、4 点）：往亡、气往亡《协纪》卷十忌求医疗病；看病日子定死，只提醒、不降等
    notes: (f) => [...(WANGWANG[f.monthNo - 1] === f.zhi || isQiWang(f) ? [`${WANGWANG[f.monthNo - 1] === f.zhi ? '往亡' : '气往亡'}日：《协纪辨方书》说忌求医疗病；看病日子定了照常去，只提醒（等级不变）`] : [])],
  },
  {
    id: 'titou', label: '理发剃头', section: '小儿剃头吉日',
    // 理由写白话（第三轮 B-29：「饮食」「盈利」看不懂）；原文仍在 listQuote
    match: (f) => (TITOU[f.lunarDay] ? { top: TITOU[f.lunarDay] === '大吉', reason: `农历${LUNAR_DAY[f.lunarDay]}剃头：${TITOU_PLAIN[TITOU[f.lunarDay]] ?? TITOU[f.lunarDay]}` } : null),
    miss: (f) => `农历${LUNAR_DAY[f.lunarDay]}不在《小儿剃头吉日》之列`,
    listQuote: '初三欢，初四富贵，初五饮食，初七大吉，初八长命，初九吉，初十职禄，十一聪明，十三大吉，十四得财，十五大吉，十六盈利，十九吉庆，二十二吉，二十三大吉，二十五财福，二十六祥瑞，二十九吉祥。忌丁火日。初五日剃胎头，主儿黑；三十日剃胎头，主儿夭。',
    extraJi: (f) => (f.gan === '丁' ? '忌丁火日（彭祖百忌：丁不剃头，头主生疮）' : null),
    // ZHENGLI R15（创始人 2026-12-06「按建议」）：判定从《玉匣记》，只加注官修说法。
    notes: (f) => [
      f.lunarDay === 5 && '初五日剃胎头，主儿黑（原文指婴儿胎发）',
      f.lunarDay === 15 && '官修《星历考原》（引《天宝历》）剃头忌每月十五日（人神在头）；《玉匣记》却说「十五大吉」',
      f.jianchu === '建' && '这天是建日，官修《星历考原》说剃头忌建日，《玉匣记》不忌',
      // 1.24.0（B-30，D-0020 追加）：《鳌头》那一票已按卷三剃头篇（server/duizhao.ts aoTitou），这里只提醒
      ('丙丁'.includes(f.gan) || f.jianchu === '建' || f.jianchu === '破' || f.lunarDay === 15) && '《鳌头通书》卷三剃头篇忌丙丁、建破、十五',
    ].filter((x): x is string => !!x),
  },
  {
    id: 'anzang', label: '安葬', section: '安葬吉日', ji: '建破平收',
    match: (f) =>
      DAZANG.has(f.ganzhi) ? { top: true, reason: `${f.ganzhi}日为大葬日，上吉` } : XIAOZANG.has(f.ganzhi) ? { top: false, reason: `${f.ganzhi}日为小葬日，次吉` } : null,
    miss: (f) => `${f.ganzhi}日不在《安葬吉日》大葬、小葬日之列`,
    listQuote: '壬申，癸酉，壬午，甲申，乙酉，丙申，丁酉，壬寅，丙午，己酉，庚申，辛酉。此十二日乃大葬日，上吉。庚午，壬辰，甲辰，乙巳，甲寅，丙辰，庚寅。此七日乃小葬日，次吉。忌重丧、重复、天贼、天罡、河魁、阴错、阳错、土禁。逐月安葬，忌魁罡、勾绞、重丧、重复、八座冰消、阴阳错及建、破、收日。殡葬日忌二十八宿中七星：角、亢、奎、娄、鬼、牛、星。忌岁破日，忌冲亡人命，忌冲孝子命。',
    extraJi: (f) => {
      const out: string[] = [];
      if (QIXING.includes(f.xiu)) out.push(`殡葬日忌二十八宿中七星：角、亢、奎、娄、鬼、牛、星（今日${f.xiu}宿）`);
      if (TIANZEI[f.monthZhi] === f.zhi) out.push('天贼日：《安葬吉日》所忌（排法据通书）');
      if (ZHONGSANG[f.monthNo - 1] === f.gan) out.push(`重丧日（${MONTH_CN[f.monthNo]}月${f.gan}日）：《安葬吉日》所忌`);
      if (f.zhi === '巳' || f.zhi === '亥') out.push(`重复日（天地重复，每月巳、亥日）：《安葬吉日》所忌`);
      const kg = kuiGang(f);
      if (kg) out.push(`${kg}日：《安葬吉日》所忌`);
      if (YANGCUO[f.monthNo - 1] === f.ganzhi) out.push('阳错日：《安葬吉日》所忌');
      if (YINCUO[f.monthNo - 1] === f.ganzhi) out.push('阴错日：《安葬吉日》所忌');
      const sp = suiPo(f);
      if (sp) out.push(sp);
      return out;
    },
    notes: (f) => [`日冲属${f.chong}：过世的人属${f.chong}的降一等，属${f.chong}的孝子只提醒（《协纪辨方书》卷三十四：葬以亡命为主，祭主只忌冲压）`, // 第六轮回归 F-22：原话「亡人或孝子属X者不用」与 1.27.0 第 6 点打架
      '勾绞、土禁、八座冰消这几样讲究这里没算，在意的可以再请懂行的人看'], // 第六轮 F-75：家用不说「尚未计入，请师傅复核」
  },
  {
    id: 'chuling', label: '除灵', section: '除灵罢服吉日', yi: '除', ji: '破',
    list: ganzhiList('壬申，丙子，甲申，辛卯，丙申，庚子。丙午，戊午，己酉，辛亥，壬子，乙卯，己未，庚申，又取戊寅，乙未，戊申，癸丑。'),
    listQuote: '壬申，丙子，甲申，辛卯，丙申，庚子，丙午，戊午，己酉，辛亥，壬子，乙卯，己未，庚申，又取戊寅，乙未，戊申，癸丑。宜除日。',
  },
  // ---------------- 1.5.0 新增（ZHENGLI.md 第三节 B 级；规则记录 docs/rules/R-YXJ-B16-001.md）
  {
    id: 'guanji', label: '冠笄成人礼', section: '冠筓吉日',
    list: ganzhiList('甲子，丙寅，丁卯，戊辰，辛未，壬申，丙子，戊寅，壬午，丙戌，辛卯，壬辰，丙申，癸卯，甲辰，乙巳，丙午，丁未，甲寅，乙卯，辛酉，壬戌。'),
    listQuote: '甲子，丙寅，丁卯，戊辰，辛未，壬申，丙子，戊寅，壬午，丙戌，辛卯，壬辰，丙申，癸卯，甲辰，乙巳，丙午，丁未，甲寅，乙卯，辛酉，壬戌。',
    extraJi: (f) => (f.zhi === '丑' ? '彭祖百忌：丑不冠带，主不还乡' : null),
  },
  {
    id: 'qiusi', label: '求子', section: '许真君《玉匣记》日期（求男乞女）',
    match: (f) => (QIUSI.has(f.ganzhi) ? { top: true, reason: `${f.ganzhi}日：${qifu(f).quote}` } : null),
    miss: (f) => `${f.ganzhi}日不在《许真君〈玉匣记〉日期》明写「求男乞女」之列`,
    listQuote: '乙丑日：诸神在地，若人建醮还愿，求男乞女祈福音，受福十倍。丁卯、戊辰、己巳日：诸神在地，若人求福，拜表祭祀，召魂代命设醮，求男乞女，度厄拜章，收福十倍。壬申日：诸神在天，止于地府，若人求福祭祀，上表拜章，求男乞女，收福十倍，大吉。',
    notes: () => ['《玉匣记》没有专讲求子的一篇，只在许真君传的祈福日子里，写了哪几天能「求男乞女」；只作民俗参考'],
  },
  {
    id: 'fenjia', label: '分家', section: '分家产吉日',
    byMonth: FENJIA,
    listQuote: '宜天贵、天富、天财、地财、月财、禄库日。忌天贼、伏断、灭没日。正月：己卯，壬午，癸卯，丙午。二月：己酉，辛未，癸未，乙未，己亥，己未……十二月：辛卯，癸卯，庚申，乙卯，壬申。',
    extraJi: (f) => {
      const out: string[] = [];
      if (TIANZEI[f.monthZhi] === f.zhi) out.push('天贼日：《分家产吉日》所忌（排法据通书）');
      if (isFuduan(f)) out.push(`伏断日（${f.zhi}日${f.xiu}宿）：《分家产吉日》所忌`);
      return out;
    },
  },
  {
    id: 'jiechu', label: '借出钱款', section: '出财放债吉日', yi: '成满', ji: '破',
    list: ganzhiList('丁丑，乙酉，庚辰，辛亥，乙卯，辛酉。庚午，己巳。'),
    listQuote: '丁丑，乙酉，庚辰，辛亥，乙卯，辛酉，庚午，己巳。宜成、满日，大利。忌破日。',
  },
  {
    id: 'namao', label: '养猫', section: '纳猫吉日', wantDe: true,
    // 原文「乙辰」不成立；1.8.0 起认作「乙丑」（ZHENGLI R22：《永吉通书》纳猫吉日作乙丑）。
    list: ganzhiList('甲子，乙辰，丙午，丙辰，壬午，庚午，壬子。'),
    listQuote: '甲子，乙丑，丙午，丙辰，壬午，庚午，壬子。宜天德、月德、生气日。忌飞廉日。',
  },
  {
    id: 'naquan', label: '养狗', section: '纳犬吉日',
    // 原文「辛已」为辛巳；「壬癸」不成立，未收。
    list: ganzhiList('辛已，壬癸，乙酉，壬辰，甲午，乙末，丙午，丙辰，戊午。'),
    listQuote: '辛巳，乙酉，壬辰，甲午，乙未，丙午，丙辰，戊午。宜龙虎口，吉。忌成日，不吃犬。',
    extraJi: (f) => (f.zhi === '戌' ? '戌日：彭祖百忌说「戌不吃犬」，养狗也避开这天' : null),
  },
  {
    id: 'zaizhong', label: '栽种', section: '耕种吉日',
    // 1.11.0（ZHENGLI 11.1 D2）：原文「乙亥」重出，第二处在戊戌与庚子之间，按干支序认作「己亥」（同「壬成→壬戌」之例；《永吉通书》种植吉日有己亥）。
    list: ganzhiList('甲子，乙丑，丁卯，己巳，庚午．辛未，癸酉，乙亥，丙子，丁丑，戊寅，己卯，辛巳，壬午，癸未，甲申，乙酉，丙戌，已丑，辛卯，壬辰，癸巳，甲午，乙未，丙申，戊戌，己亥，庚子，辛丑，壬寅，癸卯，甲辰，丙午，戊申，己酉，癸丑，甲寅，丙辰，丁巳，戊午，己未，庚申，辛酉，癸亥。'),
    listQuote: '甲子，乙丑，丁卯，己巳，庚午，辛未，癸酉，乙亥……己未，庚申，辛酉，癸亥。',
    extraJi: (f) => (f.gan === '乙' ? '彭祖百忌：乙不栽植，千株不长' : null),
  },
  {
    id: 'maima', label: '买马', section: '买马吉日', yi: '成收',
    list: ganzhiList('乙亥，乙酉，戊子，壬辰，乙巳，壬子，己未。'),
    listQuote: '宜成、收日。乙亥，乙酉，戊子，壬辰，乙巳，壬子，己未。',
  },
  {
    id: 'maoniu', label: '买牛', section: '买牛吉日', yi: '成收开',
    list: ganzhiList('丙寅，丁卯，庚午，丁丑，癸未，甲申，辛卯，丁酉，戊戌，庚子，庚戌，辛亥，戊午，壬戌。'),
    listQuote: '宜成、收、开日。丙寅，丁卯，庚午，丁丑，癸未，甲申，辛卯，丁酉，戊戌，庚子，庚戌，辛亥，戊午，壬戌。',
  },
  {
    // 1.11.0（ZHENGLI 11.1 D5）：危日入忌（建除歌「危……不利行船」，《永吉通书》《鳌头通书》同）。
    id: 'xingchuan', label: '乘船出行', section: '行船吉日', yi: '成开满', ji: '破危',
    list: ganzhiList('甲子，丙寅，丁卯，戊辰，已巳，辛未，戊寅，壬午，乙酉，戊子，辛卯，癸巳，甲午，乙未，庚子，辛丑，壬寅，癸卯，丙辰，戊午，己未，辛酉。'),
    listQuote: '甲子，丙寅，丁卯，戊辰，己巳……戊午，己未，辛酉。宜成、开、满日。附忌日：忌灭没日、水痕日、破日。水痕日：大月初一、初七、十一、十七、二十三、三十；小月初二（《水痕日》篇作初三）、初七、十二、二十六。龙神会日，忌行船。',
    extraJi: (f) => {
      const out: string[] = [];
      if ((f.lunarMonthDays === 30 ? SHUIHEN_BIG : SHUIHEN_SMALL).includes(f.lunarDay)) out.push(`水痕日（${f.lunarMonthDays === 30 ? '大' : '小'}月${LUNAR_DAY[f.lunarDay]}）：忌行船`);
      const ls = LONGSHEN[Math.abs(f.lunarMonth)];
      if (ls && (ls.includes(f.lunarDay) || (ls.includes(0) && f.lunarDay === f.lunarMonthDays))) out.push(`龙神会日（${LUNAR_DAY[f.lunarDay]}）：忌行船`);
      return out;
    },
    notes: (f) => [
      ['丙子', '癸丑', '癸未'].includes(f.ganzhi) && '触水龙日：《永吉通书》《鳌头通书》忌行船（只作提醒）',
      // 1.38.0（R-YXJ-2B0-001 第 1 条）：照 ZHENGLI D5 按日提醒，不再每天一句「另忌，未计」
      ['壬申', '癸酉'].includes(f.ganzhi) && '这天是江河离日：《鳌头通书》《永吉通书》说忌行船，只提醒',
      f.ganzhi === '庚辰' && '这天是河伯死日：《鳌头通书》《永吉通书》说忌行船，只提醒',
    ].filter((x): x is string => !!x),
  },
  {
    id: 'xiuchu', label: '修厨房', section: '修作厨房吉日', yi: '成开',
    list: ganzhiList('丙寅，己巳，辛未，戊寅，已卯，甲申，乙酉，壬子，甲寅，乙卯，己未，庚申。'),
    listQuote: '丙寅，己巳，辛未，戊寅，己卯，甲申，乙酉，壬子，甲寅，乙卯，己未，庚申。宜成、开日。',
  },
  {
    id: 'cangku', label: '造修仓库', section: '造仓库吉日', yi: '成开满',
    match: (f) => {
      const a = CANG_ZAO[SEASON(f)].has(f.ganzhi);
      const b = CANG_XIU.has(f.ganzhi);
      if (!a && !b) return null;
      return { top: false, reason: [a && `${SEASON(f)}季造仓库吉日：${f.ganzhi}`, b && `${f.ganzhi}日在《修仓库吉日》之列`].filter(Boolean).join('；') };
    },
    miss: (f) => `${f.ganzhi}日不在《造仓库吉日》${SEASON(f)}季与《修仓库吉日》之列`,
    listQuote: '春季：己巳，丁巳，丁未。夏季：己巳，甲午。秋季：乙亥，壬午。冬季：辛未，庚寅，壬辰，乙未，乙亥，丙辰。宜成、开日。附修仓库吉日：甲子，乙丑，丙寅，丁卯，壬午，甲午，乙未。宜满日。',
    notes: (f) => (f.gan === '甲' ? ['彭祖百忌：甲不开仓，财物耗散（《永吉通书》入仓亦引；只作提醒）'] : []),
  },
  {
    id: 'zuoce', label: '作厕', section: '作厕吉日', yi: '闭',
    match: (f) => {
      const k = TIANLONG.has(f.ganzhi) ? '天聋日' : DIYA.has(f.ganzhi) ? '地哑日' : null;
      if (!k) return null;
      return { top: isFuduan(f), reason: [`${f.ganzhi}为${k}，百事吉`, isFuduan(f) && `伏断日（${f.zhi}日${f.xiu}宿），作厕所宜`].filter(Boolean).join('；') };
    },
    miss: (f) => `${f.ganzhi}日不在《作厕吉日》天聋、地哑日之列`,
    listQuote: '丙子，丙寅，戊辰，丙申，庚子，壬子，丙辰，为天聋日，百事吉。乙丑，丁卯，己卯，辛巳，乙未，丁酉，己亥，辛丑，辛亥，癸丑，辛酉，为地哑日，百事吉。宜伏断、闭日。',
  },
  {
    id: 'chuanjing', label: '穿井修井', section: '穿井修井吉日',
    match: (f) => {
      const a = CHUANJING.has(f.ganzhi);
      const b = XIUJING.has(f.ganzhi);
      if (!a && !b) return null;
      return { top: a && b, reason: [a && `${f.ganzhi}日在《穿井吉日》之列`, b && `${f.ganzhi}日在《修井吉日》之列`].filter(Boolean).join('；') };
    },
    miss: (f) => `${f.ganzhi}日不在《穿井修井吉日》之列`,
    listQuote: '穿井吉日：甲子，乙丑，甲午，庚子，辛丑，壬寅，乙巳，辛亥，辛酉，癸酉。修井吉日：庚子，辛丑，甲申，癸丑，乙巳，丁巳，辛亥。',
    extraJi: (f) => (f.zhi === '卯' ? '彭祖百忌：卯不穿井，泉水不香' : null),
  },
  {
    id: 'kaitang', label: '开池塘', section: '开凿池塘吉日', yi: '成开', ji: '平收',
    list: ganzhiList('甲子，乙丑，甲申，壬午，庚子，辛丑，辛亥，癸巳，癸丑，辛酉，戊戌，乙巳，丁巳，癸亥。'),
    listQuote: '甲子，乙丑，甲申，壬午，庚子，辛丑，辛亥，癸巳，癸丑，辛酉，戊戌，乙巳，丁巳，癸亥。宜成、开日。忌魁罡、死气、土瘟、天百空，凶日。天百空亡：初五，初七，十三，十六，十七，十九，二十一，二十七，二十九。',
    extraJi: (f) => {
      const kg = kuiGang(f);
      return [
        TIANBAIKONG.includes(f.lunarDay) && `天百空亡（${LUNAR_DAY[f.lunarDay]}）：开凿池塘所忌`,
        kg && `${kg}日（魁罡）：开凿池塘所忌`,
        tuWen(f) === f.zhi && '土瘟日：开凿池塘所忌（推法据《永吉通书》《剋择讲义》）',
        // 1.11.0（ZHENGLI 11.1 D1）：原文已列死气，先前漏算；死气正月午起顺行（《永吉通书》《鳌头通书》同）。
        step(f.monthZhi, 4) === f.zhi && '死气日：开凿池塘所忌',
      ].filter((x): x is string => !!x);
    },
  },
  {
    id: 'famu', label: '伐木', section: '入山伐木吉日', yi: '成定开', wantDe: true,
    // 原文「王午」不成立，1.6.0 起认作「壬午」（创始人 2026-12-06 裁决），表内 25 日。
    list: ganzhiList('己巳，庚午，辛未，壬申，甲戌，乙亥，戊寅，已卯，王午，甲申，乙酉，戊子，甲午，乙未，丙申，壬寅，丙午，丁未，戊申，已酉，甲寅，乙卯，己未，庚申，辛酉。'),
    listQuote: '己巳，庚午，辛未，壬申，甲戌，乙亥，戊寅，己卯，壬午，甲申……己未，庚申，辛酉。宜黄道、明星、天月德及成、定、开日，吉。忌天贼、火星、正四废、赤口。',
    extraJi: (f) => {
      const out: string[] = [];
      if (TIANZEI[f.monthZhi] === f.zhi) out.push('天贼日：《入山伐木吉日》所忌（排法据通书）');
      if (isHuoxing(f)) out.push('火星日：《入山伐木吉日》所忌');
      if (isSiFei(f)) out.push(`正四废日（${f.ganzhi}）：《入山伐木吉日》所忌`);
      return out;
    },
    // ZHENGLI R14（创始人 2026-12-06「按建议」）：判定不限季节，立春至立冬前（节气月寅至戌）加注官修与《四民月令》。
    // 2026-12-15：《四民月令》只禁正月至季夏（段 44–45），十一月说「伐竹木」（段 165）；原在七至九月也引本书、十一月不提，改正（只改提示文字）
    notes: (f) =>
      f.monthNo < 10 ? [`官修《协纪辨方书》《星历考原》说伐木最好在立冬后、立春前${f.monthNo <= 6 ? '；《四民月令》说正月到六月伐的竹木容易生蛀' : ''}。木料要存放的，能等到冬天更好，只说明`]
        : f.monthNo === 11 ? ['《四民月令》说十一月宜「伐竹木」，官修《星历考原》也说立冬后、立春前宜伐'] : [],
  },
  // ---------------- 1.9.0 新增（创始人「确定入口如果有新的就加新的」；规则记录 docs/rules/R-YXJ-C41-001.md）。均据《玉匣记》本篇。
  {
    id: 'gaiwu', label: '盖屋封顶', section: '盖屋吉日',
    // 原文另有「乙癸」不成立，未收。
    list: ganzhiList('甲子，戊子，壬子，乙巳，辛丑，甲寅，戊寅，庚寅，己卯，癸卯，甲辰，戊辰，己巳，癸巳，癸未，己未，乙亥，甲申，戊申，癸酉，乙酉，己亥，辛亥。'),
    listQuote: '甲子，戊子，壬子，乙巳，辛丑，甲寅……乙酉，己亥，辛亥。',
    extraJi: (f) => (f.zhi === '午' ? '彭祖百忌：午不苫盖，室主更张' : null),
    notes: (f) => (ZHONG_YOU.includes(f.ganzhi) ? [`${f.ganzhi}日：太岁神煞出游到中宫（戊子至壬辰五日），不宜修中宫（《选择求真》；已出火移居者不拘）`] : []),
  },
  {
    id: 'pingji', label: '平整地基', section: '平基吉日（筑墙附）', yi: '除定执成开', ji: '建破平收', wantDe: true,
    list: ganzhiList('甲子，乙丑，丁卯，戊辰，庚午，辛未，己卯，辛巳，甲申，乙未，丁酉，己亥，丙午，丁未，壬子，癸丑，甲寅，乙卯，庚申，辛酉。'),
    listQuote: '甲子，乙丑，丁卯，戊辰……庚申，辛酉。宜忌同前（《动土开基吉日》：宜天德、月德、月空、天恩、黄道，及除、定、执、成、开日；忌土瘟、土府、土忌、天贼……与建、破、平、收日）。',
    extraJi: (f) => [
      TUFU[f.monthZhi] === f.zhi && '土符日：平基动土所忌（推法据《协纪辨方书》卷六）',
      TIANZEI[f.monthZhi] === f.zhi && '天贼日：平基动土所忌（排法据通书）',
      tuWen(f) === f.zhi && '土瘟日：平基动土所忌',
      f.tuWang && '土王用事后：忌兴造动土',
    ].filter((x): x is string => !!x),
  },
  {
    id: 'zhuqiang', label: '筑墙修墙', section: '平基吉日（筑墙）',
    match: (f) => {
      const a = isFuduan(f);
      const b = f.jianchu === '闭';
      if (!a && !b) return null;
      return { top: a && b, reason: [a && `伏断日（${f.zhi}日${f.xiu}宿），筑墙所宜`, b && '闭日，筑墙所宜'].filter(Boolean).join('；') };
    },
    miss: (f) => `${f.ganzhi}日既非伏断日，亦非闭日（筑墙宜伏断、闭日）`,
    listQuote: '筑墙宜伏断日、闭日，吉。',
  },
  {
    id: 'jiama', label: '起工架马', section: '起工架马吉日', wantDe: true, star: ['造作', '起造', '起盖', '修造'],
    list: ganzhiList('己巳，辛未，甲戌，乙亥，戊寅，己卯，壬午，甲申，乙酉，戊子，庚寅，乙未，己亥，壬寅，癸卯，丙午，戊申，己酉，壬子，乙卯，己未，庚申，辛酉。'),
    listQuote: '己巳，辛未，甲戌，乙亥……庚申，辛酉。宜天德、月德、月空、三奇、帝星诸吉神。忌正四废、天地贼、火星、月破、荒芜、四绝、灭没、赤口、大小空亡、斧头杀、木马杀、刀砧杀、凶败日。',
    extraJi: (f) => [
      isSiFei(f) && `正四废日（${f.ganzhi}）：起工架马所忌`,
      TIANZEI[f.monthZhi] === f.zhi && '天贼日：起工架马所忌（排法据通书）',
      isHuoxing(f) && '火星日：起工架马所忌',
    ].filter((x): x is string => !!x),
    notes: (f) => [
      // 1.30.0（ZHENGLI 16B-04）：木马杀、刀砧杀、鲁班、灭没已照《剋择讲义》算进综合评级，这句只剩真正没算的
      '赤口、大小空亡这几样这里没算，在意的可以再请懂行的人看',
      ...(FUTOU[jiOf(f)] === f.zhi ? [`斧头杀日（${'春夏秋冬'[jiOf(f)]}天逢${f.zhi}日）：起工架马所忌（《鳌头通书》推法）`] : []),
      ...(BAIHU_ZHONG.includes(f.ganzhi) ? [`${f.ganzhi}日白虎大杀入中宫：《选择求真》忌起工架马`] : []),
    ],
  },
  {
    id: 'dingsang', label: '定磉立柱础', section: '定磉扇架吉日', yi: '满平成闭', wantDe: true, star: ['造作', '起造', '起盖', '修造'],
    list: ganzhiList('甲子，乙丑，丙寅，戊辰，己巳，庚午，辛未，甲戌，己亥，戊寅，己卯，辛巳，壬午，癸未，甲申，丁亥，戊子，己丑，庚寅，癸巳，乙未，丁酉，戊戌，己亥，庚子，壬寅，癸卯，丙午，戊申，己酉，壬子，癸丑，甲寅，乙卯，丙辰，丁巳，己未，庚申，辛酉。'),
    listQuote: '甲子，乙丑，丙寅……庚申，辛酉。宜天月德、天月德合、天福、天富、天喜、天恩、月恩，及满、平、成、闭日，吉。忌四正废、天地贼、天地火日。',
    extraJi: (f) => [
      isSiFei(f) && `正四废日（${f.ganzhi}）：定磉所忌四正废`,
      TIANZEI[f.monthZhi] === f.zhi && '天贼日：定磉所忌天地贼（排法据通书）',
    ].filter((x): x is string => !!x),
  },
  {
    id: 'shuzhu', label: '竖柱', section: '竖柱吉日',
    match: (f) => (SHUZHU.has(f.ganzhi) ? { top: true, reason: `${f.ganzhi}日在《竖柱吉日》之列` } : '寅申巳亥'.includes(f.zhi) ? { top: false, reason: `这天是${f.zhi}日，《玉匣记》说寅、申、巳、亥日是四柱日，也宜竖柱` } : null),
    miss: (f) => `${f.ganzhi}日不在《竖柱吉日》之列，亦非寅申巳亥四柱日`,
    listQuote: '丙寅，辛巳，戊申，己亥，又宜寅、申、巳、亥为四柱日。若竖柱、上梁同日，则不必再择日。',
    notes: () => ['竖柱和上梁同一天办，就不用另挑上梁的日子'],
  },
  {
    id: 'kaigou', label: '开沟排水', section: '开沟吉日', yi: '开平',
    list: ganzhiList('甲子，乙丑，辛未，己卯，庚辰，丙戌，戊申。'),
    listQuote: '甲子，乙丑，辛未，己卯，庚辰，丙戌，戊申。宜开、平日。',
    extraJi: (f) => (f.gan === '壬' ? '彭祖百忌：壬不决水，难更堤防' : null),
    // 1.30.0（ZHENGLI 16C-13）：放水并入开沟
    notes: () => ['田里放水、灌田、水库放水的日子也按这一项看（《剋择讲义》「放水」忌例算在这里）'],
  },
  {
    id: 'xietu', label: '谢土', section: '谢土吉日',
    list: ganzhiList('庚午，丁丑，甲申，癸巳，庚子，丁未，甲寅，癸亥。'),
    listQuote: '庚午，丁丑，甲申，癸巳，庚子，丁未，甲寅，癸亥。',
  },
  {
    id: 'andui', label: '安碓磨', section: '安碓磨吉日',
    list: ganzhiList('甲戌，乙亥，庚申，庚寅，辛酉，庚子，庚午。'),
    listQuote: '甲戌，乙亥，庚申，庚寅，辛酉，庚子，庚午。',
  },
  {
    id: 'anji', label: '安装机器', section: '安机经络吉日', yi: '平定满成开',
    list: ganzhiList('甲子，乙丑，丁卯，癸酉，甲戌，丁丑，己卯，癸未，甲申，辛巳，壬申，丁亥，戊子，己丑，壬辰，癸巳，甲午，丙申，丁酉，戊戌，己亥，壬寅，甲辰，乙巳，辛亥，壬子，癸丑，甲寅，丙辰。'),
    listQuote: '甲子，乙丑，丁卯……甲寅，丙辰。宜平、定、满、成、开日。（安机经络：原指安装织机、纺车）',
    extraJi: (f) => (f.gan === '庚' ? '彭祖百忌：庚不经络，织机虚张' : null),
  },
  {
    id: 'caihua', label: '彩画装饰', section: '彩画绳墨吉日', wantDe: true,
    match: (f) => ('成开'.includes(f.jianchu) ? { top: false, reason: `${f.jianchu}日，《彩画绳墨吉日》所宜` } : null),
    miss: (f) => `${f.jianchu}日，非《彩画绳墨吉日》所宜之成、开日`,
    listQuote: '宜天德、月德、天月德合、天月恩、天福、天喜、显星、黄道，上吉。及成、开日。忌火星、天火、地火、独火，凶日。',
    extraJi: (f) => (isHuoxing(f) ? '火星日：彩画所忌' : null),
  },
  {
    id: 'xiezhen', label: '拍照画像', section: '写真画像吉日', ji: '建破',
    list: ganzhiList('甲子，丙寅，丁卯，戊辰，己巳，乙丑，辛巳，壬午，癸未，庚寅，辛卯，壬辰，癸巳，己亥，庚子，辛丑，乙巳，丁巳，甲申，庚申，壬寅，癸卯。'),
    listQuote: '甲子，丙寅，丁卯……壬寅，癸卯。宜天月德、天恩……生气、阴德、益后、续世日。忌天瘟、受死、独火、四废、勾绞、神隔及建、破日。',
    extraJi: (f) => (isSiFei(f) ? `正四废日（${f.ganzhi}）：写真画像所忌` : null),
  },
  {
    id: 'ranbu', label: '染布作染', section: '起缸作染吉日',
    match: (f) => ('除成定危开闭'.includes(f.jianchu) ? { top: false, reason: `${f.jianchu}日，《起缸作染吉日》所宜` } : null),
    miss: (f) => `${f.jianchu}日，非《起缸作染吉日》所宜之除、成、定、危、开、闭日`,
    listQuote: '宜黄道、天月德、天月德合……及除、成、定、危、开、闭日。忌河魁、天贼、地贼、天瘟、月厌、火星、死气、正四废、天休废、空亡、灭没、伏断、荒芜、月破日。',
    wantDe: true,
    extraJi: (f) => [
      kuiGang(f) === '河魁' && '河魁日：作染所忌',
      TIANZEI[f.monthZhi] === f.zhi && '天贼日：作染所忌（排法据通书）',
      YUEYAN[f.monthNo - 1] === f.zhi && '月厌日：作染所忌',
      isHuoxing(f) && '火星日：作染所忌',
      isSiFei(f) && `正四废日（${f.ganzhi}）：作染所忌`,
      isFuduan(f) && '伏断日：作染所忌',
    ].filter((x): x is string => !!x),
  },
  {
    id: 'xueyi', label: '学手艺', section: '学技艺吉日', wantDe: true,
    match: (f) => ('满成开'.includes(f.jianchu) ? { top: false, reason: `${f.jianchu}日，《学技艺吉日》所宜` } : null),
    miss: (f) => `${f.jianchu}日，非《学技艺吉日》所宜之满、成、开日`,
    listQuote: '宜天德、月德、天月德合、黄道、普护、福生、月空，及满、成、开日。忌正四废、赤口、六不成、十恶大败、荒芜、破日。',
    extraJi: (f) => (isSiFei(f) ? `正四废日（${f.ganzhi}）：学技艺所忌` : null),
  },
  {
    id: 'duanru', label: '小儿断奶', section: '小儿断乳吉日',
    match: (f) => (isFuduan(f) ? { top: false, reason: `伏断日（${f.zhi}日${f.xiu}宿），断乳所宜` } : null),
    miss: (f) => `${f.ganzhi}日非伏断日（断乳宜伏断日）`,
    listQuote: '宜伏断日，忌五月、七月。',
    extraJi: (f) => (f.monthNo === 5 || f.monthNo === 7 ? `${MONTH_CN[f.monthNo]}月：断乳所忌（忌五月、七月）` : null),
  },
  {
    id: 'chuaner', label: '穿耳洞', section: '女子穿耳吉日',
    match: () => ({ top: false, reason: '《玉匣记》说穿耳挑吉日，避开它列的忌日就行' }),
    listQuote: '宜吉日，忌月厌、血忌、血支，每月十五日。',
    extraJi: (f) => [
      YUEYAN[f.monthNo - 1] === f.zhi && '月厌日：穿耳所忌',
      XUEJI[f.monthNo - 1] === f.zhi && '血忌日：穿耳所忌',
      xueZhi(f) === f.zhi && '血支日：穿耳所忌',
      f.lunarDay === 15 && '每月十五日：穿耳所忌',
    ].filter((x): x is string => !!x),
  },
  {
    id: 'zaochuan', label: '造船修船', section: '修造舟楫吉日', ji: '执破', wantDe: true,
    match: (f) => ('平定成'.includes(f.jianchu) ? { top: false, reason: `${f.jianchu}日，《修造舟楫吉日》所宜` } : null),
    miss: (f) => `${f.jianchu}日，非《修造舟楫吉日》所宜之平、定、成日`,
    listQuote: '宜天恩、月恩、天月德合、要安、月财，平、定、成日。忌风波、白浪、河伯、张宿、咸池、水痕、触水龙日……船开头忌天贼、地贼、火星、伏断、正四废、执、破、灭没、受死日。新船下水与出行日同，申日不宜。',
    extraJi: (f) => [
      f.xiu === '张' && '张宿值日：修造舟楫所忌',
      (f.lunarMonthDays === 30 ? SHUIHEN_BIG : SHUIHEN_SMALL).includes(f.lunarDay) && `水痕日（${LUNAR_DAY[f.lunarDay]}）：修造舟楫所忌`,
      ['丙子', '癸丑', '癸未'].includes(f.ganzhi) && '触水龙日：修造舟楫所忌',
      // ZHENGLI R42（1.10.0）：《选择求真》卷四「成造船只忌火星、天贼、伏断、正四废、执、破日」；天贼《玉匣记》本篇亦列。
      isHuoxing(f) && '火星日：成造船只所忌（《选择求真》）',
      TIANZEI[f.monthZhi] === f.zhi && '天贼日：修造舟楫所忌（排法据通书；《选择求真》同）',
      isFuduan(f) && `伏断日（${f.zhi}日${f.xiu}宿）：成造船只所忌（《选择求真》）`,
      isSiFei(f) && `正四废日（${f.ganzhi}）：成造船只所忌（《选择求真》）`,
    ].filter((x): x is string => !!x),
    notes: (f) => [
      ...(f.zhi === '申' ? ['这天是申日，新船不宜下水'] : []),
      '新船下水，《选择求真》说宜挑天德、月德、天月德合、要安日，或平、定、成日，忌触水龙日',
      ...(isFuduan(f) ? ['《永吉通书》说新船试水反而宜用伏断日，和造船不是一回事'] : []),
    ],
  },
  {
    id: 'diaoyu', label: '钓鱼捕鱼', section: '畋猎网鱼吉日', ji: '开',
    match: (f) => {
      const a = '执危收'.includes(f.jianchu);
      const b = f.ganzhi === '壬寅' || f.ganzhi === '癸卯';
      if (!a && !b) return null;
      return { top: b, reason: [a && `${f.jianchu}日，《畋猎网鱼吉日》所宜`, b && `${f.ganzhi}日，江河合，宜渔猎`].filter(Boolean).join('；') };
    },
    miss: (f) => `${f.ganzhi}日非执、危、收日，亦非江河合日`,
    listQuote: '宜月杀、飞廉、上朝及执、危、收日。壬寅、癸卯日，江河合，宜渔猎。霜降后立春前执、危、收日，宜猎兽。雨水后立夏前执、危、收日，宜捕鱼。忌天恩、天赦、月恩、五虚、大小空亡日及开日。',
  },
  {
    id: 'gemi', label: '收蜂割蜜', section: '收蜂割蜜吉日', wantDe: true,
    match: (f) => ('除危定执'.includes(f.jianchu) ? { top: true, reason: `${f.jianchu}日：《玉匣记》收蜂歌诀说「除、危、定、执旺蜂家」，这天正适合收蜂割蜜` } : '成开'.includes(f.jianchu) ? { top: false, reason: `${f.jianchu}日：《玉匣记》收蜂歌诀说「成、开宜可用」，这天可以收蜂割蜜` } : null),
    miss: (f) => `${f.jianchu}日：《玉匣记》收蜂歌诀说「${'建满平收'.includes(f.jianchu) ? '建、满、平、收生黑鸦' : '破、闭从来不用他'}」，这天不适合收蜂割蜜`,
    listQuote: '宜天德、月德、天月德合、月财、母仓、五福日。忌天贼、天瘟、受死、大耗、小耗、月厌、月杀、月破、天火、九空、四方耗。宜忌诗：除、危、定、执旺蜂家，建、满、平、收生黑鸦；更有成、开宜可用，破、闭从来不用他。',
    extraJi: (f) => [
      TIANZEI[f.monthZhi] === f.zhi && '天贼日：收蜂割蜜所忌（排法据通书）',
      YUEYAN[f.monthNo - 1] === f.zhi && '月厌日：收蜂割蜜所忌',
    ].filter((x): x is string => !!x),
  },
  {
    id: 'zaojiu', label: '酿酒造曲', section: '造曲造酒吉日', yi: '成开',
    match: (f) => {
      const a = ZAOJIU.has(f.ganzhi);
      const b = ZAOQU.has(f.ganzhi);
      const c = inSanfu(f.date); // 1.32.0（D-0028 Q33）：「三伏日」造曲所宜
      if (!a && !b && !c) return null;
      return { top: false, reason: [a && `${f.ganzhi}日在《造酒吉日》之列`, b && `${f.ganzhi}日在《造曲吉日》之列`, c && '三伏日，造曲所宜'].filter(Boolean).join('；') };
    },
    miss: (f) => `${f.ganzhi}日不在《造曲造酒吉日》之列`,
    listQuote: '造曲吉日：辛未，乙未，庚子，三伏日。忌六甲句蛙日。造酒吉日：丁卯，癸未，庚午，甲午，己未。宜成、开日。忌灭没日，春，氐、箕；夏，亢；秋，奎；冬，危。',
    extraJi: (f) => (JIU_MIEMO[jiOf(f)].includes(f.xiu) ? `灭没日（${f.xiu}宿）：造酒所忌` : null),
  },
  {
    id: 'hejiang', label: '做酱', section: '合酱吉日',
    list: ganzhiList('丙寅，丁卯，戊子，丙申，乙未。'),
    listQuote: '丙寅，丁卯，戊子，丙申，乙未。忌水痕日，不生虫。',
    extraJi: (f) => [
      (f.lunarMonthDays === 30 ? SHUIHEN_BIG : SHUIHEN_SMALL).includes(f.lunarDay) && `水痕日（${LUNAR_DAY[f.lunarDay]}）：合酱所忌`,
      f.gan === '辛' && '彭祖百忌：辛不合酱，主人不尝',
    ].filter((x): x is string => !!x),
  },
  {
    id: 'shangshu', label: '上书陈情', section: '进表上疏吉日', wantDe: true,
    match: (f) => ('定成'.includes(f.jianchu) ? { top: false, reason: `${f.jianchu}日，《进表上疏吉日》所宜` } : null),
    miss: (f) => `${f.jianchu}日，非《进表上疏吉日》所宜之定、成日`,
    listQuote: '宜天月德、天月德合、月空、圣心、母仓、解神。定成日。忌反支、天狱、天吏、临日、癸日，及建、破、平、收、满、闭日。反支日：初一子丑初六反支，初一寅卯初五反支，初一辰巳初四反支，初一午未初三反支，初一申酉初二反支，初一戌亥本日反支。忌进表上疏陈词讼。',
    extraJi: (f) => [
      f.gan === '癸' && '癸日：进表上疏所忌（彭祖百忌：癸不词讼）',
      isFanZhi(f) && '反支日：忌上书、递申请、打官司',
    ].filter((x): x is string => !!x),
  },
  {
    id: 'shoufeng', label: '受封授职', section: '袭爵受封吉日', ji: '破平收闭',
    list: ganzhiList('甲子，丙寅，丁卯，庚午，丙子，戊寅，甲申，辛卯，癸巳，丁酉，壬午，己亥，庚子，壬寅，癸卯，辛亥，壬子，丁巳，戊午，庚申。'),
    listQuote: '甲子，丙寅，丁卯……戊午，庚申。宜天恩、天德、天赦、岁德、月德、旺、官、民、相、守、天喜，上吉日。忌破、平、收、闭、黑道、荒芜、伏断、灭没、受死、休废、凶败日。',
    // 1.39.0（D-0034 第 1 条，R-YXJ-2C0-001）：原文所忌的黑道（青龙起例）、受死、休废（正四废）、灭没（真灭没）补算；凶败（十恶大败）已在百事忌里
    extraJi: (f) => [
      isFuduan(f) && '伏断日：袭爵受封所忌',
      // 黑道两套都算：本书建除口诀（建满平收，平收原文已列，这里多出建、满）和通行的青龙起例
      (dayHuangHei(f).label === '黑道' || '建满'.includes(f.jianchu)) && `黑道日（${dayHuangHei(f).label === '黑道' ? `${dayHuangHei(f).shen.replace('元武', '玄武')}，青龙起例` : `${f.jianchu}日，本书建除口诀`}）：袭爵受封所忌`,
      SHOUSI[f.monthNo - 1] === f.zhi && '受死日：袭爵受封所忌',
      isSiFei(f) && `正四废日（${f.ganzhi}）：袭爵受封所忌「休废」`,
      ((m) => m && `灭没日（${m}）：袭爵受封所忌`)(miemoOf(f)),
    ].filter((x): x is string => !!x),
  },
  {
    id: 'xingfan', label: '外出经商', section: '商贾兴贩吉日', yi: '成开',
    list: ganzhiList('己卯，丙戌，壬寅，丁未，己酉，甲寅。'),
    listQuote: '己卯，丙戌，壬寅，丁未，己酉，甲寅。宜成、开日。',
  },
  {
    id: 'jingu', label: '浸种', section: '浸谷吉日',
    list: ganzhiList('甲戌，乙亥，壬午，乙酉，壬辰，乙卯。'),
    listQuote: '甲戌，乙亥，壬午，乙酉，壬辰，乙卯。',
  },
  {
    id: 'xiayang', label: '下秧育苗', section: '下秧吉日',
    list: ganzhiList('辛未，癸酉，壬午，庚寅，甲辰，乙巳，丙午，丁未，戊申，己酉，乙卯，辛酉。'),
    listQuote: '辛未，癸酉，壬午，庚寅，甲辰，乙巳，丙午，丁未，戊申，己酉，乙卯，辛酉。',
  },
  {
    id: 'zaihe', label: '插秧', section: '栽禾吉日', yi: '开收',
    list: ganzhiList('庚午，壬申，癸酉，己卯，辛巳，壬午，癸未，甲午，癸卯，甲辰，己酉。'),
    listQuote: '庚午，壬申，癸酉，己卯，辛巳，壬午，癸未，甲午，癸卯，甲辰，己酉。宜开、收日。',
  },
  {
    id: 'gehe', label: '收割', section: '割禾吉日', yi: '收成开',
    list: ganzhiList('庚午，壬申，癸酉，己卯，辛巳，壬午，癸未，甲午，癸卯，甲辰，己酉。'),
    listQuote: '庚午，壬申，癸酉，己卯，辛巳，壬午，癸未，甲午，癸卯，甲辰，己酉。宜收、成、开日。',
  },
  {
    id: 'rucang', label: '粮食入仓', section: '五谷入仓吉日', yi: '平满收', wantDe: true,
    list: ganzhiList('庚午，己卯，辛巳，壬午，癸未，乙酉，己丑，庚寅，癸卯。'),
    listQuote: '庚午，己卯，辛巳，壬午，癸未，乙酉，己丑，庚寅，癸卯。宜天、月德，平、满、收日。',
  },
  {
    id: 'yangcan', label: '养蚕', section: '养浴蚕吉日（附出蚕）',
    match: (f) => {
      const a = YANGCAN.has(f.ganzhi);
      const b = CHUCAN.has(f.ganzhi);
      if (!a && !b) return null;
      return { top: a && b, reason: [a && `${f.ganzhi}日在《养浴蚕吉日》之列`, b && `${f.ganzhi}日在《出蚕吉日》之列`].filter(Boolean).join('；') };
    },
    miss: (f) => `${f.ganzhi}日不在《养浴蚕吉日》《出蚕吉日》之列`,
    listQuote: '养浴蚕：甲子，丁卯，庚午，壬午，戊午。附出蚕吉日：甲子，庚午，癸酉……甲寅，戊午。宜收、成、开日。',
  },
  {
    id: 'majiu', label: '建马厩', section: '作马枋吉日',
    list: ganzhiList('甲子，丁卯，辛未，己亥，己卯，甲申，辛卯，丁酉，戊戌，庚子，壬寅，乙巳，壬子。'),
    listQuote: '甲子，丁卯，辛未，己亥，己卯，甲申，辛卯，丁酉，戊戌，庚子，壬寅，乙巳，壬子。',
  },
  {
    id: 'niulan', label: '建牛栏', section: '作牛栏吉日',
    list: ganzhiList('甲子，己巳，庚午，甲戌，乙亥，丙子，庚辰，壬午，癸未，庚寅，庚子，戊辰，戊午，己未，辛酉。'),
    listQuote: '甲子，己巳，庚午，甲戌，乙亥，丙子，庚辰，壬午，癸未，庚寅，庚子。《牛黄经》又有四吉日：戊辰，戊午，己未，辛酉。',
    notes: (f) => (f.gan === '癸' ? ['《玉匣记》把癸未日列为作牛栏的吉日；《永吉通书》说癸日不用'] : []),
  },
  {
    id: 'maizhu', label: '买猪', section: '买猪吉日',
    list: ganzhiList('甲子，乙丑，癸未，乙未，甲辰，壬子，癸丑，丙辰，壬戌。'),
    listQuote: '甲子，乙丑，癸未，乙未，甲辰，壬子，癸丑，丙辰，壬戌。忌破群日。附出猪凶日：亥不出猪。破群日：庚寅及庚申，壬辰与戊辰，甲寅并己卯，六日是破群。',
    extraJi: (f) => (POQUN.includes(f.ganzhi) ? '破群日：买猪所忌' : null),
    notes: (f) => (f.zhi === '亥' ? ['这天是亥日，旧时亥日不卖猪'] : []),
  },
  {
    id: 'zhujuan', label: '建猪圈', section: '作猪圈吉日',
    list: ganzhiList('甲子，戊辰，壬申，甲戌，庚辰，戊子，辛卯，辛巳，甲午，乙未，庚子，壬寅，癸卯，甲辰，乙巳，戊申，壬子。'),
    listQuote: '甲子，戊辰，壬申……戊申，壬子。附修猪圈吉日：宜申子辰日。忌正四废、飞廉、刀砧、天地贼、受死日。',
    extraJi: (f) => [
      isSiFei(f) && `正四废日（${f.ganzhi}）：修猪圈所忌`,
      TIANZEI[f.monthZhi] === f.zhi && '天贼日：修猪圈所忌（排法据通书）',
    ].filter((x): x is string => !!x),
  },
  {
    id: 'maiqin', label: '买鸡鸭鹅', section: '买鸡鹅鸭吉日',
    // 原文另有「甲亥」不成立，未收。
    list: ganzhiList('甲子，乙丑，壬申，甲戌，壬午，癸未，甲午，丁未，乙巳。'),
    listQuote: '甲子，乙丑，壬申，甲戌，壬午，癸未，甲午，丁未，乙巳。忌破、群日。',
    extraJi: (f) => (POQUN.includes(f.ganzhi) ? '破群日：买鸡鹅鸭所忌' : null),
  },
  {
    id: 'qinshe', label: '建鸡鸭舍', section: '作鸡鹅鸭栖吉日', yi: '满成开',
    list: ganzhiList('乙丑，戊辰，癸酉，辛巳，壬午，癸未，庚寅，辛卯，壬辰，乙未，丁酉，庚子，辛丑，甲辰，乙巳，壬子，丙辰，丁巳，戊午，壬戌。'),
    listQuote: '乙丑，戊辰，癸酉……戊午，壬戌。宜满、成、开日。忌刀砧、大小耗、四废。',
    extraJi: (f) => (isSiFei(f) ? `正四废日（${f.ganzhi}）：作鸡鹅鸭栖所忌` : null),
  },
  {
    id: 'baochu', label: '孵小鸡鸭', section: '抱鸡鹅鸭吉日', ji: '闭',
    match: (f) => {
      const de = deShen(f);
      const hd = yxjHuangHei(f.jianchu).label === '黄道';
      if (!de.length && !hd) return null;
      return { top: de.length > 0 && hd, reason: [de.length > 0 && `值${de.join('、')}`, hd && `${f.jianchu}日，黄道`].filter(Boolean).join('；') };
    },
    miss: (f) => `${f.ganzhi}日既非黄道，亦无天德、月德`,
    listQuote: '宜天月德、生气、福生、益后、黄道日。忌月杀、月厌、月破、血忌、血支、死气、受死、休废、四废、天地贼、大小耗、天瘟、空亡、闭日。',
    extraJi: (f) => [
      YUEYAN[f.monthNo - 1] === f.zhi && '月厌日：抱鸡鹅鸭所忌',
      XUEJI[f.monthNo - 1] === f.zhi && '血忌日：抱鸡鹅鸭所忌',
      xueZhi(f) === f.zhi && '血支日：抱鸡鹅鸭所忌',
      isSiFei(f) && `正四废日（${f.ganzhi}）：抱鸡鹅鸭所忌`,
      TIANZEI[f.monthZhi] === f.zhi && '天贼日：抱鸡鹅鸭所忌（排法据通书）',
    ].filter((x): x is string => !!x),
  },
  {
    id: 'pochou', label: '斩草破土（葬）', section: '逐月斩草破土吉日',
    byMonth: {
      1: ganzhiList('丁卯，壬午，庚午'), 2: ganzhiList('庚午，壬午，甲午，丙午'), 3: ganzhiList('壬申，甲申'),
      4: ganzhiList('甲子，乙丑，丁卯，庚午，庚辰，壬午，辛卯，壬辰，庚子，癸卯，甲辰，癸丑'), 5: ganzhiList('壬寅，癸卯，甲寅'),
      6: ganzhiList('丁卯，壬申，甲申，辛卯，丙申，癸卯，乙卯'), 7: ganzhiList('甲子，丁卯，己卯，壬午，辛卯，壬辰，甲辰，癸丑'),
      8: ganzhiList('乙丑，壬辰，甲辰，癸丑'), 9: ganzhiList('丁卯，庚午，壬午，辛卯，癸卯，丙午，乙卯'), 10: ganzhiList('甲子，丁卯，庚午，辛未，丙午，乙卯'),
      11: ganzhiList('戊辰，己巳，壬申，甲申，乙未，丙申'), 12: ganzhiList('壬申，甲申，丙申，壬寅，甲寅，戊申'),
    },
    listQuote: '逐月斩草破土吉日（正月：丁卯，壬午，庚午；二月：庚午，壬午，甲午，丙午……）。吉宿：房，尾，斗，室，壁，胃，毕，鬼，张，轸。余宿不利。忌天瘟、土瘟、重丧、重复、天贼、地破、四时大墓、阴阳错重日。',
    extraJi: (f) => {
      const out: string[] = [];
      if (ZHONGSANG[f.monthNo - 1] === f.gan) out.push(`重丧日（${MONTH_CN[f.monthNo]}月${f.gan}日）：斩草破土所忌`);
      if (f.zhi === '巳' || f.zhi === '亥') out.push('重复日（每月巳、亥日）：斩草破土所忌');
      if (TIANZEI[f.monthZhi] === f.zhi) out.push('天贼日：斩草破土所忌（排法据通书）');
      if (tuWen(f) === f.zhi) out.push('土瘟日：斩草破土所忌');
      if (YANGCUO[f.monthNo - 1] === f.ganzhi || YINCUO[f.monthNo - 1] === f.ganzhi) out.push('阴阳错日：斩草破土所忌');
      // 1.38.0（R-YXJ-2B0-001 第 3 条）：同书安葬篇殡葬忌七宿；鬼宿斩草破土篇列为吉宿，不算
      if ('角亢奎娄牛星'.includes(f.xiu)) out.push(`${f.xiu === '星' ? '「星」' : f.xiu}宿值日（殡葬忌用的七宿之一）：斩草破土所忌`);
      return out;
    },
    // 1.11.0（ZHENGLI 11.1 D7）：《永吉通书》另忌土府、土符、土王用事后戊己，只作提醒。
    notes: (f) => [
      '房尾斗室壁胃毕鬼张轸'.includes(f.xiu) ? `${f.xiu}宿值日，破土吉宿` : !'角亢奎娄牛星'.includes(f.xiu) && `${f.xiu}宿值日：《玉匣记》说这种星宿的日子不利破土，只提醒`,
      f.jianchu === '建' && '这天是土府日（月建，忌动土）：《永吉通书》说也不宜破土（只作提醒）',
      TUFU[f.monthZhi] === f.zhi && '土符日：《永吉通书》说也不宜破土（只作提醒）',
      f.tuWang && '戊己'.includes(f.gan) && '土王用事后戊己日：《永吉通书》说也不宜破土（只作提醒）',
    ].filter((x): x is string => !!x),
  },
  {
    // 1.29.0（D-0025 第 17 点）：「做寿材」「修生基」拆成两件（显示名见 SHOW_LABEL），《玉匣记》本是一篇，日表照旧；各照《剋择讲义》合寿木、开生坟忌例（server/b050.ts）
    id: 'shoumu', label: '合寿木', section: '合寿木开生坟吉日', ji: '建破',
    match: (f) => (isSiFei(f) ? { top: true, reason: `正四废日（${f.ganzhi}），合寿木所宜` } : PANGSIFEI[jiOf(f)].includes(f.gan) ? { top: false, reason: `傍四废日（${f.gan}日），合寿木所宜` } : null),
    miss: (f) => `${f.ganzhi}日非正四废、傍四废日（合寿木以四废、空亡为吉）`,
    listQuote: '宜大小空亡、正四废、傍四废、通天窍日，吉。忌天瘟、重丧、受死、月建、转杀、木呼、木髓及建、破日，凶。',
    extraJi: (f) => (ZHONGSANG[f.monthNo - 1] === f.gan ? `重丧日（${MONTH_CN[f.monthNo]}月${f.gan}日）：合寿木所忌` : null),
    notes: (f) => [
      '做寿材专挑四废、空亡这些平常不吉的日子，和别的事相反', // 第二十轮 L10：不说「未计」这类内部话
      ...(SHOUSI[f.monthNo - 1] === f.zhi ? ['受死日：合寿木所忌（原文列）'] : []),
      ...(MU_JIAN[f.monthNo - 1] === f.ganzhi ? [`${f.ganzhi}是这个月纳音属木的「建」日：胡晖《选择求真》说做寿材吉；《玉匣记》说忌建日`] : []),
    ],
  },
  {
    id: 'shengji', label: '开生坟', section: '合寿木开生坟吉日', ji: '建破',
    match: (f) => (isSiFei(f) ? { top: true, reason: `正四废日（${f.ganzhi}），合寿木开生坟所宜` } : PANGSIFEI[jiOf(f)].includes(f.gan) ? { top: false, reason: `傍四废日（${f.gan}日），合寿木开生坟所宜` } : null),
    miss: (f) => `${f.ganzhi}日非正四废、傍四废日（《玉匣记》合寿木、开生坟以四废、空亡为吉）`,
    listQuote: '宜大小空亡、正四废、傍四废、通天窍日，吉。忌天瘟、重丧、受死、月建、转杀、木呼、木髓及建、破日，凶。（修生基另按《剋择讲义注解》第八期「开生坟忌例」，书页 602–606）',
    extraJi: (f) => (ZHONGSANG[f.monthNo - 1] === f.gan ? `重丧日（${MONTH_CN[f.monthNo]}月${f.gan}日）：合寿木开生坟所忌` : null),
    notes: (f) => ['《玉匣记》说做寿材、修生基和别的事相反，专挑正四废、傍四废、空亡这类平常不吉的日子', ...(SHOUSI[f.monthNo - 1] === f.zhi ? ['受死日：合寿木开生坟所忌（原文列）'] : [])],
  },
  {
    id: 'suxiang', label: '雕塑神像', section: '雕塑神像吉日', wantDe: true,
    match: (f) => ('除满成开'.includes(f.jianchu) ? { top: false, reason: `${f.jianchu}日，《雕塑神像吉日》所宜` } : null),
    miss: (f) => `${f.jianchu}日，非《雕塑神像吉日》所宜之除、满、成、开日`,
    listQuote: '宜天月德、天月德合、黄道、生气、福生、显星及除、满、成、开日。忌神号鬼哭、日月厌黑道诸凶日。',
    extraJi: (f) => (YUEYAN[f.monthNo - 1] === f.zhi ? '月厌日：雕塑神像所忌' : null),
  },
  {
    id: 'kaiguang', label: '神像开光', section: '神像开光吉日',
    match: (f) => {
      const want = jiOf(f) === 0 || jiOf(f) === 2 ? '心危毕张' : '房虚昴星';
      return want.includes(f.xiu) ? { top: false, reason: `${f.xiu}宿值日，${jiOf(f) === 0 || jiOf(f) === 2 ? '春秋用心危毕张（太阴）' : '夏冬用房虚昴星（太阳）'}` } : null;
    },
    miss: (f) => `${f.xiu}宿值日，非本季开光所用之宿`,
    listQuote: '春秋二季，用心、危、毕、张四宿值日，属太阴，吉。夏冬二季，用房、虚、昴、星四宿值日，属太阳，吉。',
  },
  // 1.10.0（ZHENGLI R40）：出胡晖《精订选择求真》卷四「修治白蚁法」「塞鼠穴法」，非《玉匣记》篇目。1.32.0 起天狗日、暗金伏断日也算所用（D-0028 Q27）。
  {
    id: 'chuchong', label: '除白蚁灭鼠', section: '修治白蚁塞鼠穴（《选择求真》）',
    match: (f) => {
      const m = f.monthNo - 1;
      const hit = [
        SHOUSI[m] === f.zhi && '受死日',
        YUESHA[m % 4] === f.zhi && '月杀日',
        step(f.monthZhi, 4) === f.zhi && '死气日',
        f.jianchu === '闭' && '闭日',
        f.jianchu === '除' && '除日',
        // 1.32.0（D-0028 Q27）：天狗日（满日）、暗金伏断日，塞鼠穴所用
        f.jianchu === '满' && '天狗日（满日）',
        isAnjinFuduan(f) && '暗金伏断日',
      ].filter((x): x is string => !!x);
      const extra = ['甲申', '壬申'].includes(f.ganzhi) ? `${f.ganzhi}日塞鼠穴最验` : '酉亥'.includes(f.zhi) ? `${f.zhi}日火之死绝（白蚁属火），治白蚁所宜` : '';
      if (!hit.length && !extra) return null;
      return { top: hit.length > 0 && !!extra, reason: [hit.length && `${hit.join('、')}，治白蚁塞鼠穴所用`, extra].filter(Boolean).join('；') };
    },
    miss: (f) => `${f.ganzhi}日非受死、月杀、死气、闭、除日，亦非酉亥、甲申壬申日（治白蚁塞鼠穴所用）`,
    listQuote: '治白蚁宜用暗金伏断、受死、月杀、闭、除等日，或酉亥日亦可（白蚁属火，酉亥为火之死绝）。塞鼠穴与治白蚁同法，仍用月杀、死气、受死、闭、除、暗金伏断、天狗日时，及甲申、壬申二日治之最验。',
    notes: () => ['除白蚁、灭鼠的日子，照胡晖《选择求真》挑'], // 1.38.0 第 13 条（追加 d：时辰也算）
  },
  // ---------------- 1.12.0 新增（ZHENGLI 11.3 E1–E3，创始人「按建议执行」；规则记录 docs/rules/R-YXJ-1C0-001.md）
  // 日表出《鳌头通书大全》（B013，钟义明校本），宜忌照该书本篇；《玉匣记》无此篇目。
  ...AO_EVENTS(),
  // ---------------- 1.28.0 新增（D-0024 第 3 点；规则记录 docs/rules/R-YXJ-1R0-003.md）
  // 《玉匣记》无入殓、出殡专篇；照《永吉通书》卷十三（书页 484–487）所列忌日判，书中不列宜日，所以这一票最多「吉」。
  // 过世的人的生年那几条（落枕空亡、本命冲尅）在 server/xiangzhu.ts（填了过世的人的生日才算）；入座日（正八座）1.29.0 起按当年年支在 server/b050.ts。
  {
    id: 'rulian', label: '入殓', section: `殡殓（${YONGJI}）`,
    match: () => ({ top: false, reason: `${YONGJI}殡殓只列要避开的日子（重丧、天地重复、落枕空亡），这天不犯日子上的那几条` }),
    listQuote: `${YONGJI}卷十三「亡人终寿、殡殓」：大小殡殓亦忌贴身空亡（落枕空亡）、重丧；天地大重复日（每月巳、亥日）古葬课从无用者。另列逐日大殓吉时。（《中华择吉》说：入殓、安葬还要避开重日、重丧。）`,
    extraJi: (f) => [
      ZHONGSANG[f.monthNo - 1] === f.gan && `重丧日（${MONTH_CN[f.monthNo]}月${f.gan}日）：殡殓所忌`,
      (f.zhi === '巳' || f.zhi === '亥') && '重复日（天地重复，每月巳、亥日）：殡殓所忌',
    ].filter((x): x is string => !!x),
    notes: (f) => [
      // 1.29.0（D-0025 第 9 点）：《剋择讲义》入殓忌丙时（天兵时，吉不能抵制），吉时里逢丙的注明
      `${YONGJI}逐日大殓吉时：${byZhi(DALIAN[f.ganzhi]).join('、')}时${((b) => (b.length ? `；其中${b.join('、')}时逢丙，是「天兵时」，《剋择讲义》说入殓要避开` : ''))(byZhi(DALIAN[f.ganzhi]).filter((z) => GAN[((GAN.indexOf(f.gan) % 5) * 2 + ZHI.indexOf(z)) % 10] === '丙'))}`,
      // 1.29.0（D-0025 第 19 点）
      ...('平收'.includes(f.jianchu) ? [`${f.jianchu}日：《永吉通书》说平日、收日可以入殓，《剋择讲义》也没说忌；《臞仙肘后神枢》说忌，所以等级可能低一些`] : []),
      '官修《协纪辨方书》卷三十五说入殓、成服「各有礼制，不问阴阳」，日子照礼俗定，只挑时辰；想另挑日子的再看这里',
      // 1.30.0（ZHENGLI 16B-35）：重丧、巳亥那天说一句制化法
      ...(ZHONGSANG[f.monthNo - 1] === f.gan || f.zhi === '巳' || f.zhi === '亥' ? [`当天非入殓不可的，《剋择讲义》《永吉通书》都有化解的办法：用黄纸朱笔写上「${YUELING[f.monthNo - 1]}」四个字，封成小函，入殓时放在棺下，下葬时放在棺上`] : []),
    ],
  },
  {
    id: 'chubin', label: '出殡（移柩）', section: `行丧发引（${YONGJI}）`, ji: '破平收',
    match: () => ({ top: false, reason: `${YONGJI}行丧发引只列要避开的日子（破、平、收日，重丧，巳亥重复，入座日），这天都不犯` }),
    listQuote: `${YONGJI}卷十三「行丧发引」：忌破、平、收日，重丧日，亥巳重复日，入座日，亡人本命冲尅日。八座（入座）日：子年癸酉、丑年甲戌、寅年丁亥、卯年甲子、辰年乙丑、巳年甲寅、午年丁卯、未年甲辰、申年己巳、酉年甲午、戌年丁未、亥年甲申。`,
    extraJi: (f) => [
      ZHONGSANG[f.monthNo - 1] === f.gan && `重丧日（${MONTH_CN[f.monthNo]}月${f.gan}日）：行丧发引所忌`,
      (f.zhi === '巳' || f.zhi === '亥') && '重复日（每月巳、亥日）：行丧发引所忌',
    ].filter((x): x is string => !!x),
    // 与安葬同（1.27.0 D-0023 第 6 点）；直接写成白话，src/domain/plain.ts deadKnownSay 认「出殡降一等」
    notes: (f) => [`这天冲属${f.chong}的人：过世的人属${f.chong}的，出殡降一等（填了过世的人的生日会自动算进去）；属${f.chong}的孝子当天留意即可`,
      // 1.29.0（D-0025 第 13 点）：平、收维持不用，写明《剋择讲义》不忌
      ...('平收'.includes(f.jianchu) ? [`${f.jianchu}日：《永吉通书》说平日、收日不宜出殡，所以算不宜；《剋择讲义》不忌`] : [])],
  },
];

// ---------------------------------------------------------------- 1.32.0（D-0028）各表校字与补判（规则记录 docs/rules/R-YXJ-1V0-*.md）
{
  const ev = (id: EventId) => EVENTS.find((e) => e.id === id)!;
  const addJi = (id: EventId, more: (f: DayFacts) => string | false | null) => {
    const r = ev(id);
    const o = r.extraJi;
    r.extraJi = (f) => [...[o?.(f) ?? []].flat(), more(f)].filter((x): x is string => !!x);
  };
  const edit = (id: EventId, add: string, del = '') => {
    const r = ev(id);
    r.list = new Set([...r.list!].filter((x) => !del.includes(x)).concat(add ? add.split(' ') : []));
  };
  // Q35（C-06～C-21）：照刻本改吉日表
  edit('gaiwu', '乙未 己酉', '乙亥');
  edit('majiu', '乙亥', '己亥');
  edit('caiyi', '乙亥');
  edit('xiayang', '甲午');
  edit('maiqin', '甲辰');
  edit('namao', '庚子');
  edit('naquan', '壬午');
  edit('dingsang', '乙亥');
  edit('shoufeng', '戊子');
  edit('qiyue', '己未');
  const ks = ev('kaoshi').byMonth!;
  ks[7] = new Set([...ks[7]].filter((x) => x !== '丁未').concat('乙未'));
  ev('pochou').byMonth![7] = new Set('甲子 丁卯 己卯 壬午 辛卯 壬辰 癸卯 甲辰 丙午 乙卯'.split(' '));
  const fj = ev('fenjia').byMonth!;
  fj[8] = new Set([...fj[8], '己亥']);
  const xz = ev('xiuzao');
  const xzm = xz.match!;
  xz.match = (f) => xzm(f) ?? (f.ganzhi === '己酉' ? { top: false, reason: '己酉日在《起造吉日》之列' } /* 刻本有、迁移本漏 */ : null);
  addJi('zaochuan', (f) => f.lunarMonthDays !== 30 && [10, 13].includes(f.lunarDay) && `水痕日（小月${f.lunarDay === 10 ? '初十' : '十三'}）：造船所忌`);
  // Q52：修造起房（修方同）补忌火星、天贼、地贼、四离四绝；竖柱补天贼、地贼（与上梁、定磉同表同说）
  const zei = (f: DayFacts) => [TIANZEI[f.monthZhi] === f.zhi && '天贼日：修造竖柱所忌', DIZEI[f.monthNo - 1] === f.zhi && '地贼日：修造竖柱所忌'];
  addJi('xiuzao', (f) => [isHuoxing(f) && '火星日：修造所忌', ...zei(f), f.siLiJue && `${f.siLiJue}：修造所忌`].filter(Boolean).join('；'));
  addJi('shuzhu', (f) => zei(f).filter(Boolean).join('；'));
  // Q58 第 5 条：荒芜日（一月一字），架马、染布、学艺、受封、刻章原文所忌
  for (const id of ['jiama', 'ranbu', 'xueyi', 'shoufeng', 'kezhang'] as EventId[]) addJi(id, (f) => HUANGWU[f.monthNo - 1] === f.zhi && `荒芜日（${f.zhi}）：原文所忌`);
}

// 1.29.0（D-0025 第 17 点，R-YXJ-1S0-017）：拾骨、立碑、安灵三个新入口。立碑「宜忌与安葬同参」（《剋择讲义》书页 592、566），日表照安葬；安灵（安神主、安牌位）日表照祭祀拜神。
// 两件的忌例另按《剋择讲义》（server/b050.ts；立碑同安葬那几条，过世的人的诸空亡不论）。
{
  const az = EVENTS.find((e) => e.id === 'anzang')!;
  const js = EVENTS.find((e) => e.id === 'jisi')!;
  const fazan = aoTable('發攢棺厝鳴吠對日') as { 通用: string[] };
  EVENTS.push(
    // 拾骨（启攒、洗骨）用《鳌头》卷五发攒棺厝鸣吠对日作日表；忌例照《剋择讲义》破土启攒（server/b050.ts）
    {
      id: 'shigu', label: '拾骨（启攒）', section: `发攒棺厝鸣吠对日（${AO}）`, list: new Set(fazan.通用), ji: '破',
      listQuote: `${AO}卷五《发攒棺厝鸣吠对日》：启攒、移棺用之尤宜。（忌例见《剋择讲义注解》第九期「破土启攒忌例」，书页 592–594）`,
    },
    { ...az, id: 'libei', label: '立碑', listQuote: `《剋择讲义注解》书页 592：「破土、开圹、下砖石、结圹、立碑，宜忌与安葬同参」；日表照《玉匣记》安葬：${az.listQuote}`, notes: () => ['立碑挑日子和安葬一样；只有过世的人的空亡日，安葬要忌，立碑不用管（《剋择讲义》）'] },
    { ...js, id: 'anling', label: '安灵（安牌位）', listQuote: `${js.listQuote}（另避《剋择讲义注解》说的安灵忌日）`, notes: () => ['安灵（安神主、安牌位）的吉日和祭祀拜神一样；灵位最好摆在当年吉利的方位（大利方），在意的可以再请懂行的人看'] },
  );
}

/** 许真君《玉匣记》日期：祈福还愿逐日吉凶。 */
const QIFU: [string, '大吉' | '吉' | '平' | '凶', string][] = [
  // 1.32.0（D-0028 Q28）：刻本「甲子乙丑日」同条，迁移时漏了甲子
  ['甲子乙丑', '大吉', '诸神在地，若人建醮还愿，求男乞女祈福，受福十倍。'],
  ['丙寅', '凶', '诸神在天，若人求福还愿，反受其殃。'],
  ['丁卯戊辰己巳', '大吉', '诸神在地，若人求福，拜表祭祀……收福十倍。'],
  ['庚午辛未', '凶', '诸神在天曹辇石下，在地府，若人求福祭祀还愿，主人疾厄，大凶。'],
  ['壬申', '大吉', '诸神在天，止于地府，若人求福祭祀……收福十倍，大吉。'],
  ['癸酉', '平', '祭祀河伯水官，用之大吉，其余求福者凶。'],
  ['甲戌乙亥', '吉', '若人求福，门首立愿，即得神下，却去其殃，其门首用辰时祭则吉。'],
  ['丙子丁丑戊寅', '凶', '若人求福，反招横祸，及损人口。此三日大凶。'],
  ['己卯庚辰', '大吉', '诸神下地府，若人求福，利益子孙，荣华富贵。'],
  ['辛巳', '凶', '若人求福，主死亡……大凶。'],
  ['壬午癸未', '凶', '不可祭祀……大凶。'],
  ['甲申乙酉', '大吉', '诸神在天，降下地府、人间，若人求福……收福十倍。此二日大利。'],
  ['丙戌丁亥', '大吉', '诸神在天，降下人间、地府，若人求福……获福大量功德，大吉庆也。'],
  ['戊子己丑', '大吉', '若人求福祭祀，酬恩了愿，大吉。若此日咒诅，大凶。'],
  ['庚寅', '凶', '诸神在天，会算簿案……大凶。'],
  ['辛卯', '平', '若人立愿招魂代命，设荐先亡，用之平平。'],
  ['壬辰癸巳', '凶', '若人求福祭祀，反生疾病……大凶。'],
  ['甲午', '大吉', '诸神普降人间……其日收福十倍，利益子孙，上吉大利。'],
  ['乙未', '吉', '诸神在天，若人作福，必得小吉。'],
  ['丙申丁酉戊戌', '凶', '求福，主大凶。'],
  ['己亥', '大吉', '诸神在天，从玉帝差降人间、地府，求福祭祀……主人寿长，大吉。'],
  ['庚子辛丑', '凶', '若人祭祀求福，主疾病有灾，大凶。'],
  ['壬寅癸卯', '大吉', '若人求福许愿，答谢天地，百事大吉。'],
  ['甲辰', '凶', '诸神在天宫，求福大凶。'],
  ['乙巳', '大吉', '诸神在人间、地府，求福祭祀了愿，收福十倍，大吉。'],
  ['丙午', '凶', '诸神在天，不在人间，求神，大凶。'],
  ['丁未', '大吉', '诸神在地府，若人求福了愿，上表拜章，大吉。'],
  ['戊申', '凶', '求福了愿者，损家长，伤师人，凶。'],
  ['己酉', '大吉', '上界天赦，若人求福，进田蚕，大吉。'],
  ['庚戌辛亥', '平', '小小祈福，半吉；如上章拜表，大凶。'],
  ['壬子癸丑', '凶', '若人求福了愿，拜章上表，主伤人口。用此二日，大凶。'],
  ['甲寅乙卯', '大吉', '诸神在人间、地府，若人求福……延生度厄，大吉。'],
  ['丙辰丁巳戊午己未', '凶', '诸神俱在天，若人求福祭祀，主人家召祸。此四日大凶。'],
  ['庚申', '大吉', '一应诸神降黄道朝五帝，此日开天门，作福祭祀，修斋上表，福有十倍，大吉利。'],
  ['辛酉', '凶', '若人求福，反致大凶。'],
  ['壬戌癸亥', '凶', '乃六神穷日，人间求福，犯孤寡，百事不利，大凶。'],
];
export function qifu(f: DayFacts): { verdict: '大吉' | '吉' | '平' | '凶' | '未载'; quote: string } {
  for (const [days, verdict, quote] of QIFU) if (ganzhiList(days).has(f.ganzhi)) return { verdict, quote };
  return { verdict: '未载', quote: '许真君《玉匣记》日期未载此日。' };
}

// ---------------------------------------------------------------- 判一日一事

export interface Judged {
  date: string;
  facts: DayFacts;
  level: Level;
  reasons: string[];
  cautions: string[];
  ji: string[];
}

/** 1.32.0（D-0028 Q22、Q44–Q47）：只提醒、不改等级的几样（赤口按农历月日，余按节气月）。 */
export function d28Notes(id: EventId, f: DayFacts): string[] {
  const m = f.monthNo - 1;
  const lm = Math.abs(f.lunarMonth);
  const chikou = (f.lunarDay - [3, 2, 1, 6, 5, 4][(lm - 1) % 6]) % 6 === 0;
  return [
    chikou && (id === 'jiebai' || id === 'qiyue' || id === 'chaiwu') && '这天是赤口日：老说法容易起口角，只提醒',
    (id === 'namao' || id === 'zhujuan') && '戌巳午未申酉辰亥子丑寅卯'[m] === f.zhi && '这天是飞廉日（《六壬大全》的排法），《玉匣记》说不宜，只提醒',
    id === 'susong' && '午子未丑申寅酉卯戌辰亥巳'[m] === f.zhi && '这天是罪至日，《鳌头通书》说不宜打官司，只提醒',
    id === 'yanke' && ['丙子', '丁酉', '戊戌', '己酉', '辛卯'].includes(f.ganzhi) && '这天是「会客主破家」日，有的书说不宜请客，只提醒',
    id === 'yanke' && '丑未寅申卯酉辰戌巳亥子午'[m] === f.zhi && '这天是「忌请客往来」日：有的书说忌，只提醒',
    id === 'chaiwu' && f.jianchu === '成' && '成日：有的书说拆屋忌成日，只提醒',
  ].filter((x): x is string => !!x);
}

// ---------------------------------------------------------------- 1.32.0（D-0028）补落：只提醒的各样（R-YXJ-1V0-009、010；说明 d28Say 见 012）
// 每条只在命中的那天、那件事出现；文字给家庭用户看（白话、用书名，不写书号题号）。按 rule.id 分事：装修、修方、附葬随动土、修造、安葬。
const ymdNext = (date: string, n: number) => { const [y, m, d] = date.split('-').map(Number); return Solar.fromYmd(y, m, d).next(n).toYmd() as string; };
// 求子只需知道三个节气前后五天。逐日反复调用 dayFacts 会让一张专题页多算数千次历法。
// 六月取得的节气表中「冬至」是上年冬至，DONG_ZHI 才是本年冬至。三个区间都不跨公历年。
const QIUSI_TERMS = new Map<number, [string, string][]>();
function nearQiusiTerm(year: number, date: string): boolean {
  let ranges = QIUSI_TERMS.get(year);
  if (!ranges) {
    const t = Solar.fromYmd(year, 6, 1).getLunar().getJieQiTable();
    ranges = ['春分', '夏至', 'DONG_ZHI'].map((name): [string, string] => [t[name].next(-5).toYmd(), t[name].next(5).toYmd()]);
    QIUSI_TERMS.set(year, ranges);
  }
  return ranges.some(([from, to]) => from <= date && date <= to);
}

const SHE = new Map<number, string[]>();
/** 春社、秋社：立春、立秋后第五个戊日（交节当天是戊日的，午前交算第一个戊，午后交从下一个戊数起，《臞仙肘后神枢》）。 */
export function sheRi(y: number): string[] {
  let out = SHE.get(y);
  if (out) return out;
  const t = Solar.fromYmd(y, 6, 1).getLunar().getJieQiTable();
  out = ['立春', '立秋'].map((k) => {
    const s = t[k];
    let off = (4 - s.getLunar().getDayGanIndex() + 10) % 10;
    if (off === 0 && s.getHour() >= 12) off = 10;
    return Solar.fromYmd(s.getYear(), s.getMonth(), s.getDay()).next(off + 40).toYmd() as string;
  });
  SHE.set(y, out);
  return out;
}
/** 日食、月食后七天内（北京能看见的）。 */
const afterEclipse = (f: DayFacts) => [1, 2, 3, 4, 5, 6, 7].some((k) => eclipseOn(ymdNext(f.date, -k)).some((e) => e.seen));
/** 不将日（《协纪辨方书》卷五：厌前干配厌后支，阴阳同类；季月加戊或己）。 */
function bujiang(f: DayFacts): boolean {
  const yan = (10 - (f.monthNo - 1) + 12) % 12;
  const zs = [1, 2, 3, 4, 5].map((i) => ZHI[(yan + i) % 12]);
  const after = Object.fromEntries(ZHI.map((z, i) => [z, '癸艮甲乙巽丙丁坤庚辛乾壬'[i]]));
  const gs = new Set([1, 2, 3, 4, 5, 6].map((i) => after[ZHI[(yan - i + 12) % 12]]).filter((g) => GAN.includes(g)));
  gs.add([1, 2, 3, 10, 11, 12].includes(f.monthNo) ? '己' : '戊');
  return gs.has(f.gan) && zs.includes(f.zhi) && GAN.indexOf(f.gan) % 2 === ZHI.indexOf(f.zhi) % 2;
}
const KE_GAN: Record<string, string> = { 甲: '戊', 乙: '己', 丙: '庚', 丁: '辛', 戊: '壬', 己: '癸', 庚: '甲', 辛: '乙', 壬: '丙', 癸: '丁' };
const chong6 = (a: string, b: string) => (ZHI.indexOf(a) + 6) % 12 === ZHI.indexOf(b);
/** 《象吉通书》各事篇注「上吉不犯」里能直接按建除、日干、日支算的那几样（其余要本书卷十四逐日表，缺书不算）。 */
const XIANGJI: Partial<Record<EventId, string>> = {
  chuxing: '破平收', jiechu: '破执除', xingchuan: '建破危执', kaiye: '建破', kezhang: '破平收', ruxue: '建破平', kaoshi: '破平收除建闭', shangren: '建破平满收闭',
  shoufeng: '平收闭', guanji: '破平丑', dinghun: '平收', zaojiu: '执破', anji: '建执破收平庚', zaochuang: '建危', zaizhong: '收', shixin: '建除满破执定', kaitang: '满破闭',
  diaoyu: '开', gemi: '建破平收满闭卯', dongtu: '建破', famu: '建破危', jiama: '建破平', dingsang: '建破', xiuzao: '建破', gaiwu: '午', banjia: '建破平收', fenjia: '建破',
  anzao: '建破丙丁午', zuoce: '执破平收', jiaoniu: '破', suxiang: '建破', xiezhen: '建破寅', qiusi: '建破', jizao: '建破', shoumu: '建破', chuling: '破', pochou: '建破收',
};
/** Q03：《象吉通书》篇注提醒（当天专项已因同一个建除、干支判忌的不再说）。 */
export function xiangjiNote(id: EventId, f: DayFacts, ji: string[]): string[] {
  const hit = [...(XIANGJI[id] ?? '')].filter((c) => c === f.jianchu || c === f.gan || c === f.zhi);
  return hit.filter((c) => !ji.some((x) => x.includes(`${c}日`) || (c === '破' && x.startsWith('月破')))).map((c) => `这天是${c}日：《象吉通书》说这件事上好的日子不用${c}日，只提醒`);
}
const SHAN_ZANG = new Set('dongtu shangliang xiuzao anmen anzang chuling xiuchu cangku zuoce chuanjing gaiwu pingji zhuqiang jiama dingsang shuzhu kaigou xietu caihua pochou shoumu shengji saomu chaiwu chengfu gaizang nibi rulian chubin shigu libei anling'.split(' '));
const FU_RI = ['甲庚', '乙辛', '戊己', '丙壬', '丁癸', '戊己', '甲庚', '乙辛', '戊己', '丙壬', '丁癸', '戊己'];
/** 《玉匣记》「法师选择记」说设斋、设醮凶的日子。 */
const FASHI_BAD = new Set('丁卯 戊辰 己巳 辛未 壬申 癸酉 庚辰 辛巳 壬午 癸未 丁亥 戊子 庚寅 辛卯 癸巳 甲辰 乙巳 丙午 丁未 丙辰 丁巳 戊午 壬戌 癸亥'.split(' '));
const JIAN_ZHAI: Record<string, string> = { 不宜凶: '戊辰 己巳 辛未 壬申 癸酉 甲寅 戊午 壬戌 癸亥', 伤人: '丙子 己卯 庚辰 壬午 癸未', 天火: '丙申 丁酉 己亥 壬寅', 忌斋主: '甲辰 乙巳', 遭贼: '丙午 丁未 庚戌 辛亥 壬子 癸丑' };
const ZHENJIU: [string, string][] = [['', '甲辰庚寅乙卯丙辰辛巳'], ['男子', '壬辰甲辰己巳丙午丁未'], ['女子', '甲寅乙卯乙酉乙巳丁巳'], ['', '甲子壬子甲午丙辰丁巳辛卯癸卯乙亥']];
const TIANNIU = new Set('庚午 辛未 壬申 癸酉 戊寅 己卯 壬午 癸未 甲申 乙酉 甲午 乙未 丙申 丁酉 壬寅 癸卯 丙午 丁未 戊申 己酉 庚申 辛酉'.split(' '));
const HENGTIAN_FD = ['房星娄', '虚室亢', '星鬼室', '房参虚', '鬼翼觜', '尾鬼星', '昴觜虚牛', '危娄尾星', '昴娄房', '亢翼娄室觜', '翼鬼室虚', '亢鬼昴房'];
const JIANZAO22 = new Set('己巳 辛未 甲戌 乙亥 戊寅 己卯 甲申 乙酉 戊子 己丑 庚寅 乙未 己亥 壬寅 癸卯 戊申 己酉 壬子 乙卯 己未 庚申 壬戌'.split(' '));
const TIANEN = new Set('甲子 乙丑 丙寅 丁卯 戊辰 己卯 庚辰 辛巳 壬午 癸未 己酉 庚戌 辛亥 壬子 癸丑'.split(' '));
const CHANGGUI = ['丁未', '己未', '甲寅', '庚申', '癸丑', '乙卯'];
const BADA: Record<number, [number, number[], string[]]> = { 0: [8, [1, 5, 7], ['天门', '天宅', '天财', '天阳', '天仓', '天集', '天富', '天盗']], 1: [8, [0, 3, 4, 7], ['朱雀', '白虎头', '白虎胁', '白虎足', '玄武', '青龙头', '青龙胁', '青龙足']], 2: [6, [1], ['当房', '仓库', '金堂', '阳顺', '盗虚', '宝仓']] };
const ROUTE: Partial<Record<EventId, string>> = { chuxing: '出行', xiuzao: '动工修造', dongtu: '动工', banjia: '搬家入宅', jiaqu: '嫁娶', anzang: '安葬', chubin: '出殡' };
/** 红沙各书排法不同：《中华择吉》孟月酉、仲月巳、季月丑；《造命宗镜集》取官历正至四月酉、五至八月巳、九至十二月丑；《三台通书》另作孟月巳、仲月酉。 */
export function hongsha(id: EventId, f: DayFacts): string | false {
  const m = f.monthNo - 1;
  const bk = [
    ['xiuzao', 'dongtu', 'chuxing', 'chubin', 'anzang'].includes(id) && '酉巳丑'[m % 3] === f.zhi && !(id === 'anzang' || id === 'dongtu' ? m % 3 === 2 : false) && '《中华择吉》',
    ['chuxing', 'xiuzao', 'banjia', 'jiaqu'].includes(id) && '酉巳丑'[Math.floor(m / 4)] === f.zhi && !(id === 'jiaqu' && m % 3 === 2 && f.zhi === '丑') && '《造命宗镜集》',
    id === 'jiaqu' && m % 3 !== 2 && '巳酉'[m % 3] === f.zhi && '《三台通书》',
  ].filter(Boolean);
  return bk.length > 0 && `这天按${bk.join('、')}的排法是红沙日：旧说${ROUTE[id] ?? '办这件事'}忌红沙，各书排法不一，只提醒`;
}
/** 只提醒的各样（D-0028 Q04、Q14、Q15、Q25、Q37、Q38、Q51、Q53、Q60–Q63、Q68、Q69、Q71、Q74–Q76、Q78）。 */
export function d28Tips(id: EventId, f: DayFacts): string[] {
  const m = f.monthNo - 1;
  const lm = Math.abs(f.lunarMonth);
  const ld = f.lunarDay;
  const big = f.lunarMonthDays === 30;
  const is = (ids: string) => ids.split(' ').includes(id);
  const xlr = (lm + ld - 2) % 6; // 小六壬：0 大安、1 留连、2 速喜、3 赤口、4 小吉、5 空亡
  const yangYear = '甲丙戊庚壬'.includes(f.yearGan);
  const y = Number(f.date.slice(0, 4));
  const she = sheRi(y).indexOf(f.date);
  const prev = ymdNext(f.date, -1);
  const fd = FU_RI[m].includes(f.gan) && f.gan !== ZHONGSANG[m];
  const wx = wangXiang(f);
  const lyz = () => { const [a, b, c] = f.date.split('-').map(Number); return Solar.fromYmd(a, b, c).getLunar().getYearZhi() as string; };
  const kongTian = () => ZHI[(ZHI.indexOf(lyz()) + lm - 1 + ld - 1) % 12];
  const fan = ['三邻亡', '宅蛇', '八十二神灭入穴', '飞鹿三杀', '鬼神尾造', '保吕风'].filter((_, k) => [ '亥寅午'[m % 3], '丑辰戌'[m % 3], ZHI[(7 + m) % 12], ZHI[(4 + m) % 12], '申寅巳亥'[Math.floor(m / 3)], '辰亥未未戌寅寅寅寅丑巳丑'[m]][k] === f.zhi);
  const bada = BADA['子午卯酉辰戌丑未寅申巳亥'.indexOf(ZHI[(lm + 1) % 12]) >> 2];
  // 兀日两种起法：旧书（赴任）与《造命宗镜集》
  const wuJiu = () => { const yy = yangYear !== ((lm >= 11 && f.monthNo <= 2) || (lm <= 2 && f.monthNo >= 11)); return ((yy ? 4 : 1) + lm - 1 + ld - 1) % 6; };
  const zp = ((yangYear ? 5 : 2) + lm - 1 + ld - 1) % 6;
  const zongWu = zp === 2 ? '上' : zp === 4 ? '下' : '';
  const ZS = ['庚午', '辛未', '壬申', '癸酉', '甲戌', '乙亥', '丙子'];
  const XS = ['戊寅', '己卯', '庚辰', '辛巳', '壬午', '癸未', '甲申'];
  return [
    // Q04 日干休囚；R336 日干旺相（《造命宗镜集》）
    SHAN_ZANG.has(id) && /日(囚|死)于/.test(wx) && `这天的天干在这个月处于「${/囚/.test(wx) ? '囚' : '死'}」（日干休囚）：有的书说动工、安葬宜日干旺相，只提醒`,
    is('xiuzao anzang') && /日(旺|相)于/.test(wx) && '这天的天干当令（日干旺相）：《造命宗镜集》说动工、安葬日干旺相为好，只提醒',
    // Q14 傍四废、致死（《造命宗镜集》）
    is('xiuzao anzang banjia kaiye') && ['庚辛', '壬癸', '甲乙', '丙丁'][Math.floor(m / 3)].includes(f.gan) && !['庚申辛酉', '壬子癸亥', '甲寅乙卯', '丙午丁巳'][Math.floor(m / 3)].includes(f.ganzhi) && '这天是傍四废日：《造命宗镜集》说比正四废还凶，《协纪辨方书》却说不忌，只提醒',
    is('xiuzao anzang kaiye') && '酉午卯子'[['寅午戌', '亥卯未', '申子辰', '巳酉丑'].findIndex((g) => g.includes(f.monthZhi))] === f.zhi && '这天是致死日（这个月的三合死地）：《造命宗镜集》说主退财，只提醒',
    // Q15 真暗金伏断
    is('xiuzao shangliang dongtu') && isAnjinFuduan(f) && '这天是暗金伏断日：《造命宗镜集》说这才是真伏断，动工、上梁有书说忌，只提醒',
    // Q25 建醮（《臞仙肘后神枢》）
    is('shezhai') && (() => { const k = Object.keys(JIAN_ZHAI).find((x) => JIAN_ZHAI[x].includes(f.ganzhi)); return k && `${f.ganzhi}日：《臞仙肘后神枢》说不宜建醮（${k === '不宜凶' ? '凶' : k === '天火' ? '天火，百事凶' : k}），只提醒`; })(),
    // 《玉匣记》讲祭祀求福、设斋的两篇都不记票（《协纪》卷三十六说前一篇荒诞；两篇常常相反），那天说不宜的照写（第三十轮盲审 m12）
    is('jisi') && qifu(f).verdict === '凶' && `${f.ganzhi}日：《玉匣记》说不宜祭祀求福，《协纪》说这篇不可信，只提醒`,
    is('shezhai') && FASHI_BAD.has(f.ganzhi) && `${f.ganzhi}日：《玉匣记》说不宜设斋，只提醒`,
    // Q37、Q38 长短星
    is('kaiye') && (isLongShort(f) || (lm === 11 && ld === 23)) && '长短星日：《永宁通书》说忌开店，只提醒',
    is('qiyue shoucai caiyi') && [8, 9, 11].includes(lm) && (isLongShort(f) || (lm === 11 && ld === 23)) && '长短星各书排的日子不一样，这是《协纪辨方书》的排法，只提醒',
    // Q51 狐狸煞
    is('qinshe') && f.jianchu === (big ? '定' : '危') && `这天是狐狸煞日（${big ? '大月定日' : '小月危日'}），《造命宗镜集》说不宜搭鸡窝鸭舍，只提醒`,
    // Q53 日月食后七日
    is('xiuzao anzang') && afterEclipse(f) && '这天在日食或月食后七天内：《天元乌兔经》说食后七天动工、安葬也忌，只提醒',
    // Q60 重丧三、九月己日；Q62 复日两干
    is('anzang rulian chubin') && (f.monthNo === 3 || f.monthNo === 9) && f.gan === '己' && '这天是己日，《玉匣记》《鳌头通书》把三月、九月的己日算作重丧日，忌办丧事；《永吉通书》算的是戊日，照它这天不算，只提醒',
    is('anzang rulian chubin') && fd && `这天是复日${is('rulian chubin') && suiPo(f) ? '，又逢岁破（冲当年太岁）' : ''}，有的书也当它是重丧日，只提醒`,
    // Q61 冬至、夏至当日
    ((f.jieqi === '冬至' && is('chuanjing dongtu pingji')) || (f.jieqi === '夏至' && is('pingji gaiwu shangliang'))) && `${f.jieqi}当天：古书说这天不宜${f.jieqi === '冬至' ? '穿井、破土、平基' : '平基、盖屋、上梁'}，只提醒`,
    // Q63 日游神
    is('banjia dongtu xiuzao chaiwu') && JIAZI.indexOf(f.ganzhi) >= 29 && JIAZI.indexOf(f.ganzhi) <= 44 && '这天日游神在屋里（癸巳到戊申十六天）：有的书说这几天屋里不宜动工、搬家，只提醒',
    // 1.40.0（R4-1，R-YXJ-2D0-004）：安床日游神只给家有孕妇的（D-0028 Q63），服务器不知道家里有没有孕妇，不再人人都提醒、也不算进叠讲究；勾了的由页面补（src/domain/taishen.ts youshenPreg）
    // Q68 求医（《千金要方》《黄帝内经·素问》《星历考原》）
    is('qiuyi') && ['戊午', '甲午'].includes(f.ganzhi) && `${f.ganzhi}日：《千金要方》说忌放血、服药、针灸；看病照常去，只提醒`,
    is('qiuyi') && (() => { const w = ZHENJIU.filter(([, s]) => s.match(/../g)!.includes(f.ganzhi)).map(([x]) => x); return w.length > 0 && `${f.ganzhi}日：《千金要方》说这天${w.includes('') ? '' : w.join('、')}忌针灸；看病照常去${['丙辰', '壬辰'].includes(f.ganzhi) ? '；《玉匣记》倒说这天宜求医' : ''}，只提醒`; })(),
    is('qiuyi') && (f.jianchu === '除' || f.zhi === '戌' || f.jianchu === '破' || f.zhi === '巳') && `《千金要方》说这天${((m1, f1) => (m1 && f1 ? '男女都不宜看病（男子避除日、戌日，女子避破日、巳日）' : m1 ? '男子不宜看病（逢除日、戌日都避）' : '女子不宜看病（逢破日、巳日都避）'))(f.jianchu === '除' || f.zhi === '戌', f.jianchu === '破' || f.zhi === '巳')}；真有病照常去看，只提醒` /* 第九轮 y4-T4：写明只管哪一方，男的看到「女子」那句不必当回事 */,
    is('qiuyi') && (ld === 1 || ld === f.lunarMonthDays) && '月初、月底看不见月亮：《黄帝内经·素问》说这时不宜针刺治疗，《星历考原》也说看病忌月初、月底；身体不适照常就医，只提醒',
    is('qiuyi') && phaseOn(f.date) === 2 && '这天是满月：《星历考原》说看病忌满月这天；身体不适照常就医，只提醒',
    // Q69 《解梦灵书》俗忌
    is('jiechu fenjia') && (big ? [3, 11, 19, 27] : [2, 10, 18, 26]).includes(ld) && '这天是「债不」日：民间杂占书《解梦灵书》说最忌放债、分家，只提醒',
    is('qiyue') && HUANGWU[m] === f.zhi && '这天是天地荒芜日：民间杂占书《解梦灵书》说立契交易忌这天，只提醒',
    is('qiyue kaiye') && ((ld + ((lm - 1) % 6) + 1) % 8 === 7 || (ld + (lm - 1) % 8) % 8 === 2) && `这天是${(ld + ((lm - 1) % 6) + 1) % 8 === 7 ? '大' : '小'}空亡日：民间杂占书《解梦灵书》说立契、开张忌空亡，只提醒` /* 第九轮 k4-RT1、u5-T2：说明出处是什么性质的书 */,
    is('maoniu maima maizhu maiqin') && '寅午戌巳酉丑申子辰亥卯未'[m] === f.zhi && '这天是六畜瘦日：民间杂占书《解梦灵书》说忌买进牲畜，只提醒',
    is('muyu') && [1, 4, 5, 6, 12, 16, 17, 18, 19, 20, 21, 24, 25, 28, 29, 30].includes(ld) && '《解梦灵书》说农历这天洗头不吉，是民间俗说，只提醒',
    // Q71 动土凶日六种、犯土、土痕（《中华择吉》《臞仙肘后神枢》《鳌头通书》）
    is('dongtu xiuzao') && fan.length > 0 && `这天是${fan.join('、')}日：《中华择吉》引旧通书说动土建屋忌这天，只提醒`,
    is('dongtu xiuzao pingji') && (ZS.includes(f.ganzhi) || XS.includes(f.ganzhi)) && `这天是${ZS.includes(f.ganzhi) ? '大' : '小'}犯土日：《中华择吉》引旧通书说忌动土，只提醒`,
    is('dongtu xiuzao pingji') && (big ? [3, 5, 7, 15, 18] : [1, 2, 6, 22, 26]).includes(ld) && '这天是土痕日：《臞仙肘后神枢》《鳌头通书》都说忌动土，只提醒',
    // Q74 其余单项
    ((ld === 25 && is('banjia chuhuo')) || (ld === 17 && is('anzang libei'))) && '横天朱雀日：多部通书说忌，《选择求真》说不可靠，只附注',
    is('anzang pochou rulian chubin gaizang libei') && ld === 1 && lm !== 1 && '初一（朔日）：《葬书》注说「藏神合朔」，日月交会的日子下葬为吉，只提醒',
    is('anzang') && ZHONGSANG[m] === f.gan && '这天是重丧日：如果是两位先人一起下葬（双棺合葬），《地理正义铅弹子砂水要诀》说重丧无害，只提醒',
    is('gaizang') && TIANNIU.has(f.ganzhi) && `这天是「天牛不守坟」的吉日：《永宁通书》《鳌头通书》说开坟、改葬、修墓都吉，只提醒${[1, 3, 5, 6, 7, 9].includes(f.monthNo) ? '；也有一部书说法相反，说这个月天牛守坟' : ''}`,
    is('chuxing shangren anzang kaiye xingfan zaizhong xiuzao') && HENGTIAN_FD[m].includes(f.xiu) && '这天逢横天伏断（按月看值日星宿）：《禽星易见》说出行、上任、安葬、经营、栽种、起造都忌；只此一书，只提醒',
    is('xingchuan zaochuan') && ['丁丑', '戊寅', '己卯', '戊子', '乙卯'].includes(f.ganzhi) && `${f.ganzhi}日：《六壬大全》《造命宗镜集》把这天也算作渡水、行船的忌日，只提醒`,
    is('xingchuan') && '箕毕翼轸'.includes(f.xiu) && `这天${f.xiu}宿值日（风日）：《造命宗镜集》说坐船过江留意风浪，只提醒`,
    is('qifu qiusi') && ['戊辰', '戊戌'].includes(f.ganzhi) && !(([1, 7].includes(f.lunarMonth) && [7, 15].includes(ld)) || (f.lunarMonth === 10 && ld === 15) || ['立春', '春分', '立夏', '夏至', '立秋', '秋分', '立冬', '冬至'].includes(f.jieqi)) && `这天是${f.ganzhi}日，《道门定制》说不可上章（向神明焚化表文；逢三元、三会、八节或本命日不忌）；要做法事的留意，只提醒`,
    is('muyu') && inSanfu(f.date) && '这天在三伏里：《鳌头通书》说洗头沐浴忌三伏，只提醒',
    is('muyu') && she >= 0 && `这天是${she ? '秋' : '春'}社日：《鳌头通书》说洗头沐浴忌社日，只提醒`,
    is('jingu') && f.ganzhi === '乙亥' && '乙亥日：古说「稻忌亥日」，浸稻种、下种忌亥日（《开元占经》引神农）；《玉匣记》的浸种吉日里有这天，所以还算吉，只提醒',
    is('yangcan') && '巳未申酉丑'.includes(f.yearZhi) && f.monthNo <= 3 && `今年太岁在${f.yearZhi}：《开元占经》引京房说这一年早蚕不好、晚蚕好，只提醒`,
    is('saomu') && (sheRi(Number(prev.slice(0, 4))).includes(prev) || dayFacts(prev).jieqi === '夏至') && `这天是${sheRi(Number(prev.slice(0, 4))).includes(prev) ? '社日' : '夏至'}的第二天：汉代习俗这天上坟祭扫（《四民月令》）；按习俗办的不必另挑日子，只提醒`,
    is('zaizhong') && f.ganzhi === '戊辰' && '戊辰日：《四民月令》说种瓜宜戊辰日；只提醒',
    is('qiusi') && nearQiusiTerm(y, f.date) && '这天在春分、夏至或冬至前后五天内：古俗这几天夫妻分房（《四民月令》），只提醒',
    is('shoufeng ruxue') && '子卯午酉'[Math.floor(m / 3)] === f.zhi && '这天是「不举」日（春子、夏卯、秋午、冬酉）：《三台通书》说升官、考试最忌；官修《协纪辨方书》已删去这一说，只提醒',
    is('banjia anzang kaiye dongtu') && chong6(f.yearZhi, f.zhi) && (KE_GAN[f.gan] === f.yearGan || KE_GAN[f.yearGan] === f.gan) && '这天与今年太岁地支相冲、天干又相克（冲魁太岁）：《诹吉便览》说不宜用，只提醒',
    is('banjia anzang kaiye dongtu') && chong6(f.monthZhi, f.zhi) && (KE_GAN[f.gan] === f.monthGanzhi[0] || KE_GAN[f.monthGanzhi[0]] === f.gan) && '这天与本月月建相冲、天干又相克（冲魁月令）：《诹吉便览》说不宜用，只提醒',
    is('shangren banjia') && kongTian() === '午' && '这天是天空亡：《臞仙肘后神枢》说上任、搬家入宅忌，只提醒',
    is('anzang') && kongTian() === '子' && '这天是地空亡：《臞仙肘后神枢》说安葬忌，只提醒',
    ((is('saomu gaizang') && dayFacts(ymdNext(f.date, 1)).jieqi === '清明') || (is('gaizang') && f.jieqi === '清明')) && `这天是${f.jieqi === '清明' ? '清明' : '寒食'}：《选择求真》说寒食、清明之间修墓不论山向和日子；照习俗办的不必另挑，只提醒`,
    // Q75 《中华择吉》
    is('xiuzao anzang banjia') && ['丁卯', '甲子', '癸酉', '庚午'][m % 4] === f.ganzhi && '这天是绝烟火日：旧通书说忌造房、安葬、搬家，《中华择吉》的作者说这是吓人的话，只提醒',
    hongsha(id, f),
    is('chubin rulian') && '角亢奎娄鬼牛星'.includes(f.xiu) && `这天${f.xiu}宿值日：旧书说殡葬忌角、亢、奎、娄、鬼、牛、星七宿，只提醒`,
    // 田痕 1.38.0 起降一等（server/zonghe.ts d28Down，R-YXJ-2B0-001 第 5 条）
    is('famu') && (big ? [2, 8, 12, 17, 20] : [5, 14, 16, 22, 23]).includes(ld) && '这天是山痕日：旧书说忌进山伐木，只提醒',
    is('famu') && (big ? [3, 11, 15, 18, 24, 26, 30] : [1, 5, 13, 16, 26, 28]).includes(ld) && '这天是《酉阳杂俎》所说的入山忌日，只提醒',
    (({ ruxue: '丙寅', qiuyi: '辛未', zaizhong: '丁亥', xingchuan: '庚申' }) as Record<string, string>)[id] === f.ganzhi && `${f.ganzhi}日：旧说是「圣贤死日」，不宜办这件事，只提醒`,
    is('caiyi') && (ld === 1 || ld === f.lunarMonthDays || '申申申酉酉酉未未未酉酉酉'[m] === f.zhi || f.ganzhi === '丁巳' || f.zhi === '申' || (lm === 8 && [6, 16, 22].includes(ld)) || (lm === 10 && ld === 10)) && '敦煌旧历书说裁衣忌这天，只提醒',
    is('jiechu') && '巳午未'.includes(f.zhi) && '敦煌旧历书说这天不借钱给人，只提醒',
    is('shangren shoufeng') && [1, 5, 9].includes(lm) && '唐代旧俗说农历正、五、九月不上任，只提醒',
    is('gaiwu') && lm === 5 && '《荆楚岁时记》记的旧俗，农历五月不盖屋，只提醒',
    is('chuxing qiyue') && f.jianchu === '建' && '这天是建日：旧书说建日、破日诸事不宜，只提醒',
    is('qiuyi') && ['壬寅', '壬午', '庚午', '甲寅', '乙卯', '己卯'].includes(f.ganzhi) && '旧说这天忌探望病人；看病照常去，只提醒',
    // 1.40.0（D-0035 F47 A，R-YXJ-2D0-003）：旧书上兀下兀和《造命宗镜集》兀法同一天都落在兀日的，合成一条（同一种讲究不算两条）
    is('shangren') && !zongWu && (() => { const p = wuJiu(); return (p === 1 || p === 3) && `这天是${p === 1 ? '上' : '下'}兀日：旧书说忌赴任，只提醒`; })(),
    // Q76 《造命宗镜集》
    is('ruxue shangren banjia') && (xlr === 3 || xlr === 5) && `这天按小六壬排是「${xlr === 3 ? '赤口' : '空亡'}」：《造命宗镜集》说入学、上任、入宅都忌，《协纪辨方书》说没有根据，只提醒`,
    is('ruxue shangren banjia') && (yangYear ? [4, 0] : [1, 3]).includes(xlr) && '这天是「六轮兀日」：《造命宗镜集》说入学、上任、入宅忌，只提醒',
    is('shangren ruxue') && zongWu && `按《造命宗镜集》的兀法，这天落在${zongWu}兀${is('shangren') && [1, 3].includes(wuJiu()) ? `（旧书另一种兀法也是${wuJiu() === 1 ? '上' : '下'}兀，算一条）` : ''}，《造命宗镜集》说上任、入学忌；官修《协纪辨方书》《诹吉便览》说兀日不可信，已经删去，所以只排在同级后面，只提醒`,
    is('xiuzao banjia') && (() => { const p = ZHI[(ZHI.indexOf(f.yearZhi) + lm - 1 + ld - 1) % 12]; return (p === '子' && f.zhi === '午') || (p === '午' && f.zhi === '子'); })() && '这天按《造命宗镜集》的推法是冰消瓦解日：书上说修造、入宅忌，只提醒',
    ((is('anzang') && f.zhi === '戌') || (is('xiuzao') && f.zhi === '辰')) && `《造命宗镜集》说「${f.zhi === '戌' ? '葬埋不用戌」，这天正是戌' : '起造不用辰」，这天正是辰'}日，只提醒`,
    is('shangren shoufeng') && '闭收危执平除'[m % 6] === f.jianchu && '这天逢游神：《造命宗镜集》说上任、受封不宜，只提醒',
    is('chuxing') && (() => { const [n, bad, nm] = bada; const k = (ld - 1) % n; return bad.includes(k) && `《造命宗镜集》按农历日子轮着排，这天轮到「${nm[k]}」，说不宜出行，只提醒`; })(),
    is('chuxing') && (ld === 7 || ld === 8 || f.zhi === '酉') && (ld === 7 ? '初七：老话「七不往」，说初七不宜出门，只提醒' : ld === 8 ? '初八：老话「八不归」，回家的避开，只提醒' : '酉日：老话「酉日不离」，说酉日不宜离家，只提醒'),
    is('anmen') && BAIHU_ZHONG.includes(f.ganzhi) && '这天白虎大杀入中宫：《造命宗镜集》说安大门忌，只提醒',
    is('banjia xiuzao anzang dongtu kaiye chuxing shangren anmen anchuang') && CHANGGUI.includes(f.ganzhi) && '这天是《造命宗镜集》说的「猖鬼日」，书说百事不宜，别的书没这说法，只提醒',
    is('xiuzao anzang') && (['申子辰', '亥卯未', '寅午戌', '巳酉丑'].some((g) => [...g].every((z) => [f.yearZhi, f.monthZhi, f.zhi].includes(z)))) && '这天年、月、日三支合成三合局：《造命宗镜集》叫「成局」，说是好格局，只提醒',
    is('shangliang dingsang caihua shoufeng') && TIANXI[m] === f.zhi && '这天是天喜日（日支与月支三合）：《造命宗镜集》说极吉，只提醒',
    is('xiuzao') && JIANZAO22.has(f.ganzhi) && '这天是通书「监造二十二吉日」之一；《造命宗镜集》说不必死守这张单子，只提醒',
    is('chuanjing') && ['壬午', '戊戌'].includes(f.ganzhi) && `${f.ganzhi}日：《造命宗镜集》说是通泉日，打井好，只提醒`,
    is('niulan') && '申子辰亥卯未'.includes(f.yearZhi) && `今年是${f.yearZhi}年：《造命宗镜集》说这几年建牛栏不论朝向都好，只提醒`,
    is('anzao') && ['戊戌', '己亥', '庚子', '辛丑', '壬寅'].includes(f.ganzhi) && '戊戌到壬寅这五天：《造命宗镜集》说作灶忌，只提醒',
    // Q78 《星历考原》卷六
    is('qifu qiusi') && ZHI[(m + 4) % 12] === f.zhi && `这天是天狗日：《星历考原》说${id === 'qifu' ? '祈福' : '求子'}忌，只提醒`,
    is('qifu') && f.zhi === '寅' && '寅日：《星历考原》说祈福忌寅日，只提醒',
    is('xingchuan') && (f.zhi === '巳' || YUEYAN[m] === f.zhi || '辰卯寅丑子亥戌酉申未午巳'[m] === f.zhi) && `这天是${f.zhi === '巳' ? '巳日' : YUEYAN[m] === f.zhi ? '月厌日' : '招摇日'}：《星历考原》说乘船渡水忌，只提醒`,
    is('shangliang') && '戌巳午未寅卯辰亥子丑申酉'[m] === f.zhi && '这天是大杀日：《星历考原》说竖柱上梁忌，只提醒',
    is('diaoyu') && (TIANEN.has(f.ganzhi) || ['戊寅', '甲午', '戊申', '甲子'][Math.floor(m / 3)] === f.ganzhi) && `这天是${TIANEN.has(f.ganzhi) ? '天恩' : '天赦'}日：《星历考原》《玉匣记》都说不宜渔猎（取放生之意），只提醒`,
    is('zhuqiang') && f.jianchu === '开' && '这天是开日，《星历考原》说不宜补墙、塞洞，只提醒',
    is('naquan maima') && ((id === 'naquan' && '巳辰卯寅丑子亥戌酉申未午'[m] === f.zhi) || '丑戌未辰'[m % 4] === f.zhi) && `这天是${'丑戌未辰'[m % 4] === f.zhi ? '月杀' : '月害'}日：《星历考原》说${id === 'naquan' ? '养狗' : '买牲口'}忌，只提醒`,
    is('zaizhong') && (ZHI[(m + 6) % 12] === f.zhi || '丑戌未辰'[m % 4] === f.zhi) && `这天是${ZHI[(m + 6) % 12] === f.zhi ? '死气' : '月杀'}日：《星历考原》说栽种忌，只提醒`,
    is('qiyue') && ('申酉'.includes(f.zhi) || '未申酉戌亥子丑寅卯辰巳午'[m] === f.zhi) && `这天是${'申酉'.includes(f.zhi) ? '五离' : '小耗'}日：《星历考原》说立契交易忌，只提醒`,
  ].filter((x): x is string => !!x);
}

/** 1.32.0（D-0028 补落）：婚嫁只提醒的几样（Q24 见 folk；Q59 不将日、Q63 日游神、Q74 第 1、11、12 条、Q75 送女客三相、Q76 小六壬与六轮兀、红沙、猖鬼、命嫌、河上翁杀、本命合）。 */
export function d28Hun(f: DayFacts, c: Couple): string[] {
  const lm = Math.abs(f.lunarMonth);
  const xlr = (lm + f.lunarDay - 2) % 6;
  const yangYear = '甲丙戊庚壬'.includes(f.yearGan);
  const G = ['申子辰', '巳酉丑', '寅午戌', '亥卯未'];
  const MX: Record<string, string> = { 子: '卯酉', 午: '卯酉', 卯: '子午', 酉: '子午', 寅: '巳亥', 申: '巳亥', 丑: '辰戌', 未: '辰戌' };
  const HS: Record<string, string> = { 亥子丑: '寅午戌', 寅卯辰: '巳酉丑', 巳午未: '申子辰', 申酉戌: '亥卯未' };
  const sides = ([['新娘', c.bride], ['新郎', c.groom]] as const).filter((x): x is readonly ['新娘' | '新郎', string] => !!x[1]);
  const hard = (z: string) => CHONG[z] === f.zhi || xingOf(z, f.zhi);
  return [
    bujiang(f) && '这天是不将日：《协纪辨方书》说宜嫁娶；哪天同时碰上月厌这类凶神，书里照样不用。这里只说明，不加分',
    JIAZI.indexOf(f.ganzhi) >= 29 && JIAZI.indexOf(f.ganzhi) <= 44 && '这天日游神在屋里（癸巳到戊申十六天）：有的书说这几天屋里不宜办喜事，只提醒',
    hongsha('jiaqu', f),
    (xlr === 3 || xlr === 5) && `这天按小六壬排是「${xlr === 3 ? '赤口' : '空亡'}」：《造命宗镜集》说嫁娶忌，《协纪辨方书》说没有根据，只提醒`,
    (yangYear ? [4, 0] : [1, 3]).includes(xlr) && '这天是「六轮兀日」：《造命宗镜集》说嫁娶忌，只提醒',
    CHANGGUI.includes(f.ganzhi) && '这天是《造命宗镜集》说的「猖鬼日」，书说百事不宜，别的书没这说法，只提醒',
    chong6(f.yearZhi, f.zhi) && (KE_GAN[f.gan] === f.yearGan || KE_GAN[f.yearGan] === f.gan) && '这天与今年太岁地支相冲、天干又相克（冲魁太岁）：《诹吉便览》说不宜用，只提醒',
    chong6(f.monthZhi, f.zhi) && (KE_GAN[f.gan] === f.monthGanzhi[0] || KE_GAN[f.monthGanzhi[0]] === f.gan) && '这天与本月月建相冲、天干又相克（冲魁月令）：《诹吉便览》说不宜用，只提醒',
    HENGTIAN_FD[f.monthNo - 1].includes(f.xiu) && '这天逢横天伏断（按月看值日星宿）：《禽星易见》说嫁娶忌；只此一书，只提醒',
    f.lunarDay === 1 && '横天朱雀（初一）：多部通书说忌，《选择求真》说不可靠，只附注',
    // 1.39.0（D-0034 第 2 条）：几部书都按新娘出生年的三合推（《玉匣记》注「原是女命本生年」，《诹吉便览》「今凡选择多以女命生年三合论」），不按今年太岁
    !!c.bride && `送亲的人：按新娘的生肖（属${ANIMAL[c.bride]}）算，属${[...G[(G.findIndex((g) => g.includes(c.bride!)) + 1) % 4]].map((z) => ANIMAL[z]).join('、')}的不去送亲，只提醒`,
    ...sides.flatMap(([w, z]) => [
      !hard(z) && MX[z]?.includes(f.zhi) && `这天是属${ANIMAL[z]}的${w}的「命嫌日」（《造命宗镜集》嫁娶歌诀），只提醒`,
      !hard(z) && HS[Object.keys(HS).find((k) => k.includes(z))!].includes(f.zhi) && `这天逢属${ANIMAL[z]}的${w}的「河上翁杀」，只《造命宗镜集》一书这样说，只提醒`,
      z === f.zhi && '辰午酉亥'.includes(z) && `这天是属${ANIMAL[z]}的${w}的「自刑」日：《奇门遁甲统宗》说最好别用，多数书不算刑，只提醒`,
      w === '新娘' && !hard(z) && (LIUHE_Z[z] === f.zhi || G.some((g) => g.includes(z) && g.includes(f.zhi) && z !== f.zhi)) && `这天和新娘的生肖${LIUHE_Z[z] === f.zhi ? '六合' : '三合'}：《造命宗镜集》说结婚就该挑和本命相合的日子，只提醒`,
    ]),
  ].filter((x): x is string => !!x);
}
const LIUHE_Z: Record<string, string> = { 子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯', 辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午' };

/** 1.32.0（D-0028 Q72）：大殓（入殓）吉时另两书，只作资料：《中华择吉》、官修《协纪辨方书》卷三十五「入殓吉时」（「日出」「日入」照原书）。 */
const DALIAN_ZH: Record<string, string> = Object.fromEntries('甲子申酉 甲戌申酉 壬辰申酉 乙未申酉 乙酉申酉 甲寅申酉 乙卯申酉 丙寅子亥 壬寅子亥 乙巳子亥 丁巳子亥 癸未丑亥 己丑丑亥 辛卯丑亥 癸卯丑亥 己巳午申 己未午申 乙亥巳亥 甲申巳亥 壬申未申亥 癸酉申辰 乙丑卯辰 丁丑卯辰 丙午卯辰 庚午辰巳 戊寅辰巳 庚申辰巳 丙子卯辰 丙申卯辰 丙戌戌亥 庚子戌亥 庚寅寅丑申 丁酉寅卯辰 戊辰巳申 己卯巳申 庚辰巳申 甲午巳申 戊午巳申 戊戌巳申 己亥巳申 庚戌巳申 癸亥巳申 己酉巳申 丁未巳亥 丙辰巳亥 丁卯寅卯午 癸巳丑未 癸丑丑未 辛丑丑寅 壬戌丑寅 辛巳巳未 壬午巳未 辛亥巳未 丁亥巳未 戊子寅申 甲辰寅申 戊申寅申 辛酉寅申 辛未巳午未 壬子辰戌'.split(' ').map((s) => [s.slice(0, 2), s.slice(2)]));
const DALIAN_XJ: Record<string, string> = Object.fromEntries('甲子申酉 乙丑日出 丙寅亥子 丁卯寅卯午 戊辰巳申 己巳巳午申 庚午辰巳 辛未巳午丑未 壬申未申亥 癸酉辰申 甲戌日入 乙亥酉亥 丙子日出 丁丑寅卯 戊寅辰巳 己卯巳申 庚辰巳申 辛巳巳未丑 壬午巳未 癸未丑未 甲申酉亥 乙酉申酉 丙戌戌亥 丁亥巳未 戊子寅申 己丑丑未 庚寅丑申 辛卯丑未 壬辰日入 癸巳丑未 甲午巳未 乙未日入 丙申日出 丁酉寅卯辰 戊戌巳申 己亥巳申 庚子戌亥 辛丑丑寅 壬寅亥子 癸卯丑未 甲辰寅申 乙巳亥子 丙午寅卯 丁未亥子 戊申寅申 己酉巳申 庚戌巳申 辛亥巳未 壬子辰戌 癸丑丑未 甲寅寅申酉 乙卯申酉 丙辰巳亥 丁巳亥子 戊午巳申 己未午申 庚申辰巳 辛酉寅申 壬戌丑寅 癸亥巳申'.split(' ').map((s) => [s.slice(0, 2), s.slice(2)]));
/** 时辰照先后排，两部书写的先后不同也算同一说。 */
const byZhi = (s: string) => s.split('').sort((a, b) => ZHI.indexOf(a) - ZHI.indexOf(b));
/** 重丧、巳亥日化解用的四个字，按节气月（《剋择讲义》；docs/sources/data/B085-zeri-duanli.txt、B050-q89-jili.txt）。 */
const YUELING = ['六庚天刑', '六辛天庭', '六庚天刑', '六壬天牢', '六癸天狱', '六庚天刑', '六甲天福', '六乙天德', '六庚天刑', '六丙天威', '六丁天阴', '六庚天刑'];
const shiSay = (s: string) => (/^日[出入]$/.test(s) ? (s === '日入' ? '日落时' : '日出时') : `${byZhi(s).join('、')}时`);
/** 大寒后五日到立春前（岁官交承）：[头一天, 立春]。 */
const suiGuan = memo((y: number): [string, string] => { const t = Solar.fromYmd(y, 6, 1).getLunar().getJieQiTable(); const dh = t['大寒']; return [Solar.fromYmd(dh.getYear(), dh.getMonth(), dh.getDay()).next(5).toYmd(), t['立春'].toYmd()]; });
/** 1.32.0（D-0028 Q79、Q80、Q81 补落）：两说并列、补反方的说明（命中那天那件事才说；等级不变）。R-YXJ-1V0-012。 */
/** 《协纪》卷十「土王用事」所忌里点了名、各事规则里没列的：只说明，等级不变（官网第二十五轮盲审：砌墙、栽种推荐的那天在土王用事里，页面没提）。 */
export const TU_WANG: Partial<Record<EventId, string>> = { xiuzao: '修造动土', xiufang: '修造动土', xiuchu: '修造动土', kaitang: '动土', zhuqiang: '修墙', nibi: '修饰墙面', xiuqiao: '修路', chaiwu: '拆屋拆墙', zaizhong: '栽种', zaihua: '栽种' };
export function d28Say(id: EventId, f: DayFacts, ji: string[] = []): string[] {
  const m = f.monthNo - 1;
  const is = (ids: string) => ids.split(' ').includes(id);
  const [sui0, sui1] = suiGuan(Number(f.date.slice(0, 4))), sui = f.date >= sui0 && f.date < sui1;
  return [
    is('rulian') && ((a, b) => (a === b ? `大殓吉时：《中华择吉》《协纪辨方书》都说${a}（只作资料）` : `大殓吉时另有两种说法：《中华择吉》${a}；官修《协纪辨方书》${b}（只作资料）`))(shiSay(DALIAN_ZH[f.ganzhi]), shiSay(DALIAN_XJ[f.ganzhi])),
    is('anchuang') && '建平收'.includes(f.jianchu) && `这天是${f.jianchu}日：《选择求真》说安床只忌破日，别的几部书多说这天也忌`,
    is('anzao') && f.gan === '丙' && '丙日：「丙不修灶」原本说的是修灶，《选择求真》说和砌新灶无关；旧书说砌新灶也忌，所以算不宜',
    // 1.40.0（D-0035 F23 A，R-YXJ-2D0-005）：修厨房逢丙日，《玉匣记》修厨房篇虽列丙寅，彭祖百忌「丙不修灶」——要动灶台的留意（只提醒，同级排后）
    is('xiuchu') && f.gan === '丙' && '丙日：彭祖百忌说「丙不修灶」，修厨房要动到灶台的，介意的另挑一天，只提醒',
    is('banjia') && ('建平收'.includes(f.jianchu) || YUEYAN[m] === f.zhi) && `这天是${YUEYAN[m] === f.zhi ? '月厌日' : `${f.jianchu}日`}：《选择求真》也说入宅忌建、平、收日和月厌，和这里的判断一致`,
    is('xiuzao dongtu') && sui && '这天在「岁官交承」期间（大寒后第五天到立春前一天）：《选择求真》说这几天新旧岁神交接，修造动土可以不用太讲究，只提醒',
    is('pochou') && isSiFei(f) && '正四废日：多部书说不宜破土，《选择求真》说挖墓穴反而适合，所以算不宜',
    is('caiyi famu jiama caihua ranbu') && isHuoxing(f) && '这天是火星日（古书说容易起火）；《玉匣记》等书说忌，《选择求真》说火星不算凶日，只说明',
    is('qiuyi') && '巳辰卯寅丑子亥戌酉申未午'[m] === f.zhi && '月害日：《选择求真》说请医忌月害；看病照常去，只提醒',
    is('xiuzao') && f.jianchu === '建' && '这天是建日：《选择求真》说建日不宜修造，和这里的判断一致',
    is('shangren') && '辰卯寅丑子亥戌酉申未午巳'[m] === f.zhi && '六仪日：《选择求真》说适合上任，只提醒',
    is('dongtu kaigou chuanjing cangku zuoce andui shigu') && f.tuWang && !isTuWang(Solar.fromYmd(...(f.date.split('-').map(Number) as [number, number, number])).next(-1).toYmd()) && '土王用事第一天：有的书起算的日子会差一天',
    f.tuWang && TU_WANG[id] && `这天在「土王用事」期间（立春、立夏、立秋、立冬前约十八天）：《协纪辨方书》说忌${TU_WANG[id]}；别的日子要是一样好，就先挑别的，只说明`,
    is('titou titai') && f.lunarMonth === 1 && '正月里：民间有正月不剃头的说法，古书照样排了日子；介意的年前剪，或等二月二，只说明',
    ji.some((x) => /^天贼/.test(x)) && '天贼日各书排得不一样，《协纪辨方书》《星历考原》排在别的日子，只说明' /* 第九轮 F2：页顶也会列这句，不以「天贼日：」起头（plain 会说成「这天是天贼日」） */,
    is('gaizang') && '改葬：《地理辨正疏》说从凶地迁到吉地，要等旧坟恶气散尽，没法按年月算；这里仍按日子判，只说明',
    is('xietu') && [[6, 13], [20, 29], [36, 43], [50, 59]].some(([a, b]) => JIAZI.indexOf(f.ganzhi) > a && JIAZI.indexOf(f.ganzhi) < b) && '《造命宗镜集》说谢土宜庚午到丁丑、甲申到癸巳、庚子到丁未、甲寅到癸亥这四段（共三十六天），这天在段内；这里照《玉匣记》只取各段起讫的八天，只提醒',
  ].filter((x): x is string => !!x);
}
function judgeEvent(rule: EventRule, f: DayFacts, skip?: (name: string) => boolean): Judged {
  const reasons: string[] = [];
  const cautions: string[] = [];
  const ji: string[] = [];
  let top = false;
  if (rule.match) {
    const m = rule.match(f);
    if (m) {
      reasons.push(m.reason);
      top = m.top;
    } else ji.push(rule.miss ? rule.miss(f) : `${f.ganzhi}日不在《${rule.section}》之列`);
  } else {
    const list = rule.byMonth ? rule.byMonth[f.monthNo] : rule.list;
    if (list?.has(f.ganzhi)) reasons.push(`${f.ganzhi}日在《${rule.section}》之列`);
    else ji.push(`${f.ganzhi}日不在《${rule.section}》之列`);
  }
  for (const w of baishiJi(f)) if ((!w.name.startsWith('四') || rule.liJue) && !skip?.(w.name)) ji.push(w.name);
  if (rule.ji && rule.ji.includes(f.jianchu) && !/^.日，非《/.test(ji[0] ?? '') /* 上面已说「只取某某日」 */) ji.push(`${f.jianchu}日，${rule.section}所忌`);
  const extra = rule.extraJi?.(f);
  if (extra) ji.push(...[extra].flat());
  const star = jiuxing(f);
  if (rule.star && star.harms.some((h) => rule.star!.includes(h))) ji.push(`九星值${star.star}：${star.text}`);
  if (star.good) reasons.push(`九星值${star.star}，能解诸凶`);
  if (rule.yi && rule.yi.includes(f.jianchu)) {
    reasons.push(/（《/.test(rule.section) ? `${f.jianchu}日，《${rule.section}》所宜` : `${f.jianchu}日，正合所宜`); // 出别的书的写明书名，不说成《玉匣记》
    top = true;
  }
  const de = deShen(f);
  if (rule.wantDe && de.length) {
    reasons.push(`值${de.join('、')}`);
    top = true;
  }
  const hh = yxjHuangHei(f.jianchu);
  if (hh.label === '黑道') cautions.push('黑道日');
  if (rule.notes) cautions.push(...rule.notes(f));
  cautions.push(...d28Notes(rule.id, f), ...d28Tips(rule.id, f), ...xiangjiNote(rule.id, f, ji), ...d28Say(rule.id, f, ji));
  return { date: f.date, facts: f, level: ji.length ? '忌' : top || star.good ? '上吉' : '吉', reasons, cautions, ji };
}

// ---------------------------------------------------------------- 婚嫁

export const CHONG: Record<string, string> = { 子: '午', 丑: '未', 寅: '申', 卯: '酉', 辰: '戌', 巳: '亥', 午: '子', 未: '丑', 申: '寅', 酉: '卯', 戌: '辰', 亥: '巳' };
const CHUAN: Record<string, string> = { 子: '未', 未: '子', 丑: '午', 午: '丑', 寅: '巳', 巳: '寅', 卯: '辰', 辰: '卯', 申: '亥', 亥: '申', 酉: '戌', 戌: '酉' };
/** 女命行嫁月：大利、小利（媒人）、妨翁姑、妨父母、妨夫主、妨本身（节气月序）。 */
const MARRY_MONTHS: Record<string, Record<string, number[]>> = {
  子午: { 大利: [6, 12], 小利: [1, 7], 妨翁姑: [2, 8], 妨父母: [3, 9], 妨夫主: [4, 10], 妨本身: [5, 11] },
  丑未: { 大利: [5, 11], 小利: [4, 10], 妨翁姑: [3, 9], 妨父母: [2, 8], 妨夫主: [1, 7], 妨本身: [6, 12] },
  寅申: { 大利: [2, 8], 小利: [3, 9], 妨翁姑: [4, 10], 妨父母: [5, 11], 妨夫主: [6, 12], 妨本身: [1, 7] },
  卯酉: { 大利: [1, 7], 小利: [6, 12], 妨翁姑: [5, 11], 妨父母: [4, 10], 妨夫主: [3, 9], 妨本身: [2, 8] },
  辰戌: { 大利: [4, 10], 小利: [5, 11], 妨翁姑: [6, 12], 妨父母: [1, 7], 妨夫主: [2, 8], 妨本身: [3, 9] },
  巳亥: { 大利: [3, 9], 小利: [2, 8], 妨翁姑: [1, 7], 妨父母: [6, 12], 妨夫主: [5, 11], 妨本身: [4, 10] },
};
const step = (z: string, n: number) => ZHI[(ZHI.indexOf(z) + n + 120) % 12];
/** 本命三杀（申子辰命杀未……）、三刑（《剋择讲义》嫁娶便例要诀表，上册书页 78）、回头贡杀（辰戌丑未命忌三合全）。 */
export const SANSHA: Record<string, string> = { 申: '未', 子: '未', 辰: '未', 巳: '辰', 酉: '辰', 丑: '辰', 寅: '丑', 午: '丑', 戌: '丑', 亥: '戌', 卯: '戌', 未: '戌' };
const SANXING: Record<string, string> = { 子: '卯', 丑: '戌', 寅: '巳', 卯: '子', 辰: '辰', 巳: '申寅', 午: '午', 未: '戌', 申: '巳', 酉: '酉', 戌: '未', 亥: '亥' };
/** 这天刑某生肖（自刑不算，与 coupleChecks 同；1.25.0 订婚也看，D-0021 第 12 点）。 */
export const xingOf = (z: string, dayZhi: string) => z !== dayZhi && SANXING[z].includes(dayZhi);
export const HUITOU: Record<string, string> = { 丑: '寅午戌', 辰: '巳酉丑', 未: '申子辰', 戌: '亥卯未' };
/** 知道生肖的那几方（1.25.0，D-0021 第 23 点，F-44：可以只知道一方，另一方的检查不算）。 */
const sidesOf = <W extends string>(c: Couple, nv: W, nan: W) => ([[nv, c.bride], [nan, c.groom]] as [W, string | undefined][]).filter((x): x is [W, string] => !!x[1]);
/** 只知道一方时写在结论里的一句（两方都知道时为空）。 */
export function oneSideNote(c: Couple): string {
  if (c.bride && c.groom) return '';
  return c.groom
    ? `只按新郎（属${ANIMAL[c.groom]}）算：还不知道新娘的生肖，凡是看新娘生肖的讲究都没算；知道了填上，再看一次`
    : `只按新娘（属${ANIMAL[c.bride!]}）算：还不知道新郎的生肖，凡是看新郎生肖的讲究都没算；知道了填上，再看一次`;
}

/**
 * 新人与日子的配合（1.20.0，D-0018；创始人 2026-12-07「刑冲否决，忌年忌月降一等」）：
 * veto：当天地支冲或刑新郎、新娘的生肖（互刑；自刑不算）；minor：当年是婚凶年（与合婚同口径）、本月妨翁姑／父母／夫主／本身。
 * 文字直接写给用户看（白话）。
 */
/**
 * 1.40.0（D-0035 F01 组合 A，R-YXJ-2D0-001）：婚凶年、太岁冲新人、当天与新人六害不再降等，改为 tips（只提醒，同级排后）；
 * 冲、刑新人仍不选（封顶凶），行嫁忌月（对公婆、父母、新人不利）仍降一等。
 */
export function coupleChecks(f: DayFacts, c: Couple): { veto: string[]; minor: string[]; tips: string[] } {
  const veto: string[] = [];
  const minor: string[] = [];
  const tips: string[] = [];
  for (const [who, z] of sidesOf(c, '新娘', '新郎')) {
    if (CHONG[z] === f.zhi) veto.push(`这天冲${who}的生肖（属${ANIMAL[z]}），不宜`);
    else if (z !== f.zhi && SANXING[z].includes(f.zhi)) veto.push(`这天刑${who}的生肖（属${ANIMAL[z]}），不宜`);
  }
  // 婚凶年与推算「八字合婚」同一套（1.21.0，D-0019 第 6 条；src/domain/hehun.ts 的 avoidZ）：
  // 女方卯上起子逆数；男方生年支后第五位（《八字合婚》），又后第七位（《剋择讲义》，即《玉匣记》「太岁前五相」）。
  for (const y of hunXiongYears(c)) if (y.zhi === f.yearZhi) tips.push(`今年（${f.yearZhi}年）是属${ANIMAL[(y.who === '新娘' ? c.bride : c.groom)!]}的${y.who}${y.who === '新娘' ? '不宜出嫁' : '不宜娶亲'}的年份（合婚说的婚凶年${y.book ? `，${y.book}` : ''}），只提醒（等级不变）`);
  // 忌月：女命行嫁月，与合婚「适合出嫁的月份」同表（B080 jiaqu_yue，tests 逐格对照）；不知道新娘生肖不算
  const row = c.bride ? MARRY_MONTHS[Object.keys(MARRY_MONTHS).find((k) => k.includes(c.bride!))!] : {};
  const cls = Object.entries(row).find(([, ms]) => ms.includes(f.monthNo))?.[0] ?? '';
  const who: Record<string, string> = { 妨翁姑: '公婆', 妨父母: '新娘的父母', 妨夫主: '新郎', 妨本身: '新娘自己' };
  // 1.23.0（F-06，D-0020）：《玉匣记》「无翁姑或父母者不忌」——勾了「没有公婆在」「女方没有父母在」的，不因这两种月份降等
  const free = (cls === '妨翁姑' && c.noWengGu) || (cls === '妨父母' && c.noFumu);
  if (who[cls] && !free) minor.push(`这个月（节气月${MONTH_CN[f.monthNo]}月）对${who[cls]}不利，降一等`);
  // 1.21.0（D-0019 第 5 条）：当年太岁冲新人生肖（有生年干支也只看地支）；当天与新人生肖六害
  for (const [w, z] of sidesOf(c, '新娘', '新郎')) if (CHONG[z] === f.yearZhi) tips.push(`今年（${f.yearZhi}年）太岁冲${w}的生肖（属${ANIMAL[z]}，《选择求真》也这么说），只提醒（等级不变）`);
  for (const [w, z] of sidesOf(c, '新娘', '新郎')) if (CHUAN[z] === f.zhi) tips.push(`这天与${w}的生肖相害（${f.zhi}${z}六害，属${ANIMAL[z]}），只提醒（等级不变）`);
  return { veto, minor, tips };
}

const CHANGSHENG: Record<string, string> = { 申子辰: '申', 寅午戌: '寅', 巳酉丑: '巳', 亥卯未: '亥' };
const GUCHEN: Record<string, string> = { 亥子丑: '寅戌', 寅卯辰: '巳丑', 巳午未: '申辰', 申酉戌: '亥未' };
// 子午卯酉女的丑月本是利月，书说逢利月不忌，不列（候选 S2-10）
const JUEFANG: Record<string, string> = { 寅申巳亥: '申', 辰戌丑未: '卯' };
const grp = <T,>(t: Record<string, T>, z: string) => t[Object.keys(t).find((k) => k.includes(z))!];
/**
 * 婚嫁只提醒的旧俗讲究（1.31.0，D-0027 第 6 条；候选 S2-07～S2-10、S2-12）：杀翁杀姑日、白虎天狗吞胎年、孤辰寡宿、绝房杀月、破碎杀配与父灭子胎配。
 * 只要新娘生肖（配对两条要新娘生年干支与新郎生肖）。等级不变。
 */
export function hunFolk(f: DayFacts, c: Couple, monthClass = ''): string[] {
  const out: string[] = [];
  const b = c.bride!;
  const yz = [f.yearZhi, f.monthZhi, f.zhi];
  const shu = `属${ANIMAL[b]}的新娘`;
  const de = deShen(f).filter((d) => d === '天德' || d === '月德');
  // 杀翁＝女命前一位，杀姑＝其对冲（书页 189）；填了新娘生年的，六十女逐日判语已说，不重复
  if (!c.brideGz) {
    if (step(b, 1) === f.zhi && !c.noWengGu) out.push(`${f.zhi}日是${shu}的杀翁日：旧俗说新娘进门时公公稍避，${de.length ? `这天有${de.join('、')}，能化解，不用避` : '逢天德、月德就不用避'}，只提醒`);
    if (step(b, 7) === f.zhi && !c.noWengGu) out.push(`${f.zhi}日是${shu}的杀姑日：旧俗说新娘进门时婆婆稍避，${de.length ? `这天有${de.join('、')}，能化解，不用避` : '逢天德、月德就不用避'}，只提醒`);
  }
  // 白虎吞胎、天狗吞胎（书页 186）：女命三合起长生顺数到胎位，嫁年太岁起数第九位白虎、第十一位天狗落胎位
  const tai = step(grp(CHANGSHENG, b), 10);
  if (step(f.yearZhi, 8) === tai) out.push(`今年（${f.yearZhi}年）${shu}犯白虎吞胎：旧俗说宜取太阳、麒麟星到宫、三合六合拱照或贵人登天时制化（整年只提醒）`);
  if (step(f.yearZhi, 10) === tai) out.push(`今年（${f.yearZhi}年）${shu}犯天狗吞胎：旧俗说宜取太阳、麒麟星到宫、三合六合拱照或贵人登天时制化（整年只提醒）`);
  // 孤辰寡宿（书页 189）：年月日两字全大凶，缺一字则时辰勿取那一字；填了新娘生年的，六十女逐女已说（nvNotes），不重复
  const gg = c.brideGz ? [] : [...grp(GUCHEN, b)];
  const have = gg.filter((x) => yz.includes(x));
  if (gg.length && have.length === 2) out.push(`年月日${gg.join('、')}两字全，${shu}犯孤辰寡宿：书上说大凶，别的吉神也化解不了（只提醒）`);
  else if (gg.length && have.length === 1) out.push(`年月日已有${have[0]}，${shu}孤辰寡宿只差一字：时辰勿取${gg.find((x) => x !== have[0])}时（只提醒）`);
  // 绝房杀月（书页 184）：逢利月不忌
  if (grp(JUEFANG, b) && grp(JUEFANG, b) === f.monthZhi && monthClass !== '大利' && monthClass !== '小利') out.push(`这个月（${f.monthZhi}月）是${shu}的绝房杀月：书说逢利月不忌，或取食神有气（只提醒）`);
  // 破碎杀配、父灭子胎配（六十女表头，S2-12）：新娘生年与新郎生肖相配才说，属合婚，不看日子
  const w = c.brideGz && c.groom ? (NV60.women as unknown as { nv: string; pei?: string[] }[]).find((x) => x.nv === c.brideGz) : undefined;
  for (const p of w?.pei ?? []) {
    const m = /^(.+?)配：(.)(男|夫)，(.*)$/.exec(p);
    if (m && m[2] === c.groom) out.push(`合婚旧说：${c.brideGz}年生的新娘配属${ANIMAL[c.groom!]}的新郎犯「${m[1]}」，书说${m[4]}（不看日子，只提醒）`);
  }
  return out;
}

/** 当年是否犯女命禁行嫁年、男命禁婚年（1.21.0 起与合婚同口径，n3：属龙男方这里原说亥年、合婚说酉年）。 */
export function marriageYear(yearZhi: string, c: Couple): string[] {
  return hunXiongYears(c).filter((y) => y.zhi === yearZhi).map((y) =>
    y.who === '新娘' ? `女命禁行嫁年：${yearZhi}年忌属${ANIMAL[c.bride!]}的女方出闺` : `男命禁婚年：${yearZhi}年忌属${ANIMAL[c.groom!]}的男方娶亲${y.book ? `（${y.book}）` : ''}`);
}

type Nv = { nv: string; days: Record<string, { grade: string; items: string[] }>; ji: Record<string, string> };
/** 六十女：本日日支判语与年月日支「全」者（时辰另看）。 */
export function nvNotes(f: DayFacts, gz: string): string[] {
  const w = (NV60.women as Nv[]).find((x) => x.nv === gz);
  if (!w) return [];
  const out: string[] = [];
  const d = w.days[f.zhi];
  if (d && d.items.some((x) => x !== '逢清吉')) out.push(`《剋择讲义》六十女：${gz}女逢${f.zhi}日${d.grade === '凶' ? '凶' : d.grade === '半' ? '半吉' : '吉'}——${d.items.join('、')}（闽台通书口径，只作提醒）`);
  const yz = [f.yearZhi, f.monthZhi, f.zhi];
  for (const [name, v] of Object.entries(w.ji)) {
    const chars = [...v.split(' ')[0]];
    const have = chars.filter((x) => yz.includes(x));
    // 第八轮 R13-3：和上面那句一样是闽台通书口径、只提醒（收进「还有 N 条旧俗讲究」）
    if (have.length === chars.length) out.push(`《剋择讲义》六十女：年月日${chars.join('')}全，犯${gz}女${name}（${v.split(' ').slice(1).join(' ') || '全忌'}；闽台通书口径，只提醒）`);
    else if (have.length === chars.length - 1 && chars.length > 1) out.push(`《剋择讲义》六十女：年月日已有${have.join('')}，${gz}女${name}——时辰勿取${chars.find((x) => !yz.includes(x))}时（只提醒）`);
  }
  return out;
}

/** 六十女「时辰勿取」（1.23.0 C-07，D-0020）：年月日已有、只差一字就凑全的忌，缺的那一支作时辰就凑全了（与上面 nvNotes 的提醒同一条件）。 */
export function nvShiJi(f: Pick<DayFacts, 'yearZhi' | 'monthZhi' | 'zhi'>, gz: string): { zhi: string; name: string; have: string }[] {
  const w = (NV60.women as Nv[]).find((x) => x.nv === gz);
  const yz = [f.yearZhi, f.monthZhi, f.zhi];
  return Object.entries(w?.ji ?? {}).flatMap(([name, v]) => {
    const chars = [...v.split(' ')[0]];
    const miss = chars.filter((x) => !yz.includes(x));
    return chars.length > 1 && miss.length === 1 ? [{ zhi: miss[0], name, have: chars.filter((x) => x !== miss[0]).join('') }] : [];
  });
}

const GUIREN: Record<string, string> = { 甲: '丑未', 戊: '丑未', 庚: '丑未', 乙: '子申', 己: '子申', 丙: '亥酉', 丁: '亥酉', 壬: '卯巳', 癸: '卯巳', 辛: '寅午' };
const LU: Record<string, string> = { 甲: '寅', 乙: '卯', 丙: '巳', 戊: '巳', 丁: '午', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子' };
const REN: Record<string, string> = { 甲: '卯', 乙: '辰', 丙: '午', 戊: '午', 丁: '未', 己: '未', 庚: '酉', 辛: '戌', 壬: '子', 癸: '丑' };
const SANHE = ['申子辰', '巳酉丑', '寅午戌', '亥卯未'];
const MA: Record<string, string> = { 申子辰: '寅', 巳酉丑: '亥', 寅午戌: '申', 亥卯未: '巳' };
const WX = (g: string) => Math.floor(GAN.indexOf(g) / 2); // 木火土金水
const xunKong = (gz: string) => { const s = JIAZI.indexOf(gz) - (JIAZI.indexOf(gz) % 10); return ZHI[(s + 10) % 12] + ZHI[(s + 11) % 12]; };
/** 主命（《选择求真》卷二相主、卷六贵禄马空表）：天剋地冲、太岁冲命、本命羊刃、贵禄马落空。 */
function mingNotes(f: DayFacts, who: string, gz: string): string[] {
  const [g, z] = [gz[0], gz[1]];
  const out: string[] = [];
  if (CHONG[z] === f.zhi && (WX(f.gan) + 2) % 5 === WX(g)) out.push(`${f.ganzhi}日与${who}本命${gz}天剋地冲：《选择求真》称最凶`);
  // 第八轮 R13-2：太岁冲新人已在 coupleChecks 的提醒里说（1.40.0 起只提醒），这里不再另说一遍「太岁冲命最凶」
  // 1.30.0（ZHENGLI N6「按建议执行」）：《剋择讲义》箭刃是羊刃与其对冲两字，两字全见为犯，单见可化
  if (REN[g] === f.zhi) out.push(`${f.zhi}为${who}本命（${g}）羊刃：《选择求真》称四柱切忌多见；《剋择讲义》说箭刃（${REN[g]}、${CHONG[REN[g]]}）两字全见为犯，单见可化`);
  const kong = xunKong(f.ganzhi);
  if (f.gan === g && [...GUIREN[g]].some((x) => kong.includes(x))) out.push(`${f.ganzhi}日旬空落${who}本命贵人（贵空）：《选择求真》忌`);
  if (f.gan === g && kong.includes(LU[g])) out.push(`${f.ganzhi}日旬空落${who}本命禄（禄空）：《选择求真》忌`);
  const he = SANHE.find((x) => x.includes(z))!;
  if (he.includes(f.zhi) && kong.includes(MA[he])) out.push(`${f.ganzhi}日旬空落${who}本命驿马（马空，谓之折足）：《选择求真》忌`);
  return out;
}

export function judgeMarriage(f: DayFacts, c: Couple): Judged & { monthClass: string } {
  const reasons: string[] = [];
  const cautions: string[] = [];
  const ji: string[] = [];
  // 行嫁月、当梁、勾绞从女命查：不知道新娘生肖的不算（1.25.0 F-44）
  const bride = c.bride;
  const row = bride ? MARRY_MONTHS[Object.keys(MARRY_MONTHS).find((k) => k.includes(bride))!] : {};
  const monthClass = Object.entries(row).find(([, ms]) => ms.includes(f.monthNo))?.[0] ?? '';
  if (monthClass === '大利') reasons.push(`${MONTH_CN[f.monthNo]}月为属${ANIMAL[bride!]}女命行嫁大利月`);
  else if (monthClass === '小利') cautions.push(`${MONTH_CN[f.monthNo]}月为小利月（利媒人），可用而次之`);
  else if (monthClass === '妨夫主' || monthClass === '妨本身') ji.push(`${MONTH_CN[f.monthNo]}月${monthClass}`);
  else if (monthClass) cautions.push(`${MONTH_CN[f.monthNo]}月${monthClass}（无翁姑或父母者不忌）`);
  if (f.zhi === '亥') ji.push('彭祖百忌：亥不嫁娶，必主分张');
  for (const w of baishiJi(f)) ji.push(w.name);
  if (f.jianchu === '闭') ji.push('闭日，闭破不相当');
  // 女命行嫁忌日：当梁（平）、勾绞（收），从女命上起建。
  if (bride) {
    const dang = step(bride, 3);
    const gou = step(bride, 9);
    if (f.zhi === dang) ji.push(`女命当梁日（属${ANIMAL[bride]}忌${dang}日）`);
    if (f.zhi === gou) ji.push(`女命勾绞日（属${ANIMAL[bride]}忌${gou}日）`);
  }
  for (const [who, z] of sidesOf(c, '女方', '男方')) {
    if (CHONG[z] === f.zhi) ji.push(`${f.zhi}日冲${who}本命（属${ANIMAL[z]}）`);
    if (CHUAN[z] === f.zhi) ji.push(`${f.zhi}日与${who}本命相穿（六害）`);
  }
  // ZHENGLI R23（1.8.0）：闽台通书（《剋择讲义》）本命三杀、三刑、回头贡杀，只作提醒。
  const yz = [f.yearZhi, f.monthZhi, f.zhi];
  for (const [who, z] of sidesOf(c, '女方', '男方')) {
    // 1.31.0（D-0027 第 3 条）：嫁娶表三杀写「非真亦少用」，合看降一等（server/b050.ts b050Ming）；这里是《玉匣记》专项，只说一句
    if (SANSHA[z] === f.zhi) cautions.push(`${f.zhi}日为${who}本命（属${ANIMAL[z]}）三杀：《剋择讲义》说最好少用，合看降一等`);
    // 1.28.0（D-0024 第 19 点追加，照 D-0022 第 17 点）：自刑（辰午酉亥逢同支）不算，同 xingOf 与选日子刑破害一句
    if (xingOf(z, f.zhi)) cautions.push(`${f.zhi}日与${who}本命（属${ANIMAL[z]}）相刑：《剋择讲义》称有三合、六合、贵人可化`);
    else if (z === '戌' && f.zhi === '丑') cautions.push(`丑日：《剋择讲义》好几处写戌刑丑、未（一般只说戌刑未），${who}属狗，两种说法都有`);
    const hit = HUITOU[z];
    if (hit) {
      const have = [...hit].filter((x) => yz.includes(x));
      if (have.length === 3) cautions.push(`年月日三合${hit}全，犯${who}本命（属${ANIMAL[z]}）回头贡杀：《剋择讲义》说是大凶，化解不了，合看不宜`);
      else if (have.length === 2) cautions.push(`年月日已有${have.join('')}，${who}属${ANIMAL[z]}：时辰勿取${[...hit].find((x) => !yz.includes(x))}时（回头贡杀，《剋择讲义》）`);
    }
  }
  // ZHENGLI R25（1.8.0）：嫁娶周堂与俗忌，《剋择讲义》列为嫁娶忌，官修不忌；只作提醒。
  // 第五轮 F-71：写明值夫还是值妇——大月从夫顺数、小月从妇逆数（夫姑堂翁第灶妇厨，《协纪》卷三十五附录、《永吉通书》），只改提醒的说法
  if ([1, 7, 9, 15, 17, 23, 25].includes(f.lunarDay)) {
    const big = f.lunarMonthDays === 30;
    cautions.push(`农历${LUNAR_DAY[f.lunarDay]}周堂值${((f.lunarDay - 1) % 8 === 0) === big ? '夫' : '妇'}（${big ? '大' : '小'}月）：《剋择讲义》《永吉通书》忌嫁娶（官修已删周堂）`);
  }
  const m = f.monthNo - 1;
  const folk: [string, boolean][] = [
    ['月厌（妨翁，有翁则忌）', '戌酉申未午巳辰卯寅丑子亥'[m] === f.zhi],
    ['厌对（妨姑，有姑则忌）', '辰卯寅丑子亥戌酉申未午巳'[m] === f.zhi],
    ['披麻', '子酉午卯'[m % 4] === f.zhi],
    // 1.11.0（N7、N8）：《剋择讲义》《永吉通书》所列嫁娶俗忌，只作提醒。
    ['八节当日', ['立春', '春分', '立夏', '夏至', '立秋', '秋分', '立冬', '冬至'].includes(f.jieqi)],
    ['正天狗', (f.monthNo === 7 && f.zhi === '戌') || (f.monthNo === 11 && f.zhi === '寅')],
    ['横天朱雀（初一）', f.lunarDay === 1],
    ['天罡河魁', !!kuiGang(f)],
    // 1.31.0（候选 S2-02）：本书阳差、阴错两栏名目与《协纪》八个月互倒，日子相同，不分阴阳只说「阴阳差错」
    ['阴阳差错', YANGCUO[m] === f.ganzhi || YINCUO[m] === f.ganzhi],
    // 1.30.0（ZHENGLI N7「按建议执行」，R-YXJ-1T0-008；《剋择讲义》上册书页 182、237–245）：两样同日才犯的写成「与」
    ['人隔与翻弓同日', isRenge(f) && f.lunarDay % 4 === f.monthNo % 4],
    ['约绞与自缢同日', ['巳子未寅酉辰亥午丑申卯戌'[m], '亥午丑申卯戌巳子未寅酉辰'[m]].includes(f.zhi) && f.lunarDay % 12 === (f.monthNo + 6) % 12],
    // 1.31.0（D-0027 第 1 条，R-YXJ-1U0-001）：归忌、受死、红纱、正四废、人民离、真灭没、日月食照本书嫁娶忌例三级算进综合等级（server/b050.ts），这里不再重复提醒
  ];
  for (const [name, on] of folk) if (on) cautions.push(`${name.endsWith('日') || name.includes('同日') || name.includes('（') ? name : name + '日'}：《剋择讲义》列为嫁娶忌（官修不忌）`);
  // 可制的两样只提醒，不算俗忌（拦路虎「麟宿制或麟符贴轿」、咸池「正官正印或长生制」）
  if (f.lunarDay % 12 === (f.monthNo + 3) % 12) cautions.push('拦路虎日：《剋择讲义》说嫁娶忌，用麒麟宿值日或贴麒麟符可制（只提醒）');
  if ('卯子酉午'[m % 4] === f.zhi) cautions.push('咸池日：《剋择讲义》说嫁娶忌，四柱里有正官、正印或长生就能化解，要懂行的人看（只提醒）');
  // 1.27.0（D-0023 第 3、4 点）：往亡、气往亡《协纪》卷十明文忌嫁娶，合看降一等（server/zonghe.ts）
  if (WANGWANG[m] === f.zhi || isQiWang(f)) cautions.push(`${WANGWANG[m] === f.zhi ? '往亡' : '气往亡'}日：《协纪辨方书》《剋择讲义》均忌嫁娶；《玉匣记》不忌，合看降一等`);
  // ZHENGLI R37、R44（1.10.0，只提醒）：白虎入中宫日、麒麟凤凰日（《选择求真》卷四、卷七）。
  if (BAIHU_ZHONG.includes(f.ganzhi)) cautions.push(`${f.ganzhi}日白虎大杀入中宫：《选择求真》忌嫁娶鼓乐`);
  const season = Math.floor((f.monthNo - 1) / 3);
  if ('井尾牛壁'[season] === f.xiu) reasons.push(`麒麟日（${'春夏秋冬'[season]}${f.xiu}宿值日，时宪书吉神；俗说可制白虎天狗）`);
  if ('危昴胃毕'[season] === f.xiu) reasons.push(`凤凰日（${'春夏秋冬'[season]}${f.xiu}宿值日，时宪书吉神；俗说可制朱雀）`);
  // ZHENGLI R36、R46（1.10.0，只提醒）：填了生年干支才看。
  if (c.brideGz) cautions.push(...nvNotes(f, c.brideGz));
  for (const [who, gz] of [['女方', c.brideGz], ['男方', c.groomGz]] as const) if (gz) cautions.push(...mingNotes(f, who, gz));
  // 1.31.0（D-0027 第 6 条，R-YXJ-1U0-006）：只要新娘生肖就能算的几条旧俗讲究，只提醒（《剋择讲义》嫁娶碎金赋与六十女，书页 184–189）
  if (bride) cautions.push(...hunFolk(f, c, monthClass));
  // 1.31.0（候选 S1-18）：男厄年、女产年书说三德、三奇、贵人可化——这天值天德、月德的说一句，等级仍降一等
  const de2 = deShen(f).filter((d) => d === '天德' || d === '月德');
  if (de2.length && hunXiongYears(c).some((y) => y.zhi === f.yearZhi)) cautions.push(`今年是新人的婚凶年（男厄、女产年）：《剋择讲义》说逢三德、三奇、贵人登天门可化，这天值${de2.join('、')}（只说明）`);
  // 1.40.0（D-0035 F01 组合 A）：婚凶年、太岁冲新人、当天六害只提醒（同级排后），放进判语，选日子「留意」、日课单同一句
  cautions.push(...coupleChecks(f, c).tips);
  // ZHENGLI R24（1.8.0）：大利月出《玉匣记》，官修已删，只作说明。
  if (bride) cautions.push('女命行嫁大利月出《玉匣记》；官修《协纪辨方书》与胡晖《选择求真》（引乾隆钦天监奏）以大利月、周堂为不经，已删');
  const star = jiuxing(f);
  if (!star.good) ji.push(`九星值${star.star}：${star.text}`);
  else reasons.push(`九星值${star.star}，能解诸凶`);
  const de = deShen(f);
  if (de.length) reasons.push(`值${de.join('、')}（凡嫁娶宜用）`);
  if (f.jianchu === '收') reasons.push('收日：收嫁娶');
  const x = XIU[f.xiu];
  if (x?.luck === '凶') cautions.push(XIU_HUN.includes(f.xiu) ? `${x.name}值日，宿歌于婚姻不利` : `这天值日的星宿是${x.name}，老说法不吉，只提醒`);
  if (yxjHuangHei(f.jianchu).label === '黑道') cautions.push('黑道日：命新人穿黄鞋，解之大吉');
  cautions.push(...d28Hun(f, c)); // 1.32.0（D-0028 补落）
  if (oneSideNote(c)) cautions.unshift(oneSideNote(c));
  return { date: f.date, facts: f, level: ji.length ? '忌' : monthClass === '大利' ? '上吉' : '吉', reasons, cautions, ji, monthClass };
}

// ---------------------------------------------------------------- 对外


/** f：可传入改过的历法事实（1.23.0 O-01：交节前按旧月重判）；不传按当天。 */
/** skip：不算的百事忌（1.27.0：综合评级里月忌日对《协纪》卷十所宜十事、杨公忌对日常小事不算忌，server/zonghe.ts）；专项判语不传。 */
export function judge(id: EventId, date: string, couple?: Couple, f: DayFacts = dayFacts(date), skip?: (name: string) => boolean): Judged {
  if (id === 'jiaqu') {
    if (!couple?.bride && !couple?.groom) throw new Error('婚嫁择日需要新人的生肖（至少一方）');
    return judgeMarriage(f, couple);
  }
  if (id === 'qifu') {
    const q = qifu(f);
    const ji = q.verdict === '凶' ? [q.quote] : [];
    return { date, facts: f, level: q.verdict === '大吉' ? '上吉' : q.verdict === '凶' || q.verdict === '未载' ? '忌' : '吉', reasons: q.verdict === '凶' ? [] : [q.quote], cautions: d28Tips('qifu', f), ji };
  }
  return judgeEvent(EVENTS.find((e) => e.id === id)!, f, skip);
}

/** 从某日起往后找吉日（不含忌日）。 */
export function goodDays(id: EventId, from: string, days: number, couple?: Couple): Judged[] {
  const [y, m, d] = from.split('-').map(Number);
  const out: Judged[] = [];
  let s = Solar.fromYmd(y, m, d);
  for (let i = 0; i < days; i++) {
    const date = `${s.getYear()}-${pad(s.getMonth())}-${pad(s.getDay())}`;
    const j = judge(id, date, couple);
    if (j.level !== '忌') out.push(j);
    s = s.next(1);
  }
  return out;
}

// ---------------------------------------------------------------- 「今日」资料（1.10.0，不判吉凶）

const ZIBAI = ['一白', '二黑', '三碧', '四绿', '五黄', '六白', '七赤', '八白', '九紫'];
/** 年家紫白（《永宁通书》年白九宫表）：上元 1864 甲子一白、中元 1924 四绿、下元 1984 七赤，逐年逆行；以立春换年。 */
export function nianZibai(year: number): { star: string; yuan: string } {
  const m = (a: number, n: number) => ((a % n) + n) % n;
  const n = year - 1864;
  const yuan = m(Math.floor(n / 60), 3);
  return { star: ZIBAI[m([0, 3, 6][yuan] - m(n, 60), 9)], yuan: '上中下'[yuan] + '元' };
}
const jiaziNear = (d: string) => {
  const [y, m, dd] = d.split('-').map(Number);
  const s = Solar.fromYmd(y, m, dd);
  const k = JIAZI.indexOf(s.getLunar().getDayInGanZhi());
  return s.next(k <= 30 ? -k : 60 - k);
};
/**
 * ZHENGLI R43：日家三元紫白（《选择求真》卷七）。冬至前后甲子起阳遁：上元一白、中元七赤、下元四绿，各六十日顺行；
 * 夏至前后甲子起阴遁：上元九紫、中元三碧、下元六白，逆行。shortcut: 两至间多出的日子按三元循环续排，书未载置闰法；如需改用他书闰法再改。
 */
export function riZibai(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const day = Solar.fromYmd(y, m, d);
  const starts: { s: typeof day; yang: boolean }[] = [];
  for (const yy of [y - 1, y]) {
    const t = Solar.fromYmd(yy, 6, 1).getLunar().getJieQiTable();
    starts.push({ s: jiaziNear(t['冬至'].toYmd()), yang: true }, { s: jiaziNear(t['夏至'].toYmd()), yang: false }, { s: jiaziNear(t['DONG_ZHI'].toYmd()), yang: true });
  }
  const cur = starts.filter((x) => day.subtract(x.s) >= 0).sort((a, b) => day.subtract(a.s) - day.subtract(b.s))[0];
  const n = day.subtract(cur.s);
  const yuan = Math.floor(n / 60) % 3;
  const first = (cur.yang ? [1, 7, 4] : [9, 3, 6])[yuan] - 1;
  const idx = n % 60;
  const star = cur.yang ? (first + idx) % 9 : (((first - idx) % 9) + 9) % 9;
  return `${ZIBAI[star]}（${cur.yang ? '阳遁' : '阴遁'}${'上中下'[yuan]}元）`;
}

const ZHI_WX: Record<string, number> = { 寅: 0, 卯: 0, 巳: 1, 午: 1, 辰: 2, 戌: 2, 丑: 2, 未: 2, 申: 3, 酉: 3, 亥: 4, 子: 4 };
/** ZHENGLI R45：用日旺相休囚（《选择求真》卷二用日法：日干与月令）。 */
export function wangXiang(f: DayFacts): string {
  const m = ZHI_WX[f.monthZhi];
  const g = WX(f.gan);
  const st = g === m ? '旺' : (m + 1) % 5 === g ? '相' : (g + 1) % 5 === m ? '休' : (g + 2) % 5 === m ? '囚' : '死';
  const lu = LU[f.gan] === f.monthZhi ? '，得令又得禄，胡晖称最吉' : '';
  return `${f.gan}日${st}于${f.monthZhi}月${lu}`;
}

/** 今日宜忌一览。同一天只算一次（月历一格要用两三遍）；取用的地方只读不改。 */
const TODAY_MEMO = new Map<string, ReturnType<typeof todayOf>>();
export function today(date: string) {
  let t = TODAY_MEMO.get(date);
  if (!t) {
    if (TODAY_MEMO.size >= 100) TODAY_MEMO.clear();
    TODAY_MEMO.set(date, (t = todayOf(date)));
  }
  return t;
}
function todayOf(date: string) {
  const f = dayFacts(date);
  const results = EVENTS.map((e) => ({ id: e.id, label: e.label, j: judgeEvent(e, f) }));
  const q = qifu(f);
  return {
    facts: f,
    huangHei: yxjHuangHei(f.jianchu),
    dao: dayHuangHei(f),
    xiu: XIU[f.xiu],
    jiuxing: jiuxing(f),
    pengzu: pengzu(f),
    de: deShen(f),
    warnings: baishiJi(f),
    qifu: q,
    zibai: riZibai(date),
    wangxiang: wangXiang(f),
    all: results,
    yi: results.filter((r) => r.j.level !== '忌'),
    ji: results.filter((r) => r.j.level === '忌' && r.j.ji.some((x) => !x.includes('不在《'))),
  };
}
