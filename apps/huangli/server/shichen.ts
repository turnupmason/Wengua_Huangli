/**
 * 时辰诸书合看（规则集 1.18.0；决策 docs/decisions/0014-shichen-heikan.md；ZHENGLI 第十五节，创始人 2026-12-07 对 H1–H8「按建议执行」；
 * 规则记录 docs/rules/R-YXJ-1H0-001.md）。「今日」与「选日子」共用这一张十二时辰盘：个别时辰不改日级，常用时段无可用时辰时由 almanac.ts 限定日级。
 * 参考实现：docs/sources/scripts/shichen-heikan/est.py（2026-12 估算 S1），冲太岁按 H3 改为「大事凶、其余提醒」，五不遇按 H4 一律时干克日干。
 *
 * 四家各表态一次（H1，同源的书合为一家）：
 *  ① 协纪系（协纪、诹吉、永吉；以《协纪》卷七为准）：黄道无凶神为宜；黄道有凶神不表态；黑道有吉神无凶神不表态，其余为忌。
 *  ② 臞仙系（《选择》所录臞仙「天运星煞直时傍图」）：黄道为宜（司命只管白天）；有时破、时害、天罡、河魁、五不遇不表态；黑道同①。
 *  司命黄道只管白天（D-0021 第 18 点，R-YXJ-1O0-002）：酉时到丑时入夜不算黄道，四家都按黑道定级。
 *  ③ 鳌头系（《鳌头通书》卷七「时用集宜」）：时破、五不遇为忌；黄道或有贵人、禄、福德等吉神，又无刑害为宜；都没有为忌。
 *     五符、九仙（协纪已删）不算；时建不作凶（H5）。
 *  ④ 用时法（《造命宗镜集》、协纪卷三十四、《选择求真》）：时破、时冲月建（大事又加时冲太岁）为忌；有凶无吉为忌；有吉无凶为宜。
 *  选了事时，《选择》择时断例按本事再表态一次：本事所忌为忌，所宜为宜（截路、旬空只对所忌的事；孤辰寡宿只对婚嫁）。
 * 分等（H2）：三家以上说宜、无说忌＝大吉；有宜无忌＝吉；宜多于忌＝次吉；都不表态＝平；三家以上说忌、无说宜＝大凶；其余＝凶。
 * 贵登天门（H6）：定大吉；同犯时破、五不遇（大事又加冲太岁）改次吉，两说并列。
 * 时冲月建封顶凶，贵登天门同犯也一样，时冲月建优先（D-0021 第 3 点，R-YXJ-1O0-002）；时冲太岁对大事封顶凶，其余只提醒（H3）。
 * 「我家」（H7）：冲本命、冲坐向、婚嫁与安床女命埋儿时封顶凶；六合三合、禄贵到时、合解冲、通关、化泄升一等（只从平、次吉、吉升）。
 *   shortcut: 真太阳到向（《铅弹子》书页 428–433）没做：二十四山中干维十二山落在两时辰之间，「夏」「冬」昼夜分用坐向的界限书中未定，宿度生克另需分金；待创始人定口径再加。
 * 参考项只列不计（H8）：乌兔太阳太阴时、时禽、时家紫白；四大吉时只在说明里标出。
 *   shortcut: 二遁八门方位没列，要另收《诹吉便览》二遁 720 格（B066-erdun，约 300KB）；需要时再复制数据。
 * 数据都是 docs/sources/data/ 的副本（tests/today-extra.test.ts、tests/shichen.test.ts 校验逐字节一致）。
 */
import { clockGap } from '../src/domain/hourSay';
import { Solar } from 'lunar-javascript';
import XIEJI from './data/B007-p269-305.json';
import AOTOU7 from './data/B013-v7-shijia.json';
import QIN from './data/B043-qinxing.json';
import NV60 from './data/B050-60nv.json';
import QUXIAN_FANG from './data/B079-fangshen.json';
import ZHISHI_RAW from './data/B085-zhishi-720.jsonl';
import { DALIAN, XIU, dayFacts, jieInHours, nvShiJi } from './yuxiaji';
import { SHAN_ZHI, classOf, tiangangHour, xzHours, zaoZangHour, type XzHour } from './xiangzhu';
import { b050Hour } from './b050';
import { beforeJieOf } from './zonghe';
import { DAO_ALIAS, DAO_YI, SHEN } from './today-explain';
import { evFlawed, jieSpan, jieTag } from '../src/domain/hourSay';
import type { Couple, EventId, Zhu, ZiliaoHour, ZiliaoSection } from '../src/domain/almanacShared';

const GAN = '甲乙丙丁戊己庚辛壬癸';
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const JIAZI = Array.from({ length: 60 }, (_, i) => GAN[i % 10] + ZHI[i % 12]);
const mod = (a: number, n: number) => ((a % n) + n) % n;
const GUA_FANG: Record<string, string> = { 艮: '东北', 乾: '西北', 坤: '西南', 离: '正南', 巽: '东南' };
const ZIBAI = ['一白', '二黑', '三碧', '四绿', '五黄', '六白', '七赤', '八白', '九紫'];
const XIU28 = '角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸';

type Verdict = ZiliaoHour['verdict'];
const TIERS: Verdict[] = ['大吉', '吉', '次吉', '平', '凶', '大凶'];
const atMost = (v: Verdict, cap: Verdict) => TIERS[Math.max(TIERS.indexOf(v), TIERS.indexOf(cap))];

/** 大事（H3：时冲太岁对这些事算凶）：婚嫁、订婚、动土修造各工序、安葬、入宅、安床、开业、上任。 */
export const BIG_EVENTS = new Set<EventId>(['jiaqu', 'dinghun', 'dongtu', 'xiuzao', 'shangliang', 'gaiwu', 'pingji', 'zhuqiang', 'jiama', 'dingsang', 'shuzhu', 'anmen', 'anzang', 'banjia', 'anchuang', 'kaiye', 'shangren']);
/** 1.23.0（B-07，D-0020）：只有在房子（店、坟）里办的事才按朝向排时辰——营造各工序与安门（山重）、葬事（坟）、搬家入宅、安床、安灶、开业、签约（店门）。 */
const HOUSE_HOUR = new Set<EventId>(['banjia', 'anchuang', 'anzao', 'kaiye', 'qiyue']);
export const houseHour = (e: EventId) => HOUSE_HOUR.has(e) || classOf(e) === '山重' || classOf(e) === '葬事';
/** 地支六害（婚嫁时辰与新人生肖相害降一等，1.23.0 C-08）。 */
const LIUHAI: Record<string, string> = { 子: '未', 未: '子', 丑: '午', 午: '丑', 寅: '巳', 巳: '寅', 卯: '辰', 辰: '卯', 申: '亥', 亥: '申', 酉: '戌', 戌: '酉' };
const SHU = (z: string) => `属${'鼠牛虎兔龙蛇马羊猴鸡狗猪'[ZHI.indexOf(z)]}`;

type Table = { cols: string[]; rows: Record<string, string[]> };
const X = XIEJI as unknown as Record<string, Table & Record<string, unknown>>;
const TIANMEN_TABLE = X['贵登天门时_表'] as unknown as { rows: Record<string, [string, string][]> };

/** 协纪总表与推法不合的两格（B007 整理时已放大复核，存疑 p287），照录并注明。 */
/** 天辅时（《造命宗镜集》）：甲己日巳、乙庚日申、丙辛日午、丁壬日辰、戊癸日寅。 */
const TIANFU = '巳申午辰寅';
const TIANMEN_DOUBT: Record<string, string> = {
  小满申将丙: '本格协纪总表夕作「戌」，实为阳贵所得之时，疑误（存疑 p287）；这里按协纪本书的图与推法，夜里阴贵所得申时在白天，不取。',
  小雪寅将甲: '本格协纪总表夕作「亥」，协纪本书甲阴图与推法均为「子」，疑表误（存疑 p287）；这里按图取子时。',
};
/** 上面两格按协纪本书的图校正后的［白天，夜里］。 */
const TIANMEN_FIX: Record<string, [string, string]> = { 小满申将丙: ['', ''], 小雪寅将甲: ['午', '子'] };

type ZhishiRow = { day: string; hour: string; dao: string; dao_type: string; items: string[]; note: string };
const ZHISHI = new Map<string, ZhishiRow>();
for (const line of (ZHISHI_RAW as string).split('\n')) {
  if (!line.trim()) continue;
  const r = JSON.parse(line) as ZhishiRow;
  ZHISHI.set(r.day + r.hour, r);
}

type AoCell = { 吉: string[]; 凶: string[] };
type AoDay = { day: string; hours: Record<string, AoCell>; shijia_baixing: Record<string, number> };
const AO = new Map<string, AoCell>();
/** 1.32.0（D-0028 Q58 第 3 条）：卷七时用集宜 3 格印误，判时照校正（数据照录原字不改）：壬戌日寅时「司空黄道」应作司命；乙丑日未时、庚子日午时冲日而漏印「時破」。 */
const AO_JIAO: Record<string, (c: AoCell) => AoCell> = {
  壬戌寅: (c) => ({ ...c, 吉: c.吉.map((n) => (n === '司空黃道' ? '司命黃道' : n)) }),
  乙丑未: (c) => ({ ...c, 凶: [...c.凶, '時破'] }),
  庚子午: (c) => ({ ...c, 凶: [...c.凶, '時破'] }),
};
const AO_BAI = new Map<string, Record<string, number>>();
for (const d of (AOTOU7 as unknown as { sixty_day_hour_table: { days: AoDay[] } }).sixty_day_hour_table.days) {
  for (const [gz, c] of Object.entries(d.hours)) AO.set(d.day + gz[1], AO_JIAO[d.day + gz[1]]?.(c) ?? c);
  AO_BAI.set(d.day, d.shijia_baixing);
}

/** 《剋择讲义》六十女逐女：埋儿时（「犯埋儿杀大凶，俗忌勿用」）。 */
const MAIER = new Map<string, string>();
for (const w of (NV60 as unknown as { women: { nv: string; shi: string[] }[] }).women)
  for (const s of w.shi) {
    const m = /^[●◐](.)时：犯埋儿杀大凶，俗忌勿用/.exec(s);
    if (m) MAIER.set(w.nv, m[1]);
  }
export const maierOf = (nv: string) => MAIER.get(nv);
/** 六十女时辰栏里书标「◐」（可制）的三杀时、红艳时（1.31.0，D-0027 第 6 条，R-YXJ-1U0-006）：只提醒，不改时辰等级。 */
const NV_SHI_NOTE = new Map<string, { zhi: string; what: string; how: string }[]>();
for (const w of (NV60 as unknown as { women: { nv: string; shi: string[] }[] }).women)
  NV_SHI_NOTE.set(w.nv, w.shi.flatMap((x) => {
    const m = /^◐(.)时：(犯三杀|犯红艳)，?(.*)$/.exec(x);
    return m ? [{ zhi: m[1], what: m[2], how: m[3] }] : [];
  }));

// ---------------------------------------------------------------- 推法（用时法、五不遇）

const LIUHE: Record<string, string> = { 子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯', 辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午' };
const SANHE = ['申子辰', '亥卯未', '寅午戌', '巳酉丑'];
const LU: Record<string, string> = { 甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子' };
const GUI: Record<string, string> = { 甲: '丑未', 戊: '丑未', 庚: '丑未', 乙: '子申', 己: '子申', 丙: '亥酉', 丁: '亥酉', 壬: '卯巳', 癸: '卯巳', 辛: '午寅' };
const MA: Record<string, string> = { 申: '寅', 子: '寅', 辰: '寅', 寅: '申', 午: '申', 戌: '申', 巳: '亥', 酉: '亥', 丑: '亥', 亥: '巳', 卯: '巳', 未: '巳' };
const XING: Record<string, string> = Object.fromEntries([...ZHI].map((z, i) => [z, '卯戌巳子辰申午丑寅酉未亥'[i]]));
const WX = Object.fromEntries([...GAN].map((g, i) => [g, '木木火火土土金金水水'[i]]));
const KE: Record<string, string> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const chong = (a: string, b: string) => (ZHI.indexOf(a) + 6) % 12 === ZHI.indexOf(b);
/** 五鼠遁：日干起子时的时干。 */
export const hourGan = (dayGan: string, i: number) => GAN[(GAN.indexOf('甲丙戊庚壬'[GAN.indexOf(dayGan) % 5]) + i) % 10];
/** 五不遇（H4）：时干克日干，阳克阳、阴克阴。 */
export const wubuyu = (dayGan: string, i: number) => {
  const hg = hourGan(dayGan, i);
  return KE[WX[hg]] === WX[dayGan] && GAN.indexOf(hg) % 2 === GAN.indexOf(dayGan) % 2;
};
const xunKongOf = (gz: string) => {
  const i = mod(ZHI.indexOf(gz[1]) - GAN.indexOf(gz[0]), 12);
  return ZHI[(i + 10) % 12] + ZHI[(i + 11) % 12];
};

// ---------------------------------------------------------------- 各家用到的神名

const HUANG = ['青龙', '明堂', '金匮', '天德', '玉堂', '司命'];
const daoName = (s: string) => s.replace(/\(.*\)|[黄黑]道$/g, '').replace('玄', '元');
/** 鳌头原书繁体：黄黑道名（宝光即天德）。 */
const AO_DAO = /^(?:黑道)?(青龍|明堂|天刑|朱雀|金櫃|天德|白虎|玉堂|天牢|玄武|司命|勾陳)(?:[黃黑]道)?$/;
const AO_HUANG = new Set(['青龍', '明堂', '金櫃', '天德', '玉堂', '司命']);
const aoDao = (c: AoCell) => {
  for (const n of [...c.吉, ...c.凶]) {
    if (n === '寶光') return '天德';
    const m = AO_DAO.exec(n);
    if (m) return m[1];
  }
  return '';
};
/** 鳌头择时总则所取吉神：贵人、禄、福德等（显示名；天乙、禄协纪已列，不重复显示）。 */
const AO_JI: Record<string, string> = {
  天乙貴人: '', 天乙: '', 天乙貴: '', 八祿: '', 天官貴人: '天官贵人', 天官: '天官贵人', 福星貴人: '福星贵人', 福星: '福星贵人',
  唐符: '唐符', 國印: '国印', 福德: '福德', 日仙: '日仙', 月仙: '月仙', 太陽: '太阳星', 貴人: '贵人星',
};
/** 吉凶神的白话（臞仙、鳌头、用时法多出协纪的部分）。 */
const DESC: Record<string, string> = {
  天官贵人: '天官贵人到时，宜求官办事',
  福星贵人: '福星贵人到时',
  驿马: '驿马到时，利出行走动',
  三合: '与日支三合',
  // 1.38.0 第 11 条：「虽有吉星也宜回避」是《臞仙》讲日子的话，不挂在时辰上；时辰照《鳌头》（见下「两说」）
  天罡: '天罡：凶神',
  河魁: '河魁：凶神',
  旬中空亡: '旬中空亡：作次凶',
  司命夜: '司命只管白天，酉时到丑时入夜不算黄道，按黑道定级',
};
const FAMILY = ['《协纪》', '《臞仙》', '《鳌头》', '《宗镜》'] as const;
const EVENT_BOOK = '《选择》';

// ---------------------------------------------------------------- 按事（《选择》卷四「择时断例」）

const LU_CHUXING = new Set<EventId>(['chuxing', 'xingfan']);
const XUNKONG_JI = new Set<EventId>(['shangren', 'shoufeng', 'jiaqu', 'chuxing', 'xingfan', 'xiuzao', 'banjia', 'dongtu', 'shangliang', 'gaiwu', 'shuzhu', 'dingsang', 'pingji', 'zhuqiang', 'jiama', 'suxiang', 'kaiguang']);
const JIELU_BUJI = new Set<EventId>(['xingchuan', 'xiuzao', 'dongtu', 'shangliang', 'gaiwu', 'shuzhu', 'dingsang', 'pingji', 'zhuqiang', 'jiama', 'anzang', 'pochou']);
const QIZAO_ANZANG = new Set<EventId>(['xiuzao', 'dongtu', 'shangliang', 'gaiwu', 'shuzhu', 'dingsang', 'pingji', 'zhuqiang', 'jiama', 'anzang', 'pochou']);
const GUGUA = new Set<EventId>(['jiaqu', 'dinghun']);
/**
 * 时家孤辰寡宿录入缺格补录（1.26.0，D-0022 第 49 点，R-YXJ-1P0-008）：两书逐日都按「甲子日孤戌寡辰、逐日顺移一位」排，
 * 下列几格原书印本漏列（已对原页），按本书推法补，并与另一书互证（《选择》癸卯日丑孤未寡有，《鳌头》辛未日巳孤、甲辰日寅孤申寡有）。
 */
const GUGUA_BU: Record<string, Set<string>> = {
  '《鳌头》': new Set(['癸卯丑孤辰', '癸卯未寡宿']),
  '《臞仙》': new Set(['辛未巳孤辰', '甲戌申孤辰', '丁丑亥孤辰', '庚辰申寡宿', '辛卯未寡宿', '辛丑巳寡宿', '甲辰寅孤辰', '甲辰申寡宿', '丁未亥寡宿']),
};
/** 个人小事（1.26.0，D-0022 第 21 点）：考试、看病、理发、入学、学手艺，时辰只按为谁办的那一人算，不避家里另一人的冲。 */
const PERSONAL = new Set<EventId>(['kaoshi', 'qiuyi', 'titou', 'ruxue', 'xueyi']);
/** 地支相破（子酉、丑辰、寅亥、卯午、巳申、未戌）。 */
const PO: Record<string, string> = { 子: '酉', 酉: '子', 丑: '辰', 辰: '丑', 寅: '亥', 亥: '寅', 卯: '午', 午: '卯', 巳: '申', 申: '巳', 未: '戌', 戌: '未' };
/** 择时断例里点名某事宜忌的黄黑道。 */
const DAO_EVENT: { dao: string; ids: EventId[]; ji: boolean; text: string }[] = [
  { dao: '青龙', ids: ['chuxing', 'xingfan'], ji: true, text: '青龙时利有攸往（《选择》择时断例）' },
  { dao: '天德', ids: ['chuxing', 'xingfan'], ji: true, text: '天德时出行吉（《选择》择时断例）' },
  { dao: '明堂', ids: ['shangren', 'shoufeng', 'chuxing'], ji: true, text: '明堂时利见大人、利有攸往（《选择》择时断例）' },
  { dao: '金匮', ids: ['jiaqu'], ji: true, text: '金匮时宜嫁娶（《选择》择时断例）' },
  { dao: '玉堂', ids: ['anzang', 'shangren', 'shoufeng', 'shangshu'], ji: true, text: '玉堂时宜安葬、文书喜庆、见大人（《选择》择时断例）' },
  { dao: '玉堂', ids: ['anzao', 'xiuchu'], ji: false, text: '玉堂时不利泥灶（《选择》择时断例；《鳌头》也说玉堂不宜作灶）' },
  { dao: '白虎', ids: ['qifu', 'jizao'], ji: true, text: '白虎时宜祭祀（《选择》择时断例）' },
  { dao: '勾陈', ids: [...QIZAO_ANZANG], ji: false, text: '勾陈时起造安葬犯之尤凶（《选择》择时断例）' },
];

// ---------------------------------------------------------------- 主体

// 2026-12-17：钟点全站一种写法「7–9 点」（原来选日子「07–09点」、日课单「7–9点」、推算「7–9 点」三种）
const rangeOf = (i: number) => `${mod(2 * i - 1, 24)}–${2 * i + 1} 点`;
/** 一句话里只写时辰名，不带钟点（钟点在展开后的逐时表里）。 */
const shiShort = (zs: string[]) => (zs.length ? `${zs.join('、')}时` : '无');
/** 乌兔经日上起时（《天元乌兔经》书页 11–14）：太阳时、太阴时；丁壬日亥时太阴为按起时法补（捷诀漏列）。 */
const WUTU: Record<string, { yang: string; yin: string }> = {
  甲: { yang: '未', yin: '丑戌' }, 己: { yang: '未', yin: '丑戌' },
  丁: { yang: '申', yin: '寅亥' }, 壬: { yang: '申', yin: '寅亥' },
  戊: { yang: '卯', yin: '午' }, 癸: { yang: '卯', yin: '午' },
  乙: { yang: '申', yin: '巳' }, 庚: { yang: '申', yin: '巳' },
  丙: { yang: '辰', yin: '丑戌' }, 辛: { yang: '辰', yin: '丑戌' },
};
const DONGZHI_HOU = ['冬至', '大寒', '雨水', '春分', '谷雨', '小满'];

type Say = '宜' | '忌' | '';
/** 分等（H2）。 */
function tierOf(says: Say[]): Verdict {
  const y = says.filter((s) => s === '宜').length;
  const n = says.filter((s) => s === '忌').length;
  if (n === 0 && y >= 3) return '大吉';
  if (n === 0 && y >= 1) return '吉';
  if (y > n) return '次吉';
  if (y === 0 && n === 0) return '平';
  if (n >= 3 && y === 0) return '大凶';
  return '凶';
}

export interface Shichen {
  hours: ZiliaoHour[];
  sections: ZiliaoSection[];
  /** 选了事时的说明。 */
  note: string;
  /** 填了「我家」时，与你家有关的逐时项（冲合、通关等）。 */
  xz?: XzHour[];
}

/**
 * 某日（可选某事、「我家」）的十二时辰。zhu 由调用方按事取好（婚嫁传女命，见 almanac.ts zhuFor）。
 */
/** tzShift：设备所在时区比北京快几分钟（海外为负，第五轮 O-03）：时辰按当地钟点，交节前后按同一时刻比；不传按北京。 */
/** ui：页面上的那件事（新名字沿用旧判定的入口，《剋择讲义》按事忌的时辰按它自己的表，1.30.0）。 */
export function shichenOf(date: string, event?: EventId, zhu?: Zhu, couple?: Couple, tzShift = 0, ui?: EventId): Shichen {
  const f = dayFacts(date);
  const { gan, zhi, ganzhi } = f;
  const [y, m, d] = date.split('-').map(Number);
  const qi = Solar.fromYmd(y, m, d).getLunar().getPrevQi(true).getName() as string;
  const big = !!event && BIG_EVENTS.has(event);
  const g = GAN.indexOf(gan);
  const daoRow = Object.entries(X['黄道黑道'].rows).find(([k]) => k.includes(zhi))![1];
  const qiCol = X['贵登天门时_图'].cols.findIndex((c) => c.startsWith(qi));
  const jiang = X['贵登天门时_图'].cols[qiCol];
  const cell = TIANMEN_TABLE.rows[jiang][g].map((s) => s.replace('?', ''));
  const [dan, xi] = TIANMEN_FIX[jiang + gan] ?? cell;
  const tuKey = gan === '戊' || gan === '庚' ? '戊庚' : gan;
  const yangGui = X['贵登天门时_图'].rows[`${tuKey}阳`][qiCol];
  const yinGui = X['贵登天门时_图'].rows[`${tuKey}阴`][qiCol];
  // 五不遇按推法（H4）：协纪附表「五鼠遁所得时辰」己日漏了乙亥时（己日乙丑、乙亥两时都是时干克日干）
  const wubuyuXj = [...ZHI].filter((_, i) => wubuyu(gan, i)).join('');
  const wubuyuZhi = X['五不遇_支克支(遁甲隐公歌注,按语不取)'].rows['克日支之时'][ZHI.indexOf(zhi)];
  const jieluXj = X['截路空亡'].rows['时'][g];
  const jieluQx = (QUXIAN_FANG as unknown as { 按日干: Record<string, string[]> }).按日干.截路空亡[g];
  const xishen = X['喜神'].rows['方/时'][g];
  const wutu = WUTU[gan];
  const [jian, po, he, hai, xing] = X['日建破合害刑'].rows[zhi];
  const lu = X['八禄(日禄时)'].rows['时'][g];
  const yangGuiZhi = X['天乙贵人'].rows['阳贵(昼)'][g];
  const yinGuiZhi = X['天乙贵人'].rows['阴贵(夜)'][g];
  const gzi = JIAZI.indexOf(ganzhi);
  const xunKong = (X['旬中空亡'] as unknown as { rows: Record<string, string> }).rows[`${JIAZI[gzi - (gzi % 10)]}旬`];
  const monthZhi = f.monthZhi;
  const suiZhi = f.yearZhi;
  // 我家
  // 葬事按坟的坐山（fen）挑时辰，不用房子坐山；不在房子（店、坟）里办的事不看朝向（1.23.0 B-07）
  // 1.27.0：填了过世的人（wang）按过世的人避冲（同日子那一层）
  const zz0 = event && zhu && classOf(event, zhu) === '葬事' ? { ...zhu, shan: zhu.fen, gz: zhu.wang ?? zhu.gz } : zhu;
  const zz1 = event && zz0 && !houseHour(event) ? { ...zz0, shan: undefined } : zz0;
  const zz = event && zz1 && PERSONAL.has(event) ? { ...zz1, nv: undefined } : zz1;
  const xz = event && zz && (zz.gz || zz.shan || zz.nv) ? xzHours(f, zz, event) : undefined;
  // 1.27.0（第六轮，主会话转）：安床只有确有女命（nv：妻子，或一个人且填了女）才查六十女、埋儿杀；一个男的、没填性别的不拿他的生年当女命
  // 1.40.1（D-0036 追加，R-YXJ-2D0-010）：一个人（单身女性，zhu.one）安床不当女命——日子这层已不看六十女（第八轮 R13-3），时辰勿取、埋儿杀也不看
  const woman = event === 'jiaqu' ? couple?.brideGz || zhu?.gz : event === 'anchuang' ? (zhu?.one ? undefined : zhu?.nv) || couple?.brideGz : undefined;
  const maier = woman ? MAIER.get(woman) : undefined;
  // 1.23.0（C-07）：六十女「时辰勿取」接进时辰盘，婚嫁、安床最多算凶（同埋儿时）
  const nvShi = woman ? nvShiJi(f, woman) : [];
  // 1.23.0（O-01）：交节时刻落在这天的时辰里：交节前的时辰按上个月重判（时冲月建；办事的，按上个月这天不宜就最多算凶）
  const jie0 = jieInHours(date);
  // 第五轮 O-03：当地的时辰换成同一时刻再和交节比；当地这天开始前已交节的，这天没有交节前的时辰（日子仍按北京日期算）
  const jm = jie0 ? jie0.min + tzShift : 0;
  // 第二次回归 O-02：海外的「交节注意」先写当地几点（时辰是当地钟点；「巳时后段（9:10 以后）」从这里取），北京时间放括号里
  const jie = !jie0 || !tzShift ? jie0 : jm < -60 ? null : { ...jie0, min: Math.min(jm, 1500), clock: jm >= 0 && jm < 1440 ? `当地 ${Math.floor(jm / 60)}:${String(jm % 60).padStart(2, '0')}（${jie0.clock}）` : jm >= 1440 ? `当地次日 ${Math.floor(jm / 60) - 24}:${String(jm % 60).padStart(2, '0')}（${jie0.clock}）` /* 悉尼：北京 22:10 是当地第二天 1:10（N33-1） */ : jie0.clock };
  const oldMonth = jie ? ZHI[(ZHI.indexOf(f.monthZhi) + 11) % 12] : '';
  // 第六轮 D-0023 第 14 点（O-01）：海外（北京以西）当地这一天里已过了北京明天的交节时刻：那以后的时辰按下个月看（时冲月建、立春冲太岁按新的）；
  // 日子（宜忌、建除）仍按北京日期
  const [ny, nm, nd] = date.split('-').map(Number);
  const jn = tzShift < 0 ? jieInHours(new Date(Date.UTC(ny, nm - 1, nd + 1)).toISOString().slice(0, 10)) : null;
  const ln = jn ? jn.min + 1440 + tzShift : Infinity;
  const nextMonth = ln > -60 && ln < 1380 ? ZHI[(ZHI.indexOf(f.monthZhi) + 1) % 12] : '';
  const nextSui = nextMonth && jn!.name === '立春' ? ZHI[(ZHI.indexOf(f.yearZhi) + 1) % 12] : f.yearZhi;
  // 1.26.0（D-0022 第 2 点）：立春当天交节以前的时辰仍属上一年，冲太岁按旧年（与交节前按上月一致）
  const oldSui = jie?.name === '立春' ? ZHI[(ZHI.indexOf(f.yearZhi) + 11) % 12] : f.yearZhi;
  const oldDay = jie && event ? beforeJieOf(date, event, zhu, couple, f, { ui }) : null;
  // 1.26.0（D-0022 第 17、41 点）：时辰与家里人、新人生肖、房子（坟）坐向相刑、相破、相害的，只提醒，不改等级
  const marks: [string, string][] = !event
    ? []
    : [
        ...(event === 'jiaqu' || event === 'dinghun'
          ? (([['新娘', couple?.bride], ['新郎', couple?.groom]] as [string, string | undefined][]).filter(([, z]) => !!z) as [string, string][])
          : // 第六轮 B-16、C-04：一个人（女）gz、nv 是同一个人，夫妻同属相也只说一次
            ([...new Set([zz?.gz, zz?.nv].filter((g): g is string => !!g).map((g) => g[1]))].map((z) => [classOf(event, zhu) === '葬事' && zhu?.wang ? `过世的人（${SHU(z)}）` : `${SHU(z)}的家人`, z]) as [string, string][])), // 回归 F-22：葬事按过世的人的，不叫「家人」
        ...(zz?.shan ? [[`${classOf(event, zhu) === '葬事' ? '坟' : '房子'}坐向（${zz.shan}山）`, SHAN_ZHI[zz.shan]] as [string, string]] : []),
      ];
  const oldBad = !!oldDay && oldDay.worse && (oldDay.tier === '凶' || oldDay.tier === '大凶');
  // 参考：时禽（《禽星易见》：时禽＝元首宿＋12×本元第几日＋时序；元首宿＝日禽－第几日）、时家紫白（《鳌头》：冬至后顺行、夏至后逆行）
  const dayXiu = XIU28.indexOf(f.xiu);
  const bai = AO_BAI.get(ganzhi)!;
  const dongzhiHou = DONGZHI_HOU.includes(qi);
  let evHit = false;

  const hours: ZiliaoHour[] = [...ZHI].map((h, i) => {
    const name = daoName(X['黄道黑道'].cols[daoRow.indexOf(h)]);
    // D-0021 第 18 点：司命只管白天，入夜（酉到丑）不算黄道，按黑道定级
    const siYe = name === '司命' && '酉戌亥子丑'.includes(h);
    const huang = HUANG.includes(name) && !siYe;
    const z = ZHISHI.get(ganzhi + h)!;
    const a = AO.get(ganzhi + h)!;
    const wby = wubuyu(gan, i);
    const good: string[] = [];
    const bad: string[] = [];
    const notes: string[] = [];
    const ref: string[] = [];
    const other: string[] = [];
    const extraGood = new Map<string, string[]>();
    const extraBad = new Map<string, string[]>();
    const tag = (mp: Map<string, string[]>, k: string, book: string) => mp.set(k, [...new Set([...(mp.get(k) ?? []), book])]);

    // ① 协纪（卷七）
    const tianmen = h === dan || h === xi;
    // 不写「一天里最好的时辰」：贵登天门又犯五不遇等只算次吉，同页会出现两个「最好」（第二轮试用 n1、u4）
    if (tianmen) good.push('贵人登天门（协纪：选时第一义，凶神都躲开）');
    if (h === jian) good.push('时建（与日支相同；协纪：建、合则吉）');
    if (h === he) good.push('时合（与日支六合；协纪：建、合则吉）');
    if (h === po) bad.push('时破（与日支相冲；协纪：破、刑、害则凶）');
    if (h === xing) {
      bad.push('时刑（与日支相刑；协纪：破、刑、害则凶）');
      // 第六轮 A-30：日与时相刑照《协纪》「破、刑、害则凶」算进等级（只提醒的是和家里人、坐向相刑）
      notes.push('时刑注意：这个时辰与当天相刑，《协纪》说破、刑、害则凶，已算进等级');
    }
    if (h === hai) bad.push('时害（与日支相害；协纪：破、刑、害则凶）');
    if (wubuyuXj.includes(h)) bad.push('五不遇（时干克日干），诸事不宜');
    if (xishen.endsWith(h)) good.push(`喜神时（协纪），喜神在${GUA_FANG[xishen[0]]}`);
    if (h === yangGuiZhi || h === yinGuiZhi) good.push(`天乙贵人（协纪：${h === yangGuiZhi ? '白天的阳贵' : '夜里的阴贵'}），宜求人办事、见贵人`);
    if (h === lu) good.push('八禄（本日天干的禄位；协纪定为吉时）');
    const xjGood = good.length - (tianmen ? 1 : 0);
    const xjBad = bad.length;
    const sXj: Say = huang ? (xjBad ? '' : '宜') : xjGood && !xjBad ? '' : '忌';

    // ② 臞仙（《选择》直时图；五不遇按时干，H4）
    const qName = daoName(z.dao);
    const siMingYe = qName === '司命' && '酉戌亥子丑'.includes(h);
    const qHuang = HUANG.includes(qName) && !siMingYe;
    const items = z.items.map((n) => n.replace(/[「」]/g, ''));
    const qGood = items.filter((n) => ['天乙贵人', '天官贵人', '福星贵人', '天官贵人·福星贵人', '八禄', '驿马', '六合'].includes(n));
    const qBad = items.filter((n) => ['时破', '时害', '天罡', '河魁'].includes(n)).length + (wby ? 1 : 0);
    const sQx: Say = qHuang ? (qBad ? '' : '宜') : qGood.length && !qBad ? '' : '忌';
    for (const n of qGood) for (const k of n.split('·')) if (k === '天官贵人' || k === '福星贵人' || k === '驿马') tag(extraGood, k, '《臞仙》');
    for (const n of items) if (n === '天罡' || n === '河魁') tag(extraBad, n, '《臞仙》');
    if (siMingYe) tag(extraBad, '司命夜', '《臞仙》');

    // ③ 鳌头（卷七时用集宜；五不遇按时干，H4；时建不作凶，H5）
    const aHuang = AO_HUANG.has(aoDao(a)) && !(aoDao(a) === '司命' && '酉戌亥子丑'.includes(h));
    const aJi = a.吉.filter((n) => n in AO_JI || n.startsWith('天乙'));
    const aHard = a.凶.includes('時破') || wby;
    const aSoft = a.凶.some((n) => n === '時刑' || n === '時害');
    // 1.38.0（R-YXJ-2B0-001 追加 c）：《鳌头》卷七玉堂「百事吉，不宜作灶」——安灶、修厨房这一票说忌
    const aoZao = !!event && (event === 'anzao' || event === 'xiuchu') && aoDao(a) === '玉堂';
    const sAo: Say = aHard || aoZao ? '忌' : (aHuang || aJi.length) && !aSoft ? '宜' : !aHuang && !aJi.length ? '忌' : '';
    const aoSmall: string[] = [];
    for (const n of aJi) {
      const k = AO_JI[n];
      if (k === '天官贵人' || k === '福星贵人') tag(extraGood, k, '《鳌头》');
      else if (k && !aoSmall.includes(k)) aoSmall.push(k);
    }

    // ④ 用时法（宗镜、协纪卷三十四、求真）
    const zg: string[] = [];
    const zb: string[] = [];
    if (h === zhi && !wby) zg.push('建');
    if (LIUHE[zhi] === h) zg.push('六合');
    if (h !== zhi && SANHE.some((s) => s.includes(zhi) && s.includes(h))) {
      zg.push('三合');
      tag(extraGood, '三合', '《宗镜》');
    }
    if (LU[gan] === h) zg.push('禄');
    if (GUI[gan].includes(h)) zg.push('贵');
    if (MA[zhi] === h) {
      zg.push('马');
      tag(extraGood, '驿马', '《宗镜》');
    }
    if (chong(zhi, h)) zb.push('破');
    if (wby) zb.push('五不遇');
    if (XING[zhi] === h) zb.push('刑');
    // 旬空只对所忌的事算（ZHENGLI 15.2：截路、旬空只对所忌的事；《协纪》空亡未必尽凶）
    if (xunKongOf(ganzhi).includes(h) && event && XUNKONG_JI.has(event)) {
      zb.push('旬空');
      tag(extraBad, '旬中空亡', '《宗镜》');
    }
    // 交节前后（O-01）：时辰有一部分在交节前（子时从前一天 23 点起）就按上个月看，有一部分在交节后就按这个月看
    const pre = !!jie && (2 * i - 1) * 60 < jie.min;
    const post = !jie || (2 * i + 1) * 60 > jie.min;
    const postN = !!nextMonth && (2 * i + 1) * 60 > ln;
    const yueZhi = postN ? (chong(h, nextMonth) ? nextMonth : '') : post && chong(h, monthZhi) ? monthZhi : pre && chong(h, oldMonth) ? oldMonth : '';
    const chongYue = !!yueZhi;
    const suiHit = postN ? (chong(h, nextSui) ? nextSui : '') : post && chong(h, suiZhi) ? suiZhi : pre && chong(h, oldSui) ? oldSui : '';
    if (postN) notes.push(`交节后：${h}时${(2 * i - 1) * 60 < ln ? '有一部分' : ''}在当地这天 ${Math.floor(ln / 60)}:${String(ln % 60).padStart(2, '0')}（北京时间次日）交${jn!.name}以后，按下个月（${nextMonth}月）`);
    const chongSui = !!suiHit;
    if (pre) notes.push(`交节注意：${h}时${post ? '有一部分' : ''}在${clockGap(jie!.clock)}交${jie!.name}之前，仍属上个月（${oldMonth}月）`);
    if (chongYue) zb.push('冲月建');
    if (chongSui && big) zb.push('冲太岁');
    // 破、冲月建、大事冲太岁：宗镜作大凶
    const zBig = zb.some((x) => x === '破' || x.startsWith('冲'));
    const sZg: Say = zBig || (zb.length && !zg.length) ? '忌' : zg.length && !zb.length ? '宜' : '';
    // D-0021 第 3 点（A-22、C-16）：时冲月建优先，贵登天门同犯也最多算凶、不进推荐
    if (chongYue) bad.push(`时冲月建（${h}时冲${yueZhi}月${yueZhi === monthZhi ? '' : '，交节前仍属这个月'}）：《宗镜》说大凶、决不可用，最多算凶`);
    if (chongSui) {
      const t = `时冲太岁（${h}时冲${suiHit}年${suiHit === suiZhi ? '' : '，立春前仍属上一年'}）`;
      if (big) bad.push(`${t}：办大事不用（《宗镜》《协纪》《选择求真》）`);
      else if (event) notes.push(`${t}：本事不算大事，可不论（《协纪》《选择求真》）；《造命宗镜集》说时冲太岁一概不用`);
      else notes.push(`大事注意：${t}，婚嫁、动土修造、安葬、入宅、开业、上任等大事不用，小事可不论`);
    }

    // 1.26.0（D-0022 第 16 点）：这件事逢旬空的，旬空优先，贵人登天门不再定大吉（同「时冲月建优先」）
    const kongHit = !!event && XUNKONG_JI.has(event) && xunKong.includes(h);
    // 1.38.0（R-YXJ-2B0-001 追加 a）：起造安葬逢勾陈（《选择》「犯之绝嗣」），同旬空，勾陈优先
    const gouchen = !!event && name === '勾陈' && QIZAO_ANZANG.has(event);
    const tm = tianmen && !kongHit && !gouchen;
    // 按事（《选择》择时断例）
    let evGood = false;
    let evBad = false;
    const jielu = jieluXj.includes(h) || jieluQx.includes(h);
    if (jielu) {
      const who = jieluXj.includes(h) && jieluQx.includes(h) ? '协纪、臞仙' : jieluXj.includes(h) ? '协纪；臞仙不列' : '臞仙；协纪不列';
      if (!event) notes.push(`出门注意：截路空亡（${who}），忌走陆路、行军；坐船、修造、安葬不忌`);
      else if (LU_CHUXING.has(event)) {
        evBad = true;
        bad.push('截路空亡（本事所忌，《选择》择时断例）');
      }
      else if (JIELU_BUJI.has(event)) notes.push('截路空亡：本事不忌（《选择》：行舟、修造、葬埋不忌）');
      else ref.push('截路空亡（与本事无关）');
    }
    if (xunKong.includes(h)) {
      if (!event) notes.push('嫁娶、上任、修造注意：旬中空亡（协纪），忌上任、嫁娶、出远门回家、修造入宅、开光；协纪说空亡未必尽凶');
      else if (XUNKONG_JI.has(event)) {
        evBad = true;
        bad.push('旬中空亡（本事所忌，《选择》择时断例）');
      }
      else ref.push('旬中空亡（与本事无关）');
    }
    if (event) {
      for (const r of DAO_EVENT)
        if (name === r.dao && r.ids.includes(event)) {
          (r.ji ? good : bad).push(r.text);
          if (r.ji) evGood = true;
          else evBad = true;
        }
      // 1.38.0（R-YXJ-2B0-001 追加 d）：《选择求真》治白蚁塞鼠穴「暗金伏断……日时」：太阴值日子未时、水宿辰亥、金宿丑申、太阳巳、火宿寅酉、木宿午、土宿卯戌
      if ((ui ?? event) === 'chuchong' && ({ 月: '子未', 水: '辰亥', 金: '丑申', 日: '巳', 火: '寅酉', 木: '午', 土: '卯戌' } as Record<string, string>)[XIU[f.xiu]?.name[1] ?? '']?.includes(h)) {
        good.push('暗金伏断时（《选择求真》治白蚁、塞鼠穴所用）');
        evGood = true;
      }
      if (GUGUA.has(event))
        for (const k of ['孤辰', '寡宿']) {
          const by = [(items.includes(k) || GUGUA_BU['《臞仙》'].has(ganzhi + h + k)) && '《臞仙》', (a.凶.includes(k) || GUGUA_BU['《鳌头》'].has(ganzhi + h + k)) && '《鳌头》'].filter(Boolean);
          if (!by.length) continue;
          evBad = true;
          bad.push(`${k}：婚嫁忌（${by.join('')}；《选择》择时断例）`);
        }
    }
    if (evGood || evBad) evHit = true;
    const sEv: Say = evBad ? '忌' : evGood ? '宜' : '';

    // 合看
    const says: Say[] = [sXj, sQx, sAo, sZg];
    if (event) says.push(sEv);
    const books = [...FAMILY, EVENT_BOOK];
    const yiBy = books.filter((_, k) => says[k] === '宜');
    const jiBy = books.filter((_, k) => says[k] === '忌');
    const hard = bad.some((x) => /^(时破|五不遇)/.test(x)) || chongYue || (chongSui && big);
    let verdict: Verdict = tm ? (hard ? '次吉' : '大吉') : tierOf(says);
    // 贵登天门又犯大忌：写明犯的是哪几样，因果按「本是大吉 → 因为犯了 → 降为次吉」说（第三轮 C-11，n3）；我家再升降的，等级定了再写（见下）
    const hardHits = [h === po && '时破', wby && '五不遇', chongYue && '冲月建', chongSui && big && '冲太岁'].filter(Boolean).join('、');
    // 1.38.0（R-YXJ-2B0-001 追加 b）：大事时冲太岁同冲月建，贵人登天门也抵不过，最多算凶（《选择求真》日时冲岁大凶）
    if (chongYue || (chongSui && big)) verdict = atMost(verdict, '凶');

    // 我家（H7）
    const x = xz?.[i];
    let capXz = false;
    let upXz = false;
    for (const w of x?.why ?? []) {
      const chongMe = /^(时支.冲本命|.时冲房子坐向|时柱犯真三杀)/.test(w);
      (chongMe ? bad : good).push(`你家：${w}`);
      if (chongMe) capXz = true;
      else if (!w.includes('化解不了')) upXz = true;
    }
    for (const w of x?.tip ?? []) notes.push(`你家：${w}`);
    if (maier === h) {
      capXz = true;
      bad.push(`你家：女命${woman}年生，${h}时犯埋儿杀（《剋择讲义》：大凶，俗忌勿用）`);
    }
    for (const s of woman ? NV_SHI_NOTE.get(woman) ?? [] : [])
      if (s.zhi === h) notes.push(`你家：女命${woman}年生，${h}时${s.what}（《剋择讲义》六十女：${s.how || '可制'}；只提醒，等级不变）`);
    for (const s of nvShi)
      if (s.zhi === h) {
        capXz = true;
        bad.push(`你家：女命${woman}年生，${h}时：六十女「${s.name}」年月日已有${s.have}，差${h}字就凑全，时辰勿取${h}时（《剋择讲义》）`);
      }
    // 1.23.0（C-06、C-08）：婚嫁两位新人都看——冲新郎或新娘生肖的最多算凶（只填生肖也看），与新人生肖相害的降一等
    let downXz = false;
    // 1.27.0（第六轮 C-10、F-37）：订婚定亲选了新人生肖（只选一方也算）的，时辰冲新人的同样最多算凶（相害只婚嫁降等）
    if ((event === 'jiaqu' || event === 'dinghun') && couple)
      for (const [who, z] of [['新娘', couple.bride], ['新郎', couple.groom]] as const) {
        if (!z) continue; // 只知道一方：只看这一方（1.25.0 F-44）
        if (chong(h, z) && !x?.why.includes(`时支${h}冲本命${z}`)) {
          capXz = true;
          bad.push(`你家：${h}时冲${who}的生肖（${SHU(z)}）`);
        }
        if (LIUHAI[z] === h) {
          if (event === 'jiaqu') downXz = true;
          bad.push(`你家：${h}时与${who}的生肖相害（${SHU(z)}）：婚嫁不推荐`);
        }
        // 1.40.0（D-0035 F19 B，R-YXJ-2D0-007）：婚嫁时辰刑、破、害新人任一方的不进推荐（等级、能不能用都不变；刑、破原只提醒）——src/domain/hourSay.ts noRec
        const xp = z !== h && (XING[z] === h || XING[h] === z) ? '相刑' : PO[z] === h ? '相破' : ''; // 订婚、过大礼同一套（r11d-1：选日子叫人挑，日课单说别用）
        if (xp) bad.push(`你家：${h}时与${who}的生肖${xp}（${SHU(z)}）：婚嫁不推荐`);
      }
    for (const [who, z] of marks) {
      if ((event === 'jiaqu' || (event === 'dinghun' && couple?.[who === '新娘' ? 'bride' : 'groom'])) && who.startsWith('新')) continue; // 婚嫁新人的刑破害已在上面算进「不进推荐」
      const k = z !== h && (XING[z] === h || XING[h] === z) ? '相刑' : PO[z] === h ? '相破' : LIUHAI[z] === h ? '相害' : '';
      if (k) notes.push(`刑破害注意：${h}时与${who}${k}（只提醒，不改等级）`);
    }
    // 交节前按上个月这天不宜（O-01）
    if (pre && oldBad) bad.push(`交节前：${clockGap(jie!.clock)}才交${jie!.name}，这之前按上个月算这天${oldDay!.tier === '大凶' ? '很不宜' : '不宜'}${((m) => (m.length ? `（${m.slice(0, 2).join('、')}）` : ''))(oldDay!.more.filter((x, i, a) => !a.some((y, j) => j !== i && y.includes(`（${x}）`))) /* 「月破（破日）」已含「破日」，不再并列 */)}`);
    // 1.29.0（D-0025 第 9 点，R-YXJ-1S0-009）：按事另忌的时辰判凶（日子等级不变）：动土破土忌庚时（地兵）、上梁入殓忌丙时（天兵）、开业忌壬癸时（截路）、谢土忌天狗下食时；
    // 第 12 点：安葬填了过世的人与坟的坐向，天罡四杀时判凶
    const b5 = event ? b050Hour(ui ?? event, gan, zhi, i) ?? tiangangHour(event, zhu, h) ?? zaoZangHour(event, zhu, f, i, ui) : null; // 1.32.0（D-0028 Q06、Q34）
    if (b5) bad.push(b5);
    if (capXz || (pre && oldBad) || b5) verdict = atMost(verdict, '凶');
    // 1.23.0（C-09）：犯时破、五不遇、冲月建、大事冲太岁的时辰，「我家」的吉项不再升等
    else if (upXz && !hard && ['平', '次吉', '吉'].includes(verdict)) verdict = TIERS[TIERS.indexOf(verdict) - 1];
    if (downXz && TIERS.indexOf(verdict) < TIERS.indexOf('凶')) verdict = TIERS[TIERS.indexOf(verdict) + 1];
    // 1.21.0（D-0019 第 4 条）：时破不推，最多算凶；五不遇降一等（到凶为止；贵登天门已因五不遇定次吉，不再降）
    if (wby && !tm && TIERS.indexOf(verdict) < TIERS.indexOf('凶')) verdict = TIERS[TIERS.indexOf(verdict) + 1];
    if (h === po) verdict = atMost(verdict, '凶');
    // 1.38.0（R-YXJ-2B0-001 第 8 条）：入殓按专篇逐日大殓吉时（《永吉》卷十三，《鳌头》《中华择吉》《协纪》附录多同）；不犯时破、五不遇、冲月建、大事冲太岁、天兵、冲家里人、交节前按上月的，至少算次吉
    const dalian = (ui ?? event) === 'rulian' && !!DALIAN[ganzhi]?.includes(h);
    if (dalian) {
      good.push('大殓吉时（《永吉通书》卷十三逐日所列，《鳌头》《中华择吉》《协纪》附录多同）');
      if (!hard && !wby && h !== po && !capXz && !b5 && !(pre && oldBad) && TIERS.indexOf(verdict) > TIERS.indexOf('次吉')) verdict = '次吉';
    }
    // 第四轮 C-12：注语跟最后的等级走（交节前、你家冲合再改了等级的，写明最后算什么）
    if (tianmen && gouchen && !kongHit) notes.push(`两说：贵人登天门，《协纪》说神藏煞没；但盖房、下葬最忌勾陈时（《选择》说犯之绝嗣），勾陈优先，按诸书合看算${verdict}`);
    if (tianmen && kongHit) notes.push(`两说：贵人登天门，《协纪》说神藏煞没；但这件事逢旬中空亡（本事所忌）${hardHits ? `，又犯${hardHits}` : ''}，旬空优先，按诸书合看算${verdict}`);
    if (tm && jiBy.length && !hard) {
      const why = [pre && oldBad && '交节前仍属上个月，按上个月这天不宜', capXz && '和我家相冲', downXz && '和新人生肖相害'].filter(Boolean).join('、');
      notes.push(`两说：${jiBy.join('')}说忌；但贵人登天门，《协纪》说神藏煞没、凶神都躲开，${verdict === '大吉' ? '所以仍定大吉' : `本定大吉；但${why || '再按你家的配合'}，最后算${verdict}`}`);
    }
    // 第五轮 F-103：《臞仙》黄道逢天罡、河魁只是不表态（不算说忌），别家说宜的仍可到吉、大吉；凶神列在不利里，写明为什么还是吉
    const kuigang = items.filter((n) => n === '天罡' || n === '河魁');
    if (!tianmen && kuigang.length && sQx === '' && /吉/.test(verdict) && !jiBy.length)
      notes.push(`两说：这个时辰逢${kuigang.join('、')}；《鳌头》说和黄道、贵人同到仍可用，${yiBy.join('')}说宜、没有书说忌，所以仍算${verdict}`);
    if (tm && hard)
      notes.push(`两说：贵人登天门，《协纪》说神藏煞没、本是大吉；但这个时辰又犯${hardHits}，诸书说凶，所以${h === po || chongYue || (chongSui && big) ? `降为凶（${h === po ? '时破' : chongYue ? '时冲月建' : '大事时冲太岁'}最多算凶）` : `从大吉降为次吉${verdict !== '次吉' ? `；再按你家的配合，最后算${verdict}` : ''}`}`);

    // 多出协纪的吉凶神，注明哪家说的
    for (const [k, bs] of extraGood) good.push(`${DESC[k]}（${bs.join('')}）`);
    if (aoSmall.length) good.push(`吉星${aoSmall.join('、')}（《鳌头》）`);
    // 走查 2026-12-20：本事所忌的旬空上面已列（《选择》），《宗镜》并进同一条，不再列两条
    const kongAt = bad.findIndex((x) => x.startsWith('旬中空亡（本事所忌'));
    if (kongAt >= 0 && extraBad.has('旬中空亡')) { bad[kongAt] = '旬中空亡（本事所忌，《选择》择时断例；《宗镜》作次凶）'; extraBad.delete('旬中空亡'); }
    for (const [k, bs] of extraBad) bad.push(`${DESC[k]}（${bs.join('')}）`);

    // 参考：别家之说，不算进去（H8）
    if (!tianmen && (h === yangGui || h === yinGui)) ref.push(`${h === yangGui ? '阳' : '阴'}贵临天门（按月将加时推法；协纪表此时不取）`);
    // 1.32.0（D-0028 Q80）：去掉「最吉」——诸家注以为这不是真太阳、太阴，只作参考
    if (wutu.yang === h) ref.push('太阳时（《乌兔经》说；诸家注以为不是真太阳，只作参考）');
    if (wutu.yin.includes(h)) ref.push('太阴时（《乌兔经》说；诸家注以为不是真太阴，只作参考）');
    // 1.32.0（D-0028 Q76）：天辅时（《造命宗镜集》），只作参考
    if (TIANFU[GAN.indexOf(gan) % 5] === h) ref.push('天辅时（《造命宗镜集》说吉，只作参考）');
    const qin = QIN.xiu28.find((q) => q.xiu === XIU28[mod(dayXiu + 11 * gzi + i, 28)]);
    if (qin) ref.push(`时禽：${qin.name}（《禽星易见》）`);
    const star = dongzhiHou ? mod(bai['冬至後子時星'] - 1 + i, 9) : mod(bai['夏至後子時星'] - 1 - i, 9);
    ref.push(`时家紫白：${ZIBAI[star]}（《鳌头》）`);
    for (const it of items) {
      // 黄黑道别名，以及已算进去的时神，不重复
      if (DAO_ALIAS.has(it) || ['截路空亡', '旬中空亡', '时建', '时破', '时害', '六合', '天乙贵人', '八禄', '天官贵人', '福星贵人', '天官贵人·福星贵人', '驿马', '天罡', '河魁'].includes(it)) continue;
      if (GUGUA.has(event!) && (it === '孤辰' || it === '寡宿')) continue;
      // 1.38.0（R-YXJ-2B0-001 第 9 条）：直时图的十恶大败是禄时落旬空，《协纪》卷七驳为「益属无谓」；不再套日子的「凶日之煞，诸事不宜」
      if (it === '十恶大败') { ref.push('十恶大败（这天的禄时落在旬空）：《选择》《鳌头》标出，《鳌头》说除安葬外都忌；官修《协纪辨方书》说这个时辰本身就得禄，此说无谓，这里不算'); continue; }
      if (it === '五不遇' || it === '五不过') ref.push('五不遇（《选择》按时支克日干，与诸书时干克日干不同）');
      else if (SHEN[it]) ref.push(`${it}（《选择》：${SHEN[it].ji ? '吉' : '凶'}，${SHEN[it].text}）`);
      else other.push(`${it}（《选择》）`);
    }
    if (wubuyuZhi.includes(h)) other.push('支克支五不遇（协纪按语不取）');
    // 《选择》直时图的校记（原印、讹、疑衍）只留在典籍，不上选日子（创始人 2026-12-13，推翻第三轮 J-02 保留结论那一处）
    if (daoName(z.dao) !== name) other.push(`《选择》直时图此时作${z.dao}`);
    return { zhi: h, range: rangeOf(i), dao: siYe ? '司命黄道（入夜按黑道）' : `${name}${huang ? '黄道' : '黑道'}`, huang, verdict, yiBy, jiBy, yi: DAO_YI[name], good, bad, notes, ref, other };
  });

  const list = (s: string) => [...s].join('、');
  const noted = (k: string) => hours.filter((x) => x.notes.some((n) => n.startsWith(k))).map((x) => x.zhi);
  // 交节前的时辰不算进好时辰（D-0021 第 6 点），另说一句
  const pre = hours.filter((h) => jieTag(h) === '交节前，按上月').map((h) => h.zhi);
  const cross = hours.find((h) => jieTag(h).startsWith('跨交节'));
  const pick = (v: string[]) => hours.filter((h) => v.includes(h.verdict) && h !== cross && !pre.includes(h.zhi)).map((h) => h.zhi);
  const limit = (z: string) => {
    if (pre.includes(z)) return '，交节前按上个月算，不推荐';
    if (!cross || cross.zhi !== z) return '';
    return /凶/.test(cross.verdict) || evFlawed(cross) ? '，交节后也不推荐' : `，仅 ${jieSpan(cross)} 可用`;
  };
  const sida = (X['四大吉时(四煞没时)'] as unknown as { rows: Record<string, [string, string]> }).rows;
  const sidaShi = Object.values(sida).find(([j]) => jiang.endsWith(`${j}将`))?.[1] ?? '';
  const sections: ZiliaoSection[] = [
    {
      id: 'huangdao',
      title: '十二时辰吉凶（诸书合看）',
      now: `好时辰：${shiShort(pick(['大吉']))}；也可用：${shiShort(pick(['吉', '次吉']))}；宜避开：${shiShort(pick(['凶', '大凶']))}${pre.length ? `；交节前按上个月算（不推荐）：${pre.map((z) => `${z}时${hours.find((x) => x.zhi === z)!.verdict}`).join('、')}` : ''}${cross ? `；${cross.zhi}时跨交节，算${cross.verdict}${limit(cross.zhi)}` : ''}。`,
      rows: [
        ['黄道（吉）', hours.filter((x) => x.huang).map((x) => `${x.zhi}（${x.dao.slice(0, 2)}）`).join('　')],
        ['黑道（凶）', hours.filter((x) => !x.huang).map((x) => `${x.zhi}（${x.dao.slice(0, 2)}）`).join('　')],
        ['怎么合看', '每个时辰看《协纪》《臞仙》《鳌头》《宗镜》四家各说宜还是忌：三家以上说宜、没有说忌的为大吉；有说宜、没有说忌的为吉；说宜多于说忌的为次吉；都不说的为平；三家以上说忌、没有说宜的为大凶；其余为凶。贵人登天门本为大吉，遇其他忌项看最终等级；时辰冲月建最多算凶（贵人登天门也一样）；时辰与当天相冲（时破）最多算凶，犯五不遇的再降一等，时支与日支相刑计入《协纪》的判断；司命黄道只管白天，入夜按黑道算。'],
        // 1.32.0（D-0028 Q80）：子时归属两说
        ['子时算哪一天', '这里照民间通行的算法，晚上十一点一过就算第二天的子时；《鳌头通书》《象吉通书》《臞仙肘后神枢》《选择求真》把子时分成两半，十一点到零点叫「夜子时」，仍算当天，零点以后才算第二天。办事卡在这一个钟头的，请师傅定'],
        ...(sidaShi ? [['四大吉时（参考）', `${list(sidaShi)}四时（每个落在两个时辰之交，如甲在寅卯之间），又叫四煞没时；只作参考`] as [string, string]] : []),
      ],
      src: '黄黑道：《协纪辨方书》卷七「黄道黑道」（p269–272）、《臞仙肘后神枢》日家黄黑道时；诸书合看：《协纪辨方书》卷七、卷三十四用时法，《选择》（古今图书集成）卷三「天运星煞直时傍图」、卷四「择时断例」，《鳌头通书》卷七「时用集宜」，《造命宗镜集》用时法，《选择求真》；四大吉时：《协纪辨方书》卷七（p281）',
      note: `走陆路出门留意${shiShort(noted('出门注意'))}；嫁娶、上任、修造留意${shiShort(noted('嫁娶'))}${noted('大事注意').length ? `；${shiShort(noted('大事注意'))}冲太岁，大事不用` : ''}。`,
    },
    {
      id: 'tianmen',
      title: '贵人登天门时',
      now: (() => {
        const tm = [dan, xi].filter(Boolean) as string[];
        if (!tm.length) return '这天贵人不登天门。';
        const verdict = (z: string) => hours.find((x) => x.zhi === z)!.verdict;
        const best = tm.filter((z) => verdict(z) === '大吉');
        const rest = tm.filter((z) => !best.includes(z));
        const good = best.some((z) => limit(z)) ? best.map((z, k) => (k ? `${z}时同样算大吉${limit(z)}` : `${z}时贵人登天门，算大吉${limit(z)}`)) /* 走查 2026-12-20：两个时辰不再各说一遍「贵人登天门，算大吉」 */ : best.length ? [`${shiShort(best)}贵人登天门，算大吉`] : [];
        return [...good, ...rest.map((z) => `${z}时贵人虽登天门，但又犯别的忌，只算${verdict(z)}${limit(z)}`)].join('；') + '。';
      })(),
      rows: [
        [`协纪表（${jiang}）`, `白天：${dan || '不取'}　夜里：${xi || '不取'}`],
        ['按推法（月将加时）', `白天（阳贵）：${yangGui}时　夜里（阴贵）：${yinGui}时` /* 走查 2026-12-20 C11：和贵神一行同样先说白天、夜里 */],
      ],
      src: '《协纪辨方书》卷七「贵登天门时」图与总表（p283–288）；推法同《选择求真》卷二、《永吉通书》卷四',
      note: `月将每过一个中气换一次。${TIANMEN_DOUBT[jiang + gan] ?? ''}《诹吉便览》从严，说贵人登天门也要避开别的凶神；这里遇别的忌也照降等。`,
    },
    {
      id: 'wubuyu',
      title: '五不遇时',
      // 五不遇的时辰若又是贵登天门，合看算次吉，不再一句「避开」了事（第二轮试用 u4、u3：表上「也可以」、这里「避开」）
      now: (() => {
        const soft = [...wubuyuXj].filter((z) => !['凶', '大凶'].includes(hours.find((x) => x.zhi === z)!.verdict));
        const hard = [...wubuyuXj].filter((z) => !soft.includes(z));
        return [hard.length ? `避开${shiShort(hard)}` : '', ...soft.map((z) => `${z}时虽犯五不遇，但另有吉神，合看算${hours.find((x) => x.zhi === z)!.verdict}${limit(z)}`)].filter(Boolean).join('；') + '。';
      })(),
      rows: [
        ['协纪（时干克日干，取此说）', list(wubuyuXj) + '时'],
        ['另一说（时支克日支，协纪不取）', list(wubuyuZhi) + '时'],
        // 1.32.0（D-0028 Q80）
        ['《奇门宝鉴》', '五不遇遇戌、亥时可越过不论；这里不取，照《协纪》'],
      ],
      src: '《协纪辨方书》卷七「五不遇时」（p289–290）；《选择求真》卷二亦以时干克日干为五不遇',
    },
    {
      id: 'jielu',
      title: '截路空亡',
      now: `走陆路出门避开${shiShort([...new Set([...jieluXj, ...jieluQx])].sort((p, q) => ZHI.indexOf(p) - ZHI.indexOf(q)))}。`,
      rows: [
        ['协纪', list(jieluXj) + '时'],
        ['臞仙', list(jieluQx) + '时'],
      ],
      src: '《协纪辨方书》卷七「截路空亡」（p294）；《臞仙肘后神枢》下卷 定时吉凶；宜忌见《选择》卷四「择时断例」',
      note: undefined,
    },
  ];
  const note = !event
    ? ''
    : [
        // 2026-12-18 第八遍细读：只说依据和该怎么用，不讲「最多算」「升一等」这类定级过程
        '时辰好坏照《协纪》《臞仙》《鳌头》《宗镜》四部书',
        evHit || LU_CHUXING.has(event) || XUNKONG_JI.has(event) || JIELU_BUJI.has(event) || GUGUA.has(event)
          ? '，再参照《选择》卷四讲这件事的时辰宜忌：截路空亡只忌走陆路，旬中空亡只忌上任、嫁娶、出行、修造入宅、开光，孤辰寡宿只忌婚嫁'
          : '',
        big ? '。这是大事，冲太岁的时辰不用' : '',
        xz ? `。冲家里人生肖${zz?.shan ? '或房子朝向' : ''}的时辰不用；和我家相合、逢禄逢贵人的时辰更好` : '',
        event === 'jiaqu' && couple ? `。冲${couple.bride && couple.groom ? '新郎或新娘' : couple.groom ? '新郎（不知道新娘的生肖，只按新郎看）' : '新娘（不知道新郎的生肖，只按新娘看）'}生肖的时辰不用，和新人生肖相刑、相破、相害的不推荐` : '',
        jie ? `。这天${clockGap(jie.clock)}交${jie.name}，交节前的时辰还算上个月` : '',
        '。一个时辰好坏不代表一整天。',
      ].join('');
  return { hours, sections, note, ...(xz ? { xz } : {}) };
}
