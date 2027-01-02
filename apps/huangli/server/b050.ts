/**
 * 《剋择讲义注解》（台账 B050）下册各事忌例按「三级」落到等级（规则集 1.29.0 起；1.30.0 营造各表整张接入）。
 * 1.29.0：创始人 2026-12-12 D-0025，规则记录 docs/rules/R-YXJ-1S0-001～；1.30.0：创始人 2026-12-14 D-0026，规则记录 docs/rules/R-YXJ-1T0-001～。
 *
 * 三级口径（D-0025 第 1 条，sanji）：
 *   大忌（大忌勿用、大凶不用、吉难抵制……）＝不能用（综合等级封顶「凶」）；
 *   俗忌（俗忌勿用、从俗不用、从俗大忌、俗大忌勿用、俗忌大凶……，带「俗」字的都归此级，D-0026 第 2 条）＝只这本书说就降一等，另有一部已收的书同说（同一件事、同一种日子）就不能用；
 *   可制（麟宿符制、三德可解、合生旺进补、吉多可用……）＝只提醒。
 * 「另有一部书同说」逐对核过原文数据（《协纪》《永吉》《鳌头》《玉匣记》《象吉》《选择》《星历考原》《造命宗镜集》），见 ALSO 与
 * docs/rules/candidates/B050-TONGSHUO.md；只核到一部分日子的按日子分（also 写成函数）。创始人逐条另定等级的用 ACT 覆盖。
 * 各事的逐月表：丧葬 ./data/B050-q89-jili.json，营造 ./data/B050-q46-liuqi.json、./data/B050-q7-jili.json（都是 docs/sources/data 的副本，
 * tests/rule-1290.test.ts、rule-1300.test.ts 校验逐字节一致）。
 * 只在服务器上用；页面只收到合看后的等级与白话理由。
 */
import JILI from './data/B050-q89-jili.json';
import { memo } from '../src/domain/memo';
import Q46 from './data/B050-q46-liuqi.json';
import Q7 from './data/B050-q7-jili.json';
import XM from './data/B050-q89-xianming.json';
import ZT from './data/B050-q89-zhoutang.json';
import KZ24 from './data/B050-24shan.json';
import S1J from './data/B050-s1-jili.json';
import S1H from './data/B050-s1-hunyin.json';
import S2J from './data/B050-s2-jiaqu.json';
import { BEIJING, eclipseOn, miemoOf } from './astro';
import { ANIMAL, CHONG, HUITOU, SANSHA, deShen, isQiWang, pengzu, xingOf, type DayFacts } from './yuxiaji';
import { cityName, type Couple, type EventId, type Zhu } from '../src/domain/almanacShared';

export type San = '大' | '俗' | '制';
export type Act = 'veto' | 'down' | 'note';
/** 三级口径（D-0025 第 1 条）：大忌不能用；俗忌只本书说降一等、另有一部书同说不能用；可制只提醒。 */
export const sanji = (san: San, also?: string | null): Act => (san === '大' ? 'veto' : san === '制' ? 'note' : also ? 'veto' : 'down');

const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const LUNAR = ['', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];
const lunarNo = (s: string) => LUNAR.indexOf(s);
const SEASON = (f: DayFacts) => Math.floor((f.monthNo - 1) / 3);
const m0 = (f: DayFacts) => f.monthNo - 1;

/**
 * 书中等级原词 → 三级。修坟添葬表分「修」「添」，按「修」读（修坟改葬）；附葬祖坟按「添」读（tian）。
 * 1.30.0（D-0026 第 2 条）：带「俗」字的混合写法（俗大忌勿用、俗忌大凶、从俗大忌……）一律归俗忌；只写「凶」的（亦凶不用、丑日则凶）也归俗忌。
 */
export function sanOf(grade: string, tian = false): San | null {
  if (tian) {
    if (/^修添俱凶/.test(grade)) return '大';
    if (/^修添俱忌|^添凶修吉|修坟添葬/.test(grade)) return '俗';
    if (/^修(忌|凶)添吉|修坟$/.test(grade)) return null;
  } else {
    if (/^添凶修吉/.test(grade)) return null;
    if (/^修添俱/.test(grade)) return '大';
    if (/^修(忌|凶)添吉|修坟/.test(grade)) return '俗';
  }
  if (/吉难抵制|吉不能抵制/.test(grade)) return '大';
  if (/制|可解|进补|合生旺|吉多|多吉|可从权用|合吉多用|权用|进局补|合进|可用|堪用|准用|微嫌|取用/.test(grade)) return '制';
  if (/俗/.test(grade)) return '俗';
  if (/大忌|大凶/.test(grade)) return '大';
  if (/忌|勿用|不用|凶/.test(grade)) return '俗';
  return null;
}

/** 办事地与填写的资料（日月食、真灭没按办事地；做功德表要填了过世的人才用）。 */
export interface B5Ctx {
  zone?: string;
  wang?: boolean;
  /** 坟的坐山与兼向（附葬祖坟看古墓杀）。 */
  fen?: string;
  jian?: string;
}
type Hit = (f: DayFacts, c: B5Ctx) => boolean;
interface Item {
  name: string;
  /** 书中等级原词。 */
  grade: string;
  san: San;
  hit: Hit;
  /** 另有一部已收书同说（书名）；只部分日子同说的写成函数。 */
  also?: string | ((f: DayFacts) => string | null);
  /** 创始人逐条另定（D-0025、D-0026）：覆盖三级。 */
  act?: Act;
  /** 只提醒时另写的整句（缺省并进 noteSay 那一句）。 */
  tip?: (f: DayFacts, c: B5Ctx) => string;
  /** 页面上的叫法（缺省用 name）。 */
  say?: string | ((f: DayFacts, c: B5Ctx) => string);
}

// ---------------------------------------------------------------- 正八座（D-0025 第 4 条）
/** 正八座日按当年年支（立春换年）：「此系年家八座名日，黄帝八座，忌安葬」（书页 545；破土 555、安葬 556、谢土 573、启攒 594、修添 601、开生坟 606）。 */
export const ZHENG_BAZUO: Record<string, string> = { 子: '癸酉', 丑: '甲戌', 寅: '丁亥', 卯: '甲子', 辰: '乙丑', 巳: '甲寅', 午: '丁卯', 未: '甲辰', 申: '己巳', 酉: '甲午', 戌: '丁未', 亥: '甲申' };
const bazuo = (grade = '大忌勿用'): Item => ({ name: '正八座日', grade, san: '大', act: 'veto', hit: (f) => ZHENG_BAZUO[f.yearZhi] === f.ganzhi, say: '正八座日（当年太岁的八座）' });
/** 正八座一律不能用的（D-0025 第 4 条；1.30.0 附葬祖坟「修添俱忌」同修坟）。糊灵厝写「俗忌勿用」，照三级。 */
const BAZUO_EV = new Set<EventId>(['chubin', 'anzang', 'libei', 'pochou', 'gaizang', 'shengji', 'fuzang']);

// ---------------------------------------------------------------- 真灭没、日月食、地空（D-0026 第 3、4 条，16B-25）
export { miemoOf } from './astro'; // 1.39.0：挪到 astro.ts，《玉匣记》受封也用（yuxiaji 引 b050 会循环）
/** 日月食（D-0026 第 4 条）：这天办事地能看见的那一次（看不见的不忌）；办事地不在 16 个城市里的，返回 seen:null（只提醒）。 */
const eclipse = (f: DayFacts, c: B5Ctx) => eclipseOn(f.date, c.zone || BEIJING);
const eclSay = (f: DayFacts, c: B5Ctx) => eclipse(f, c).filter((e) => e.seen).map((e) => `${e.k}（${cityName(c.zone || BEIJING)}能看见）`).join('、');
/** 地空（书页 560–561，安葬）：年支分八组起数，正月起逐月减一，当月逢起数、＋8、＋16、＋24 的农历日（./data B050-q89-zhoutang.json 地空年例）。 */
const DIKONG = (ZT as unknown as { 地空年例: { start: Record<string, number[]> } }).地空年例.start;
export const dikong = (f: DayFacts) => {
  const g = Object.keys(DIKONG).find((k) => k.includes(f.yearZhi))!;
  return (f.lunarDay - DIKONG[g][m0(f)] + 80) % 8 === 0;
};

// ---------------------------------------------------------------- 各事忌例表
type JItem = { name: string; grade: string; months?: (string | string[])[]; kind?: string; rule?: string };
const JE = (JILI as unknown as { events: Record<string, { items: JItem[] }> }).events;
const Q7E = (Q7 as unknown as { events: Record<string, { items: JItem[] }> }).events;
/**
 * 起基定磉表下几行没写级别词，按行名、原文定（书页 434–437）：日月食「能见地区凶」、四离四绝名「凶日」、真灭没「从俗深忌此」。
 * 「说明」「注」行是书的按语，不当忌项。
 */
const TEXT_GRADE: Record<string, string> = { 日月食日: '能见地区凶（从俗）', 四离凶日: '凶日（从俗）', 四绝凶日: '凶日（从俗）', 真灭没日: '从俗深忌此' };
const Q46T = Object.fromEntries(
  (Q46 as unknown as { tables: { id: string; rows: { name: string; note: string; months: string[] }[]; text_rows: { name: string; note: string; text: string }[] }[] }).tables.map((t) => [
    t.id,
    [...t.rows.map((r) => ({ name: r.name, grade: r.note, months: r.months })), ...t.text_rows.map((r) => ({ name: r.name, grade: r.note || TEXT_GRADE[r.name] || '', rule: r.text }))],
  ]),
) as Record<string, JItem[]>;
/**
 * 上册各事忌例表（1.31.0，D-0027 第 1 条，R-YXJ-1U0-001）：./data/B050-s1-jili.json、B050-s1-hunyin.json（书页 80–116）、B050-s2-jiaqu.json（书页 237–245），
 * 都是 docs/sources/data 的逐字节副本（tests/rule-1310.test.ts）。行名去掉「（右）」「·第1栏」这类栏注，同名几栏合一条；格里「卯日」去「日」字；原印疑误按 printed.read 改读。
 */
type S1Tbl = { id: string; kind: string; rows: { key: string; grade?: string | null; cells: string[] }[]; printed?: { row: string; col: string; read: string }[] };
const S1T = Object.fromEntries([...(S1J as unknown as { tables: S1Tbl[] }).tables, ...(S1H as unknown as { tables: S1Tbl[] }).tables].map((t) => [t.id, t])) as Record<string, S1Tbl>;
const MON = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const s1Items = (...ids: string[]): JItem[] =>
  ids.flatMap((id) => {
    const t = S1T[id];
    return t.rows.map((r) => {
      const name = r.key.replace(/（[^）]*）$|·.*$/, '');
      if (t.kind === 'list') return { name, grade: r.grade ?? r.cells[0], rule: r.cells[r.cells.length - 1] };
      const cells = r.cells.map((c, i) => t.printed?.find((x) => x.row === r.key && x.col === MON[i])?.read ?? c);
      return { name, grade: r.grade ?? '', months: cells.map((c) => c.split('、').map((x) => x.replace(/^(.)日$/, '$1'))) };
    });
  });
const S2E = (S2J as unknown as { jili: { name: string; grade: string; months?: (string | string[])[]; every_month?: string[]; kind?: string; rule?: string }[] }).jili.map(
  (r): JItem => ({ name: r.name, grade: r.grade, kind: r.kind === '地支' || r.kind === '干支' || r.kind === '农历日' ? undefined : r.kind, ...(r.months ? { months: r.months } : r.every_month ? { months: Array(12).fill(r.every_month) } : { rule: r.rule }) }),
);
/** 冠笄表书页 97 的真灭没只写在注里（俗忌勿用），补成一条。 */
const GUANJI_MIEMO: JItem = { name: '真灭没', grade: '俗忌勿用', rule: '朔日逢角宿、望日逢亢宿；弦日逢虚宿、晦日逢娄宿；盈日逢牛宿、虚日逢鬼宿' };
const CAIYI_T = s1Items('caiyi-jili', 'caiyi-jili-2', 'huoxing-caiyi');
const ZHENGRONG_T = s1Items('zhengrong-jili');
const ANCHUANG_T = s1Items('anchuang-jili-1', 'anchuang-jili-2', 'anchuang-jili-3', 'anchuang-jili-4', 'anchuang-jili-5');
/** 木马杀、斧头杀、鲁班刀砧书注「俗忌造床」，只算造床，不算安床（书页 111）。 */
const ZAOCHUANG_ONLY = /^(木马杀|斧头杀|鲁班刀砧)$/;
/** 各事用哪张表（1.30.0：营造各事整张接入，D-0026 第 1 条；新入口第 5 条）。 */
const SRC: Partial<Record<EventId | 'gongde', JItem[]>> = {
  pochou: JE['破土'].items, gaizang: JE['修坟添葬'].items, fuzang: JE['修坟添葬'].items, shoumu: JE['合寿木'].items, shengji: JE['开生坟'].items, chuling: JE['除灵罢服'].items, xietu: JE['安龙谢土'].items, chengfu: JE['成服'].items, shigu: JE['破土启攒'].items,
  anling: JE['安灵'].items, rulian: JE['入殓'].items, chubin: JE['移柩'].items, anzang: JE['安葬'].items, libei: JE['安葬'].items, hulingcuo: JE['糊灵厝'].items, rulingcuo: JE['入灵厝'].items, gongde: JE['做功德'].items,
  famu: Q46T.famu, jiama: Q46T.famu, chuhuo: Q46T.chuhuo, chaiwu: Q46T.chaixie, dongtu: Q46T.dongtu, pingji: Q46T.dongtu, dingsang: Q46T.dingsang, shangliang: Q46T.shangliang, shuzhu: Q46T.shangliang, gaiwu: Q46T.gaiwu, banjia: Q46T.ruzhai,
  anmen: Q7E['安门'].items, kaigou: Q7E['放水'].items, anzao: Q7E['作灶'].items, jizao: Q7E['作灶'].items, chuanjing: Q7E['穿井'].items, andui: Q7E['安碓磨'].items, cangku: Q7E['造仓库'].items, zuoce: Q7E['开厕'].items,
  majiu: Q7E['造六畜椆'].items, niulan: Q7E['造六畜椆'].items, zhujuan: Q7E['造六畜椆'].items, qinshe: Q7E['造六畜椆'].items, yangzhan: Q7E['造六畜椆'].items,
  kaitang: Q7E['开凿池塘'].items, zhuangxiu: Q7E['修宅'].items, xiufang: Q7E['修宅'].items, anji: Q7E['安机器经络'].items, kaiye: Q7E['开市营业'].items,
  // 1.31.0（D-0027 第 1 条）：上册各事
  dinghun: s1Items('liuli-ji-80', 'liuli-ji-83', 'liuli-ji-84', 'liuli-ji-84-list'), caiyi: CAIYI_T, caishouyi: CAIYI_T, guanji: [...s1Items('guanji-jili'), GUANJI_MIEMO],
  titou: ZHENGRONG_T, titai: ZHENGRONG_T, anchuang: ANCHUANG_T.filter((it) => !ZAOCHUANG_ONLY.test(it.name)), zaochuang: ANCHUANG_T.filter((it) => ZAOCHUANG_ONLY.test(it.name)), jiaqu: S2E,
};
/** 同说、ACT 查表时几件同表的事共用一组键。 */
const GRP: Partial<Record<EventId, string>> = { caishouyi: 'caiyi', titai: 'titou', majiu: 'chulan', niulan: 'chulan', zhujuan: 'chulan', qinshe: 'chulan', yangzhan: 'chulan', xiufang: 'zhuangxiu', libei: 'anzang' };
/**
 * 入灵厝瘟入日乙栏四月印「廿六」，照瘟出日减三推作「廿七」（D-0026 第 5 条）。
 * 造六畜椆刀砧冬三月：1.32.0（D-0028 Q110 选 B）起照数据的核定读法「申、酉」判（books/B050/yiwu.md T05），不再钉原印「午、酉」。
 */
const FIX_CELL: Record<string, Record<number, string>> = {
  '入灵厝|瘟入日|1': { 3: '廿七' },
};

/** 表里名目合并：书中四离、四绝几页名目互换，日子相同，合成一条；真灭没、日月食各表写法不一。 */
const norm = (n: string) => (/^四(离|绝)|^四绝离|^四离绝/.test(n) ? '四离四绝' : /^真灭没/.test(n) ? '真灭没' : /^(日月食|日食月食)/.test(n) ? '日月食' : /^(二至二分|二分二至|分至日)$/.test(n) ? '分至日' : n);
const cellsOf = memo((v: string | string[] | undefined) => (v == null ? [] : (Array.isArray(v) ? v : [v]).flatMap((x) => x.split(/[\s/]+/)).filter((x) => x && !x.startsWith('○') && !x.startsWith('（'))));
function cellHit(it: JItem, f: DayFacts, col: number, tbl: string): boolean {
  // 1.32.0（D-0028 Q87 选 B）：杨公忌是农历月日之忌（D-0019、各书一致），表里这一项按农历月取列——D-0025「农历日按节令月取」的例外
  const mi = /^杨公忌/.test(it.name) ? Math.abs(f.lunarMonth) - 1 : m0(f);
  const fix = FIX_CELL[`${tbl}|${it.name}|${col}`]?.[mi];
  const xs = fix ? cellsOf(fix) : cellsOf(it.months?.[mi]);
  const chouOnly = /^丑日|^季月丑日/.test(it.grade); // 红纱「丑日大忌／丑日则凶／季月丑日方忌」：只季月丑日（正红纱）
  return xs.some((x) => {
    if (chouOnly && x !== '丑') return false;
    if (lunarNo(x) > 0) return lunarNo(x) === f.lunarDay;
    if (it.kind === '天干') return x === f.gan;
    if (it.kind === '年支') return false;
    return x.length === 1 ? x === f.zhi : x === f.ganzhi;
  });
}
const DATUI: [number, string][] = [[1, '子'], [3, '未'], [5, '午'], [9, '酉'], [11, '卯'], [13, '寅'], [17, '丑'], [21, '子'], [25, '戌'], [27, '卯'], [29, '申']];
const FUDUAN = '虚斗室女箕房角张鬼觜胃壁';
/** 倒家杀（书页 445，按年干）：甲己年庚午、乙庚年甲申、丙辛年戊戌、丁壬年壬子、戊癸年甲寅（印「甲寅」，按前四项每隔十四日之例应作丙寅，存疑照录）。 */
const DAOJIA = ['庚午', '甲申', '戊戌', '壬子', '甲寅'];
const ganGroup = (g: string) => '甲乙丙丁戊己庚辛壬癸'.indexOf(g) % 5;
/** 按规则文字判的几样（表里没有逐月值）；时辰类在 b050Hour，周堂、主事、胎神等另算，返回 null。 */
function ruleHit(it: JItem): Hit | null {
  const n = norm(it.name);
  if (/^横天朱雀(十七|廿五)?$/.test(it.name) && !it.months) return ((d) => (f: DayFacts) => f.lunarDay === d)(it.name.endsWith('廿五') ? 25 : 17);
  if (/^土王用|^土用事|^土王用事后/.test(it.name)) return (f) => f.tuWang;
  if (it.name === '天牛守冢') return (f) => [1, 3, 5, 6, 7, 9].includes(f.monthNo);
  if (/^(罗天)?大退(日|（罗天大退）)?$|^罗天大退$/.test(it.name)) return (f) => DATUI.some(([d, z]) => d === f.lunarDay && z === f.zhi);
  if (n === '四离四绝') return (f) => !!f.siLiJue;
  if (n === '分至日') return (f) => ['春分', '秋分', '夏至', '冬至'].includes(f.jieqi);
  if (it.name === '二分日') return (f) => f.jieqi === '春分' || f.jieqi === '秋分';
  if (it.name === '二至日') return (f) => f.jieqi === '夏至' || f.jieqi === '冬至';
  if (/^气往亡/.test(it.name)) return (f) => isQiWang(f);
  if (n === '真灭没') return (f, c) => !!miemoOf(f, c.zone || BEIJING);
  if (n === '日月食') return (f, c) => eclipse(f, c).length > 0;
  if (it.name === '地空') return dikong;
  if (it.name === '伏断') return (f) => FUDUAN[ZHI.indexOf(f.zhi)] === f.xiu;
  if (it.name === '惊走日') return (f) => (f.lunarMonthDays === 30 ? [5, 17, 29] : [8, 20]).includes(f.lunarDay);
  if (it.name === '倒家杀') return (f) => DAOJIA[ganGroup(f.yearGan)] === f.ganzhi;
  if (/八座/.test(it.name) && it.kind === '年支') return (f) => ZHENG_BAZUO[f.yearZhi] === f.ganzhi;
  return null;
}

/** 不当日子忌项的行：时辰（b050Hour）、周堂与门光星（另算）、主事本命（相主扶山）、胎神（下面 EXTRA）、阉畜（不是建栏）、书的按语。 */
const SKIP = /时$|时（|周堂|门光星|赤眼图|主事|胎神|牛神出入|血忌|血支|安后土|落枕空|上马杀|^注/;
/**
 * 只对表里某几件事的行（书中原注）：伐木架马表「木马（架马不用）」「天火（做梁不用）」只算起工架马（做梁属起工；AI 推定，R-YXJ-1T0-001），
 * 「朱雀巽（惟忌入山）」「四离绝（俗忌入山）」只算伐木；作灶表「只忌祀灶」三项只算祭灶，其余只算安灶。
 * 搬家入宅表的往亡、归忌、气往亡：1.26.0–1.28.0 创始人已定搬家逢这三样降一等（server/zonghe.ts wangGuiDown），这里不重算（请创始人确认，R-YXJ-1T0-001）。
 */
function keep(ev: EventId | 'gongde', it: JItem): boolean {
  if (ev === 'famu' || ev === 'jiama') return it.name === '木马' || it.name === '天火' ? ev === 'jiama' : it.name === '朱雀巽' || it.name === '四离绝' ? ev === 'famu' : true;
  if (ev === 'anzao' || ev === 'jizao') return (it.grade === '只忌祀灶') === (ev === 'jizao');
  if (ev === 'banjia') return !/^(往亡|归忌|气往亡)/.test(it.name);
  // 1.31.0 嫁娶（书页 237–245）：往亡、气往亡已按 D-0023 降一等（server/zonghe.ts wangGuiDown）；月厌、厌对、披麻、咸池、拦路虎、人隔、翻弓、约绞、自缢、白虎中、阴阳差错
  // 早已是婚嫁提醒（server/yuxiaji.ts judgeMarriage）；「吉多可用、从俗少忌」一类本书自己说可用，只记资料不提醒（候选 S2-01h）；周堂杀维持旧口径（D-0025）
  if (ev === 'jiaqu') return !/^(往亡|气往亡|月厌|厌对|披麻|咸池|拦路虎|人隔|翻弓|天罡约绞|河魁约绞|自缢|白虎中|阳差|阴错|死别|天地荒芜|天寡|地寡|无翘|天争雄|地争雄|月忌|杨公忌|八专|四忌|四穷|离别|五墓|四离绝|八节)/.test(it.name);
  return true;
}

/**
 * 另有一部书同说（逐对核过，1.29.0 见 2026-12-12、1.30.0 见 2026-12-14 两轮；出处与短引见 docs/rules/candidates/B050-TONGSHUO.md）。键：入口（或 GRP 组）|条目名。
 * 只部分日子同说的写函数；书相反的、要按事目归类才成立的不算同说（D-0025 追加）；修坟天牛守冢第十二轮回归后创始人定为不同说。
 */
const XJ = '《协纪辨方书》', YJ = '《永吉通书》', AT = '《鳌头通书》', XG = '《象吉通书》', XZ = '《选择》', YX = '《玉匣记》', LK = '《星历考原》', ZJ = '《造命宗镜集》';
const single = (s: string) => (f: DayFacts) => (f.monthNo % 2 === 1 ? s : null); // 天火子卯午酉旧表只单月（子、午日）与本书同
const ALSO: Record<string, string | ((f: DayFacts) => string | null)> = {
  // ---- 1.29.0（D-0025）
  'pochou|土瘟日': `${YX}${YJ}`, 'pochou|土王用事': XJ,
  'gaizang|土府': `${XJ}${YJ}`, 'gaizang|土符': YJ, 'gaizang|土瘟': XG, 'gaizang|正四废': XJ,
  'shoumu|受死': `${YX}${YJ}${AT}`, 'shoumu|重丧': `${YX}${YJ}${AT}`, 'shoumu|鲁班': `${YJ}${AT}`, 'shoumu|刀砧': `${YJ}${AT}`, 'shoumu|火星': `${YJ}${XG}`,
  'shoumu|木呼': (f) => (f.monthNo === 4 && f.ganzhi === '戊戌' ? null : `${AT}${XZ}`),
  'shoumu|天火': single(`${YJ}${AT}`),
  'shengji|受死': `${YX}${AT}`, 'shengji|重丧': `${YX}${AT}`, 'shengji|土瘟': XG,
  'chuling|大重日': `${AT}${XG}（重复即巳亥）`, 'chuling|重复日': `${AT}${XG}（名为重丧）`,
  'chengfu|月破': `${AT}${XJ}${XZ}`, 'chengfu|大重日': `${AT}${XG}（重复即巳亥）`, 'chengfu|复日': `${AT}${XG}（名为重丧）`,
  'xietu|受死': XZ, 'xietu|天狗': XZ,
  'shigu|土府日': `${XJ}${YJ}`, 'shigu|土符日': YJ, 'shigu|土瘟日': XG, 'shigu|月破': `${XJ}${YJ}`,
  'shigu|大重日': YJ, 'shigu|三丧': YJ, 'shigu|重丧': `${XJ}${YJ}`,
  'chubin|月破': YJ, 'chubin|大重日': YJ, 'chubin|重丧': YJ,
  // ---- 1.30.0（D-0026 第 1、3、5 条；2026-12-14 核）
  // 真灭没（他书写灭没六条，「弦」兼上下弦，与本书逐条同）
  'jiama|真灭没': YX, 'shangliang|真灭没': `${YJ}${XG}`, 'shuzhu|真灭没': XG, 'banjia|真灭没': `${XG}${ZJ}`, 'cangku|真灭没': `${YJ}${AT}`,
  'anzang|真灭没': AT, 'shengji|真灭没': `${AT}${XG}`, 'shoumu|真灭没': XG, 'gongde|真灭没': `${XG}${AT}（设斋建醮）`,
  'zhujuan|真灭没': XG, 'qinshe|真灭没': XG,
  'gongde|受死': `${XG}${YJ}${AT}${XZ}`, 'gongde|天狗': `${YJ}（设斋建醮）`, 'gongde|遊祸': `${YJ}（设斋建醮）`, // 寅日只祭祀条说，按事目归类算不同说（30-13）
  // 伐木、架马
  'jiama|正四废': `${YX}${YJ}${AT}${XG}${XZ}`, 'jiama|木马': `${YX}${YJ}${AT}${XG}`,
  // 拆屋
  'chaiwu|受死日': XZ, 'chaiwu|土府日': XJ,
  // 动土、平基
  'dongtu|受死日': `${YJ}${XG}${AT}`, 'dongtu|土符日': `${XJ}${YJ}${XG}${AT}`, 'dongtu|土瘟日': `${YX}${YJ}${XG}`, 'dongtu|正四废': `${XJ}${YJ}${XG}`, 'dongtu|黄帝死': `${YX}${YJ}${AT}`,
  'dongtu|土公忌': `${YJ}（称土公死）`, 'dongtu|地囊日': XJ,
  'pingji|受死日': `${XZ}${AT}${YJ}`, 'pingji|土符日': `${XZ}${AT}${YJ}`, 'pingji|土瘟日': `${YX}${XZ}${YJ}`, 'pingji|正四废': `${XZ}${YJ}`, 'pingji|土公忌': `${YJ}（称土公死）`, 'pingji|黄帝死': `${YX}${YJ}`,
  'pingji|地囊日': (f) => (({ 1: ['庚子', '庚午'], 2: ['癸丑'], 3: ['甲子'], 4: ['己卯'] } as Record<number, string[]>)[f.monthNo]?.includes(f.ganzhi) ? `${XZ}${YJ}` : null),
  // 定磉
  'dingsang|月建日': `${YJ}${AT}${XG}${XZ}`, 'dingsang|受死日': `${YJ}${AT}${XG}`, 'dingsang|正四废': `${YX}${YJ}${AT}${XZ}`,
  // 上梁、竖柱
  'shangliang|正四废': `${XJ}${YX}${YJ}${XG}${XZ}`, 'shuzhu|正四废': `${XJ}${XZ}${XG}`,
  // 盖屋
  'gaiwu|受死日': `${XG}${XZ}`, 'gaiwu|天火日': XJ, 'gaiwu|彭祖忌': `${XJ}${YJ}${XG}${XZ}`, 'gaiwu|正四废': `${XG}${XZ}`, 'gaiwu|火星日': `${YJ}${XG}${XZ}`, 'gaiwu|赤帝死': `${AT}${XZ}`,
  'gaiwu|八风日': (f) => ((SEASON(f) === 0 && f.ganzhi === '丁巳') || (SEASON(f) === 2 && f.ganzhi === '丁亥') || (SEASON(f) === 3 && f.ganzhi === '甲寅') ? null : YJ), // 冬甲寅要把《永吉》重出的甲辰读作甲寅才同，存疑按不同说（30-48）
  // 搬家入宅
  'banjia|受死日': `${AT}${XG}`, 'banjia|天火日': single(`${YJ}${AT}`), 'banjia|横天朱雀': `${XG}${AT}`, 'banjia|正绝烟': YJ,
  'banjia|瓦陷日': `${AT}${XG}${ZJ}`, 'banjia|杨公忌': `${AT}${XG}`, 'banjia|正四废': `${XJ}${YJ}${XG}${XZ}`, 'banjia|火星日': `${YJ}${XG}${XZ}`, 'banjia|二分日': `${XJ}（二分二至不注般移）`, 'banjia|二至日': `${XJ}（二分二至不注般移）`,
  // 安门
  'anmen|月破': `${YJ}${XG}${ZJ}`, 'anmen|受死': `${YJ}${XG}`, 'anmen|天火': single(`${YJ}${ZJ}`), 'anmen|灭门': AT, 'anmen|门大夫死': `${YJ}${XG}${XZ}${YX}`, 'anmen|正四废': `${YJ}${XG}${ZJ}`, 'anmen|火星': `${YJ}${XG}${ZJ}`,
  // 开沟（放水）
  'kaigou|土符': `${XJ}${LK}`, 'kaigou|土府': `${XJ}${LK}`, 'kaigou|月破': `${XJ}${LK}`, 'kaigou|受死': XZ, 'kaigou|土瘟': XZ, 'kaigou|月闭': `${XJ}${LK}（闭日）`, 'kaigou|地囊': XJ, 'kaigou|正四废': `${XJ}${XZ}`, 'kaigou|土王用事后': XJ,
  // 安灶、祭灶
  'anzao|月破': `${YJ}${AT}${XG}${XZ}${ZJ}`, 'anzao|受死': `${AT}${XG}${XZ}`, 'anzao|天火': single(`${YJ}${ZJ}`), 'anzao|彭祖百忌（丙丁日）': `${XG}${XZ}`, 'anzao|拆灶凶日': `${XZ}${ZJ}`, 'anzao|修灶凶日': XZ,
  'anzao|太微宫': ZJ, 'anzao|正四废': `${YJ}${XG}${XZ}${ZJ}`, 'anzao|火星': `${YJ}${ZJ}`,
  'jizao|百忌（寅日）': LK, 'jizao|天狗': `${LK}${XZ}`, 'jizao|游祸': LK,
  // 穿井
  'chuanjing|受死': `${YJ}${XZ}${AT}`, 'chuanjing|土府': `${XJ}${LK}${AT}${YJ}`, 'chuanjing|土符': `${XJ}${LK}${AT}${YJ}`, 'chuanjing|土瘟': `${YJ}${XZ}${ZJ}${AT}`, 'chuanjing|闭日': `${XJ}${LK}${AT}${YJ}`,
  'chuanjing|正四废': `${XJ}${YJ}${XZ}${ZJ}`, 'chuanjing|地囊': XJ, 'chuanjing|泉闭竭': `${YJ}${XZ}`, 'chuanjing|泉闭': (f) => (f.ganzhi === '壬辰' ? null : `${YJ}${XZ}`), 'chuanjing|土王用事后': XJ,
  // 安碓磨
  'andui|土府': `${XJ}${LK}${YJ}${AT}`, 'andui|土符': `${XJ}${LK}${YJ}${AT}`, 'andui|土瘟': AT, 'andui|土王用事后': `${XJ}${LK}`,
  // 造仓库
  'cangku|受死': `${XZ}${AT}`, 'cangku|死神': `${XJ}（平日、死神）`, 'cangku|天火': single(`${YJ}${AT}`), 'cangku|九空': `${XJ}${LK}`, 'cangku|小耗': `${XJ}${YJ}${AT}${XZ}`, 'cangku|土府': XJ, 'cangku|土符': XJ,
  'cangku|月虚': `${XJ}${YJ}${XZ}`, 'cangku|四方耗': AT, 'cangku|四耗': `${XJ}${YJ}${XZ}`, 'cangku|四穷': XJ, 'cangku|火星': `${YJ}${XZ}`, 'cangku|土用事': XJ, 'cangku|正四废': `${XJ}${YJ}${XZ}`,
  // 作厕
  'zuoce|受死': XG, 'zuoce|收日': XG,
  // 建畜栏
  'chulan|受死': `${YJ}${AT}${XZ}${XG}`, 'chulan|刀砧': (f) => (f.monthNo >= 10 && f.zhi === '午' ? null : `${YJ}${AT}`), 'chulan|九空': (f) => (f.monthNo <= 4 ? `${YJ}${AT}` : null),
  'chulan|大杀': `${YJ}${AT}${XZ}（名为飞廉）`, 'zhujuan|天狗食畜': XG, 'chulan|天瘟': `${YJ}${AT}`, 'chulan|惊走日': `${YJ}${XG}`, 'majiu|六畜瘦日': `${YJ}（作马枋）`,
  'chulan|瘟星入': (f) => (f.lunarDay === [6, 5, 3, 25, 24, 23, 20, 27, 17, 13, 12, 11][m0(f)] ? `${YJ}${AT}${XZ}` : null),
  'chulan|瘟星出': (f) => (f.monthNo !== 3 && f.monthNo !== 11 && f.lunarDay === [9, 8, 6, 28, 27, 26, 23, 30, 20, 16, 15, 14][m0(f)] ? AT : null), // 三月存疑、十一月原缺（30-126）
  // 开池塘
  'kaitang|受死': `${YJ}${XG}${XZ}${AT}`, 'kaitang|土瘟': `${YJ}${YX}${XG}${XZ}`, 'kaitang|执日': AT, 'kaitang|天罡': YX, 'kaitang|河魁': YX,
  'kaitang|地耗': (f) => (f.monthNo === 2 || f.monthNo === 8 ? null : XG), 'kaitang|九空': (f) => (f.monthNo <= 4 ? `${YJ}${AT}` : null), 'kaitang|天休废': XG,
  'kaitang|天百穿': (f) => ([1, 3, 5, 13, 16, 17, 19, 27, 29, 30].includes(f.lunarDay) ? `${AT}${YJ}` : null), 'kaitang|正四废': XJ,
  // 室内装修、修方（修宅）
  'zhuangxiu|月建': XJ, 'zhuangxiu|土符': XJ, 'zhuangxiu|正四废': XJ, 'zhuangxiu|火星': `${AT}（修盖屋宇）`,
  // 安装机器
  'anji|庚日': `${XJ}${ZJ}${XG}${YX}`, 'anji|受死': `${AT}${XG}${XZ}`, 'anji|月破': `${XJ}${ZJ}${XZ}${XG}`, 'anji|执日': `${ZJ}${XG}`, 'anji|收日': `${XJ}${ZJ}${XG}`,
  'anji|蚩尤': `${AT}${XG}`, 'anji|荒芜': `${AT}${YJ}`, 'anji|伏断': `${YJ}${XG}`, 'anji|正四废': XJ,
  // 开业
  'kaiye|平日': `${XJ}${ZJ}${AT}`, 'kaiye|收日': `${XJ}${ZJ}${AT}`, 'kaiye|闭日': `${XJ}${ZJ}${AT}`, 'kaiye|财离': `${YJ}${AT}`, 'kaiye|九空': XJ, 'kaiye|小耗': `${XJ}${YJ}`, 'kaiye|流财': YJ,
  'kaiye|四耗': `${XJ}${YJ}${AT}`, 'kaiye|四穷': `${XJ}${YJ}${AT}`, 'kaiye|亡赢失本': AT, 'kaiye|五墓': XJ, 'kaiye|长星': AT, 'kaiye|短星': AT, 'kaiye|四方耗': AT, 'kaiye|正四废': XJ,
  // ---- 1.31.0（D-0027 第 1 条；2026-12-14 核，TONGSHUO 31-1～31-45）。没列的俗忌是只本书说（裁衣真灭没、日月食，理发天瘟、受死等）
  'dinghun|月破日': `${YX}${XJ}${LK}${AT}${XG}${XZ}`, 'dinghun|受死日': `${XZ}${AT}${XG}`, 'dinghun|人民离': `${AT}${XG}${XJ}`,
  'caiyi|受死日': `${YJ}${AT}${XG}`, 'caiyi|正四废': `${XJ}${YJ}${AT}${XG}${XZ}${ZJ}`, 'caiyi|长星日': `${YX}${AT}${YJ}${LK}${XZ}${ZJ}`, 'caiyi|短星日': `${YX}${AT}${LK}${XZ}${ZJ}`,
  'guanji|受死日': `${AT}${XG}${XZ}`, 'guanji|彭祖忌': `${YX}${XJ}${LK}${YJ}${AT}${XG}${XZ}${ZJ}`, 'guanji|蚩尤日': `${YJ}${AT}${XG}`, 'guanji|正四废': `${XJ}${AT}${XG}`,
  'guanji|火星日': `${YJ}${AT}${XG}`, 'guanji|真灭没': `${AT}${XG}`,
  // 理发与剃胎头同一判定（1.22.0 起剃胎头沿用理发剃头；1.24.0 起两件的《鳌头》一票都按卷三「小兒剃頭」篇），同说也一样算（GRP titai→titou）
  'titou|月破日': `${AT}${YJ}${XJ}${XZ}`, 'titou|月建日': `${AT}${YJ}${XJ}${LK}${XZ}`, 'titou|天瘟日': AT, 'titou|人神日': (f) => (f.lunarDay === 15 ? `${XJ}${LK}${YJ}${AT}` : XJ),
  'titou|受死日': AT, 'titou|丁凶日': `${YX}${XJ}${LK}${XZ}${AT}${YJ}`,
  'anchuang|月破日': `${YX}${XJ}${YJ}${AT}${XG}${XZ}`, 'anchuang|受死日': `${YJ}${AT}${XG}${XZ}`, 'anchuang|彭祖忌': `${YX}${XJ}${LK}${AT}${XZ}`,
  'anchuang|阳差日': `${XZ}（阴阳错）`, 'anchuang|阴错日': `${XZ}（阴阳错）`, 'anchuang|火星日': `${AT}${XZ}`, 'anchuang|人民离': YJ,
  'zaochuang|木马杀': `${AT}${XG}`, 'zaochuang|斧头杀': `${AT}${XG}`, 'zaochuang|鲁班刀砧': `${XG}${AT}`,
  'jiaqu|月破日': `${XJ}${YJ}${AT}${XG}${XZ}${ZJ}`, 'jiaqu|归忌日': `${LK}${AT}${XZ}${ZJ}`, 'jiaqu|受死日': `${YJ}${AT}${XG}${XZ}`,
  'jiaqu|彭祖忌': `${YX}${XJ}${LK}${YJ}${AT}${XG}${XZ}${ZJ}`, 'jiaqu|人民离': `${YJ}${AT}${XG}${XZ}${ZJ}`, 'jiaqu|正四废': XJ,
};
/** 书说相反（他书说这天宜这件事或明说不忌）：只提醒。值是页面上接在「说忌某日，」后面的半句。 */
const OPPOSITE: Record<string, string> = {
  'kaitang|开日': '《玉匣记》说开池塘正宜开日', 'anji|平日': '《玉匣记》说装机器正宜平日',
  'famu|四离四绝': '《协纪辨方书》说伐木不忌', 'chaiwu|四离四绝': '《协纪辨方书》说拆屋不忌',
  // 30-17、30-22：《协纪》四废条也说不忌伐木、破屋坏垣（与四离四绝同一依据），两书相反只提醒（请创始人确认）
  'famu|正四废': '《协纪辨方书》说伐木不忌', 'chaiwu|正四废': '《协纪辨方书》说拆屋不忌',
  'pingji|土公死': '《玉匣记》《鳌头通书》都说平地基宜用乙未日', // 《选择》《象吉通书》的平基宜日也列乙未
  // 1.31.0（TONGSHUO 31-*）：《协纪》四废条说不忌整容、剃头，与伐木、拆屋同一依据，两书相反只提醒（AI 推定，请创始人确认）
  'titou|正四废': '《协纪辨方书》说剃头不忌', 'gongde|正四废': '《协纪辨方书》说祭祀不忌', 'xietu|寅日': '《永吉通书》《鳌头通书》说祭土神宜用寅日',
};
/**
 * 创始人逐条另定（D-0025、D-0026）：
 * 入殓、出殡三丧降一等（D-0025 第 13 条）；安葬开日、每月十七、月杀降一等，四季八座不能用（第 5 条）；
 * 正四废在开业、安灶、穿井、池塘、仓库、厕所、畜栏、装机器不能用（第 8 条）；畜栏破群日不能用（第 8 条）；
 * 做功德填了过世的人时巳亥、三丧、重丧（重复日）、鬼哭、鼓轮杀只提醒（ZHENGLI 16A-19「按建议执行」）。
 */
const SIFEI_EV = ['kaiye', 'anzao', 'chuanjing', 'kaitang', 'cangku', 'zuoce', 'chulan', 'anji'];
const ACT: Record<string, Act> = {
  'rulian|三丧': 'down', 'chubin|三丧': 'down',
  'anzang|开日': 'down', 'anzang|横天朱雀十七': 'down', 'anzang|月杀': 'down', 'anzang|四季八座': 'veto',
  ...Object.fromEntries(SIFEI_EV.map((e) => [`${e}|正四废`, 'veto' as Act])),
  'chulan|破群': 'veto',
  'gongde|鼓轮杀': 'note', 'gongde|大重日': 'note', 'gongde|三丧': 'note', 'gongde|重复日': 'note', 'gongde|鬼哭': 'note',
  'dingsang|剑削血刃': 'note', 'dingsang|鲁班跌蹼杀': 'note', // 书注「以方论方、以日论日，吉多可用」
  // 1.31.0：开星日书注「俗忌合帐」，裁衣（含裁寿衣）不合帐，只提醒；六礼荒芜「季月方凶」与死别、人隔同列可制一类，只提醒（AI 推定，R-YXJ-1U0-001）
  'caiyi|开星日': 'note', 'dinghun|荒芜日': 'note',
};
/** 没写三级用语、按书注只提醒的（1.31.0）：安床卧尸（漳州、泉州两表各重其一）、离巢（三合主用）。 */
const SAN_EV: Record<string, San> = {
  'anchuang|卧尸日': '制', 'anchuang|离巢日': '制',
  // 嫁娶日食月食「凡事均不取」不带「俗」字，按大忌：办事地能看见的不能用（候选 S2-01d）
  'jiaqu|日月食': '大',
};
/** 天贼、地贼的制法（书页 81–82）要逐日找丙时、明星时、娄金狗时，和时辰盘的好坏不是一回事，不替人点名哪个时辰。 */
const ZEI = '要请懂行的人挑时辰化解';
/** 只提醒的几样另写的整句（1.31.0）。 */
const TIP_EV: Record<string, Item['tip']> = {
  天贼日: (f) => `这天逢天贼日：书上说${f.gan === '丙' ? '又正好是丙日，这个忌轻一些' : f.xiu === '娄' ? '又正好是娄宿值日，这个忌轻一些' : ZEI}，只提醒（等级不变）`,
  卧尸日: (f) => `这天逢卧尸日：${['酉申未午巳辰卯寅丑子亥戌', '子酉未申巳辰卯寅丑午戌亥'].map((t, i) => (t[m0(f)] === f.zhi ? ['漳州', '泉州'][i] : '')).filter(Boolean).join('、')}一带安床很讲究避开这天，只提醒（等级不变）`, // 两地两行各重其一（书页 111）：写明是哪一地的
  开星日: () => '这天逢开星日：书说只忌合帐（缝帐子），裁衣不忌，只提醒',
  朱雀坤: (f) => `这天逢朱雀入坤宫：书上说对公公不利；公公不在世的不忌${deShen(f).includes('天德') ? '，这天有天德，也能化解' : '危昴胃毕'[SEASON(f)] === f.xiu ? '，这天是凤凰日，也能化解' : ''}，只提醒`,
};
/** 「不宜哭泣」这类不是三级用语的，只提醒。 */
const NOTE_ONLY = new Set(['除灵罢服|辰日']);
/** 表里名目的白话叫法。 */
const SAY: Record<string, Item['say']> = {
  大重日: '大重日（巳亥日）', 重日: '重日（巳亥日）', 复日: '复日（与重丧同表）', 重复日: '重复日（与重丧同表）', 土王用: '土王用事后', 土用事: '土王用事后', 辰日: '辰日（书说不宜哭泣）',
  四离四绝: (f) => (f.siLiJue ?? '四离四绝日').replace(/（明日(\S+)）/, '（明天$1）'),
  真灭没: (f, c) => `真灭没日（${miemoOf(f, c.zone || BEIJING)}）`,
  日月食: (f, c) => eclSay(f, c),
  分至日: (f) => `${f.jieqi}日（二分二至）`, 二分日: (f) => `${f.jieqi}日（二分）`, 二至日: (f) => `${f.jieqi}日（二至）`,
  土公死: '乙未土公死日', 土公忌: '癸未土公忌日', 土公葬: '癸未土公葬日', 黄帝死: '戊午黄帝死日', 赤帝死: '丁巳赤帝死日', 黑帝死: '甲戌黑帝死日', 灶君死: '壬子灶君死日',
  门大夫死: '庚寅门大夫死日', 门大夫葬: '甲辰门大夫葬日', 月建日: '月建日（土府）', 彭祖忌: (f) => `${f.zhi}日（彭祖百忌「${pengzu(f).zhi.split('，')[0]}」）` /* 第二十轮：原写死「午日」，嫁娶（亥）、冠笄（丑）、安床（申）也这么写 */, '彭祖百忌（丙丁日）': (f) => `${f.gan}日（彭祖百忌）`,
  '百忌（寅日）': '寅日（彭祖百忌，只忌祭灶）', 红纱日: '正红纱（季月丑日）', 红纱: '正红纱（季月丑日）', 横天雀: '横天朱雀（廿五）', 横天朱雀十七: '横天朱雀（十七）', 横天朱雀廿五: '横天朱雀（廿五）',
  大杀: '大杀（飞廉）', 气往亡日: '气往亡日', 往亡: '往亡日', 归忌: '归忌日', 倒家杀: '倒家杀（按年干）', 天兵日: '天兵日', 地空: '地空日', 卯日: '卯日（穿井大忌）', 庚日: '庚日（彭祖百忌「庚不经络」）',
  拆灶凶日: '拆灶凶日（拆旧灶才论）', 修灶凶日: '修灶凶日',
};
/** 安葬表的横天朱雀、平基、竖柱等按表里那一行判；各事的特别说法。 */
/** 创始人另定等级的那几样，页面上的级别词沿用 1.29.0 的说法（安葬开日书列大忌，D-0025 第 5 条定降一等）。 */
const GRADE_EV: Record<string, string> = { 'anzang|开日': '开星凶日，安葬亦忌', 'libei|开日': '开星凶日，安葬亦忌' };
const SAY_EV: Record<string, Item['say']> = { 'anzang|三丧': '三丧日', 'libei|三丧': '三丧日', 'shangliang|横天朱雀': '横天朱雀（初九）', 'shuzhu|横天朱雀': '横天朱雀（初九）', 'dongtu|土府日': '土府日（月建）', 'pingji|土府日': '土府日（月建）' };
const keyOf = (ev: string, n: string) => [`${ev}|${n}`, ...(GRP[ev as EventId] ? [`${GRP[ev as EventId]}|${n}`] : [])];
const look = <T,>(m: Record<string, T>, ev: string, n: string): T | undefined => keyOf(ev, n).map((k) => m[k]).find((x) => x !== undefined);

// ---------------------------------------------------------------- 营造、开业等另补（表外的几样；周堂类 D-0025 追加最多降一等）
const TIANGOU = (f: DayFacts) => ZHI[(m0(f) + 4) % 12] === f.zhi;
const YOUHUO = (f: DayFacts) => '巳寅亥申'[m0(f) % 4] === f.zhi;
const DUIHUANG = new Set(['乙丑', '己巳', '壬申', '癸未', '丙戌', '庚寅', '丁酉', '庚子', '甲辰', '辛亥', '乙卯', '戊午']);
/**
 * 入宅周堂（书页 459，16 日一轮）、安香周堂（8 日一轮）：书里吉凶用圈点标，页面只说「值凶」。周堂类（安香、安门、开市）最多降一等，他书同说也不升为不能用（D-0025 追加）；
 * 入宅周堂第十二轮回归后改只提醒、不降等（D-0025 追加：搬家候选过少）。
 */
const ZT_CAP = '周堂是轮值俗例，最多降一等';
const RUZHAI_ZT = { 30: '清道阶徙盛亡福严福耗武民王离财刑', 29: '王民武耗福严福亡盛徙阶道清刑财离' } as Record<number, string>;
const ANXIANG_ZT = { 30: '安利天害杀富师灾', 29: '天利安灾师富杀害' } as Record<number, string>;
export const ruzhaiZt = (f: DayFacts) => RUZHAI_ZT[f.lunarMonthDays === 30 ? 30 : 29][(f.lunarDay - 1) % 16];
export const anxiangZt = (f: DayFacts) => ANXIANG_ZT[f.lunarMonthDays === 30 ? 30 : 29][(f.lunarDay - 1) % 8];
/** 安门、开市周堂（书页 469、537，8 日一轮）。 */
const MEN_ZT = { 30: ['舜相', '自如', '债木', '财帛', '兴旺', '争讼', '平等', '福寿'], 29: ['财帛', '债木', '自如', '舜相', '福寿', '平等', '争讼', '兴旺'] } as Record<number, string[]>;
export const menZt = (f: DayFacts) => MEN_ZT[f.lunarMonthDays === 30 ? 30 : 29][(f.lunarDay - 1) % 8];
/** 倒栏杀（书页 517，按年干，牛马猪羊鸡）；《永吉》卷十、《鳌头》卷四「倒栏煞定局」同支、各取五虎遁的那一个干支。 */
const DAOLAN: Record<string, [string, string[]]> = {
  牛: ['巳未酉亥丑', ['己巳', '癸未', '丁酉', '辛亥', '乙丑']],
  马: ['戌子寅辰午', ['甲戌', '戊子', '庚寅', '甲辰', '戊午']],
  猪: ['卯巳未酉亥', ['丁卯', '辛巳', '乙未', '己酉', '癸亥']],
  羊: ['亥丑卯巳未', ['乙亥', '己丑', '辛卯', '乙巳', '己未']],
  鸡: ['丑卯巳未酉', ['丁丑', '己卯', '癸巳', '丁未', '辛酉']],
};
const daolan = (chu: string): Item => ({
  name: '倒栏杀', grade: '俗忌（书页 517）', san: '俗', say: `倒栏杀（${chu}）`,
  hit: (f) => DAOLAN[chu][0][ganGroup(f.yearGan)] === f.zhi,
  also: (f) => (DAOLAN[chu][1][ganGroup(f.yearGan)] === f.ganzhi ? `${YJ}${AT}` : null),
});
/** 六畜胎神（书页 517，修拆勿用）：牛二、八月占栏；羊正、六、十二月；猪正、二、十一、十二月；马新造不忌（只提醒）。他书牛、马全同，猪十一月、羊十二月不同。 */
const taishen = (chu: string, months: number[], diff: number[]): Item => ({
  name: `${chu}胎神`, grade: '修拆勿用', san: '俗', say: `${chu}胎神占栏`, hit: (f) => months.includes(f.monthNo), also: (f) => (diff.includes(f.monthNo) ? null : YJ),
});
/** 修栏凶日（书页 516，大忌勿用）：正二三月子戌亥、四五六月丑寅卯、七八九月辰巳午、十至十二月未申酉——表里已有，这里不另列。 */
/** 牛神出入（书页 516）：三月初一出栏宜修作，九月初一入栏不宜修作；书没写级别词，只提醒（AI 推定在栏时段为九月初一至三月初一，R-YXJ-1T0-001）。 */
const NIUSHEN: Item = { name: '牛神在栏', grade: '九月初一入栏，不宜修作', san: '制', hit: (f) => Math.abs(f.lunarMonth) >= 9 || Math.abs(f.lunarMonth) <= 2, tip: () => '牛神农历九月初一进栏、三月初一出栏，这天牛神在栏里，书上说不宜修牛栏、盖牛栏（书没写轻重，只提醒）' };
/** 冰消瓦解（书页 446–447，按年支起例）：「大忌上梁」；天空日（443–444）「单忌上梁，宜金火日制」。 */
const BX = (Q46 as unknown as { bingxiao_wajie: { table: Record<string, Record<string, Record<string, string[]>>> }; tiankong: { table: Record<string, Record<string, string[]>> } });
const grpOf = (t: Record<string, unknown>, z: string) => Object.keys(t).find((k) => k.includes(z))!;
const bingxiao = (f: DayFacts) => { const c = BX.bingxiao_wajie.table[grpOf(BX.bingxiao_wajie.table, f.yearZhi)][String(f.monthNo)]; return [...c.瓦解, ...c.冰消].some((x) => lunarNo(x) === f.lunarDay); };
const tiankong = (f: DayFacts) => BX.tiankong.table[grpOf(BX.tiankong.table, f.yearZhi)][String(f.monthNo)].some((x) => lunarNo(x) === f.lunarDay);
/** 纳采周堂（书页 73，8 日一轮）：大月「贵昌旺杀禄富成杀」、小月「富禄杀旺昌贵杀成」，值杀凶。 */
const NACAI_ZT = { 30: '贵昌旺杀禄富成杀', 29: '富禄杀旺昌贵杀成' } as Record<number, string>;
export const nacaiZt = (f: DayFacts) => NACAI_ZT[f.lunarMonthDays === 30 ? 30 : 29][(f.lunarDay - 1) % 8];
/** 安床周堂（书页 116，8 日一轮）：大月「平富疾凶地倒安病」、小月「地凶疾富平病安倒」，疾、凶、倒、病四位凶。 */
const ANCHUANG_ZT = { 30: '平富疾凶地倒安病', 29: '地凶疾富平病安倒' } as Record<number, string>;
export const anchuangZt = (f: DayFacts) => ANCHUANG_ZT[f.lunarMonthDays === 30 ? 30 : 29][(f.lunarDay - 1) % 8];
/** 纳婿周堂（书页 209–210，./data B050-s2-jiaqu.json zhoutang_naxu）：大月初二行原印「灶」，据《永吉》《鳌头》读作姑（use）。 */
type NaxuPos = { pos: number; zhi: string; mark: string; zhu: string };
const NAXU = (S2J as unknown as { zhoutang_naxu: { big: NaxuPos[]; small: NaxuPos[] } }).zhoutang_naxu;
/** 各位的注语说成白话（翁、姑是长辈；原注见 zhu）。 */
const NAXU_SAY: Record<string, string> = {
  新人入门姑人勿见: '进门时家里的女长辈先避开，别照面', 新人入门翁人勿见: '进门时家里的男长辈先避开，别照面',
  大门楣高悬红彩吉: '在大门楣上高挂红彩就吉', 新人入门灶口遮掩: '进门时把灶口遮一下', 新人入门厨门遮掩: '进门时把厨房门遮一下',
  此日不宜嫁娶勿用: '小月轮到这一格，书上说要避开', 此例过泥勿拘其疵: '大月轮到这一格，书上说不必拘泥',
};
const NAXU_WHO = '只管招女婿，收养孩子的不用理会；招女婿的，';
export const naxuZt = (f: DayFacts): NaxuPos => {
  const p = (f.lunarMonthDays === 30 ? NAXU.big : NAXU.small)[(f.lunarDay - 1) % 8];
  return f.lunarMonthDays === 30 && p.pos === 2 ? { ...p, zhi: '姑' } : p;
};
const EXTRA: Partial<Record<EventId | 'gongde', Item[]>> = {
  // 1.31.0（D-0027 第 2 条，R-YXJ-1U0-002）：纳采周堂、纳婿周堂值凶最多降一等；安床周堂只提醒（一个月里约一半日子都这样）
  dinghun: [{ name: '纳采周堂', grade: ZT_CAP, san: '俗', act: 'down', hit: (f) => nacaiZt(f) === '杀', say: '纳采周堂值杀' }],
  anchuang: [{ name: '安床周堂', grade: '凶位', san: '俗', act: 'note', hit: (f) => '疾凶倒病'.includes(anchuangZt(f)), tip: (f) => `这天安床周堂值「${anchuangZt(f)}」，不太好；一个月里约一半日子都这样，只提醒（等级不变）` /* 第九轮 z10-T1：化解办法（贴黄纸）只印核对单资料，见 ziliaoOf */ }],
  yangzi: [
    // 1.32.0（D-0028 Q105 选 B）：入口不分收养、入赘，值夫也只提醒，入赘的自己避开
    { name: '纳婿周堂值夫', grade: ZT_CAP, san: '俗', act: 'note', hit: (f) => naxuZt(f).zhi === '夫', tip: () => `这天纳婿周堂值「夫」，${NAXU_WHO}避开这天，只提醒（等级不变）` },
    { name: '纳婿周堂', grade: '少避', san: '制', hit: (f) => naxuZt(f).zhi !== '夫' && naxuZt(f).mark !== '○', tip: (f) => `这天纳婿周堂值「${naxuZt(f).zhi}」，${NAXU_WHO}${NAXU_SAY[naxuZt(f).zhu] ?? `书上注「${naxuZt(f).zhu}」`}，只提醒（等级不变）` },
  ],
  // D-0025 第 7 条：祭祀拜神补天狗、游祸（《鳌头》原文已列，本书给逐月值），不能用；填了过世的人时改按做功德整表（下面 itemsOf）
  jisi: [{ name: '天狗', grade: '俗忌不用', san: '俗', hit: TIANGOU, also: AT }, { name: '游祸', grade: '俗忌不用', san: '俗', hit: YOUHUO, also: AT }],
  banjia: [
    { name: '入宅周堂', grade: '俗忌', san: '俗', act: 'note', hit: (f) => '徙亡耗离刑'.includes(ruzhaiZt(f)), also: YJ, say: '入宅周堂值凶', tip: (f) => `这天入宅周堂值「${ruzhaiZt(f)}」（凶位，《永吉通书》也这样排）；周堂是按日子轮着排的老俗，只提醒（等级不变）` },
  ],
  chuhuo: [{ name: '安香周堂', grade: ZT_CAP, san: '俗', act: 'down', hit: (f) => '害杀灾'.includes(anxiangZt(f)), also: `${YJ}${AT}`, say: '安香周堂值凶' }],
  shangliang: [
    { name: '冰消瓦解', grade: '大忌上梁', san: '大', hit: bingxiao, say: '冰消瓦解日（按年支起例）' },
    { name: '天空日', grade: '单忌上梁，宜金火日制', san: '制', hit: tiankong },
  ],
  // D-0025 第 15 条：开沟、穿井的土王用事（本书放水、穿井表没列，第七期总说「四立前约十八日交土王用事后」；《协纪》开渠穿井同说）
  kaigou: [{ name: '土王用事后', grade: '俗忌勿用', san: '俗', hit: (f) => f.tuWang, also: XJ }],
  chuanjing: [{ name: '土王用事后', grade: '俗忌勿用', san: '俗', hit: (f) => f.tuWang, also: XJ }],
  chaiwu: [{ name: '太岁堆黄年', grade: '忌拆卸', san: '俗', hit: (f) => DUIHUANG.has(f.yearGanzhi) }],
  xiufang: [{ name: '太岁堆黄年', grade: '忌修方修填', san: '俗', hit: (f) => DUIHUANG.has(f.yearGanzhi) }],
  // 安门周堂债木、争讼（书页 469「债木、争讼凶」；1.29.0 只做争讼，1.30.0 补债木；《永吉》门楼债不星日同说，但周堂类最多降一等）
  anmen: [{ name: '安门周堂值债木、争讼', grade: ZT_CAP, san: '俗', act: 'down', hit: (f) => menZt(f) === '债木' || menZt(f) === '争讼', say: (f) => `安门周堂值「${menZt(f)}」` }],
  kaiye: [{ name: '开市周堂值债木、争讼', grade: ZT_CAP, san: '俗', act: 'down', hit: (f) => menZt(f) === '债木' || menZt(f) === '争讼', say: '开市周堂值凶' }],
  majiu: [daolan('马'), { name: '马胎神', grade: '新造不忌', san: '制', hit: (f) => [2, 5, 6, 8].includes(f.monthNo), say: '马胎神' }],
  niulan: [daolan('牛'), taishen('牛', [2, 8], []), NIUSHEN],
  zhujuan: [daolan('猪'), taishen('猪', [1, 2, 11, 12], [11])],
  qinshe: [daolan('鸡')],
  yangzhan: [daolan('羊'), taishen('羊', [1, 6, 12], [12])],
  // 安葬月杀「三德可解」：逢天德、月德不降（D-0025 第 5 条）——见 CUSTOM
};
/** 表里那一行另有条件的（覆盖逐月格）。 */
const CUSTOM: Record<string, Hit> = {
  // 整容剃头表（书页 102）丁凶日逐月格只写一个「丁」字：凡丁日（1.31.0）
  'titou|丁凶日': (f) => f.gan === '丁',
  'anzang|月杀': (f) => '丑戌未辰'[m0(f) % 4] === f.zhi && !deShen(f).some((d) => d === '天德' || d === '月德'),
  'gongde|鼓轮杀': (f) => cellsOf(JE['做功德'].items.find((x) => x.name === '鼓轮杀')!.months![m0(f)]).includes(f.ganzhi) || (GULUN_YEAR[Object.keys(GULUN_YEAR).find((k) => k.includes(f.yearZhi))!] ?? []).includes(f.ganzhi),
};
/** 鼓轮杀按年表（书页 575）。 */
const GULUN_YEAR: Record<string, string[]> = (JILI as unknown as { events: Record<string, { nian: Record<string, Record<string, string[]>> }> }).events['做功德'].nian['鼓轮杀（俗忌勿用）'];

const tableItems = new Map<string, Item[]>();
function itemsOf(ev0: EventId, c: B5Ctx): Item[] {
  // 做功德（ZHENGLI 16A-19）：祭祀拜神填了过世的人时按做功德整表
  const ev: EventId | 'gongde' = ev0 === 'jisi' && c.wang ? 'gongde' : ev0;
  const hit0 = tableItems.get(ev);
  if (hit0) return hit0;
  const tbl = SRC[ev];
  const tname = Object.entries(JE).find(([, v]) => v.items === tbl)?.[0] ?? ev;
  const tian = ev === 'fuzang';
  const out: Item[] = [];
  const cols = new Map<string, number>();
  for (const it of tbl ?? []) {
    if (SKIP.test(it.name) || it.grade === '说明' || !keep(ev, it)) continue;
    if (/八座/.test(it.name) && it.kind === '年支' && (BAZUO_EV.has(ev as EventId) || ev === 'xietu' || ev === 'shigu')) continue; // 正八座另算
    const n = norm(it.name);
    const col = cols.get(it.name) ?? 0;
    cols.set(it.name, col + 1);
    const san = NOTE_ONLY.has(`${tname}|${it.name}`) || look(OPPOSITE, ev, n) ? '制' : it.name === '地空' ? '制' : look(SAN_EV, ev, n) ?? sanOf(it.grade, tian);
    if (!san) continue;
    const custom = look(CUSTOM, ev, n);
    const hit: Hit | null = custom ?? (it.months ? (f) => cellHit(it, f, col, tname) : ruleHit(it));
    if (!hit) continue;
    const prev = out.find((x) => x.name === n);
    if (prev) { const h0 = prev.hit; prev.hit = custom ?? ((f, cc) => h0(f, cc) || hit(f, cc)); continue; } // 两栏合一条
    out.push({
      name: n, grade: GRADE_EV[`${ev}|${n}`] ?? it.grade, san, hit, also: look(ALSO, ev, n), act: look(ACT, ev, n),
      say: SAY_EV[`${ev}|${n}`] ?? SAY[n], ...(TIP_EV[n] ? { tip: TIP_EV[n] } : {}),
    });
  }
  if (BAZUO_EV.has(ev as EventId) || ev === 'xietu' || ev === 'shigu') out.push(ev === 'shigu' ? { ...bazuo('破土勿用'), san: '俗', act: undefined } : bazuo(tian ? '修添俱忌' : '大忌勿用'));
  out.push(...(EXTRA[ev] ?? []));
  if (ev === 'anmen') out.push(...ANKAN);
  tableItems.set(ev, out);
  return out;
}
/** 页面上的等级原词：去掉录文的校记（「印……（应为……）」「书页……」「……列合格」），只留书里的级别词。 */
export const gradeShow = (g: string) => g.replace(/^印「[^」]*」（应为([^）]+)）$/, (_, x: string) => `俗忌${x}`).replace(/（[^）]*(书页|列|印|合格|格)[^）]*）/g, '').trim();
const sayOf = (it: Pick<Item, 'name' | 'say'>, f: DayFacts, c: B5Ctx) => (typeof it.say === 'function' ? it.say(f, c) : it.say ?? it.name);
/** 安砛（门前台阶、门槛石；书页 460–461）作安门附注（ZHENGLI 16C-11）：安门表没列、安砛表另忌的几样只提醒，不改安门等级。 */
const ANKAN: Item[] = Q46T.ankan
  .filter((it) => ['四离四绝', '真灭没', '月建日'].includes(norm(it.name)) || /^冰消瓦碎$/.test(it.name))
  .reduce<Item[]>((acc, it) => {
    const n = norm(it.name);
    if (acc.some((x) => x.name === `安砛${n}`)) return acc;
    const hit = it.months ? (f: DayFacts) => cellHit(it, f, 0, 'ankan') : ruleHit(it)!;
    return [...acc, { name: `安砛${n}`, grade: it.grade, san: '制' as San, hit, tip: (f: DayFacts, c: B5Ctx) => `要是同一天安门前台阶（门砛），台阶还忌${sayOf({ name: n, say: SAY[n] }, f, c)}，只提醒` }];
  }, []);

/** 同一个名目，别的日子几部书同说不能用、这天只这一部书算的，写明为什么轻一些（看 ALSO 的逐日写法）。 */
const LONE = (it: Item, f: DayFacts): string => (typeof it.also !== 'function' ? '' : /^天火/.test(it.name) ? '（「天火日」别的书不排在这天）' : it.name === '泉闭' ? `（「泉闭日」别的书没列${f.ganzhi}日）` : '');
/** 只提醒的那几样书上怎么说：书注麟符、凤符可制的写出用什么符，没有能照做的办法的只说「不算大忌」（三级里最轻的一级，不说「能化解」：动土的事几条叠起来照样降等），写「吉多可用」「权用」的照实说。 */
const howOf = (it: Item, f: DayFacts): string => {
  const g = it.grade;
  if (/不宜哭泣/.test(g)) return '只是不宜哭泣';
  if (/新造不忌/.test(g)) return '旧马棚先别修拆，新盖的不忌';
  if (/季月方凶/.test(g)) return `三、六、九、十二月才算凶，这个月${f.monthNo % 3 ? '不算' : '正是'}`;
  if (it.act === 'note' && /^俗忌/.test(g)) return '按老习俗要避';
  if (/微嫌/.test(g)) return '按老习俗稍有一点忌讳';
  if (/宅旺/.test(g)) return '宅子本来就兴旺的，照样能用';
  const s = SEASON(f);
  if (/丙/.test(g) && f.gan !== '丙' && f.xiu !== '娄') return ZEI;
  if (/[麟鳳凤]/.test(g) && (/虎/.test(it.name) ? '井尾牛壁' : '危昴胃毕')[s] !== f.xiu && !/天狗/.test(it.name)) return `要用${/虎/.test(it.name) ? '麒麟' : '凤凰'}符化解`;
  // 水制、金火制这类没有普通人能照做的办法；已经碰上丙日、麒麟日、天德的也一样，只说轻重。离巢「三合主用」四字书里没解释，不转述
  if (/制(?!化权)|可解|进补|便可取用|三合/.test(g)) return '不算大忌';
  return /权/.test(g) ? '不得已时也能用' : '别的方面都好就能用';
};
/** 只提醒的几样合成一句：怎么化解的、吉利多就能用的、另一部书说不忌的分开说（页面文字；raw 里接在「细看：」后面，say.ts 去掉前面的名单）。 */
const noteSayOf = (xs: { nm: string; how: string; opp?: string }[]): string => {
  const nmSay = (n: string) => n.replace(/（(?:书说不宜哭泣|与重丧同表)）/, '').replace(/^(朱雀|白虎)([中乾坎兑巽])$/, '$1入$2宫').replace(/^正四废$/, '正四废日');
  const by = (k: 'how' | 'opp', rows: typeof xs) => [...new Set(rows.map((x) => x[k]!))].map((v) => [[...new Set(rows.filter((x) => x[k] === v).map((x) => nmSay(x.nm)))], v] as const);
  const hows = by('how', xs.filter((x) => !x.opp));
  const opps = by('opp', xs.filter((x) => x.opp));
  return [
    ...hows.map(([n, v], i) => `${i > 1 ? '还有' : i ? '又逢' : '《剋择讲义》说这天逢'}${n.join('、')}，${v}`),
    ...opps.map(([n, v], i) => (hows.length || i ? `这天又是${n.join('、')}，书上也忌，但${v}` : `这天是${/土公死日$/.test(n[0]) ? `${n[0].slice(0, 2)}日，《剋择讲义》说是土公死日、要忌` : `${n.join('、')}，《剋择讲义》说忌`}，${v}`)),
  ].join('；');
};

/** 某事某天按《剋择讲义》三级：veto（不能用）、down（降一等）、notes（只提醒）。说明文字已写成页面用的白话。c：办事地时区、填没填过世的人。 */
export function b050Of(event: EventId, f: DayFacts, c: B5Ctx = {}): { veto: string[]; down: string[]; notes: string[]; noteSay: string; tips: string[]; solo: boolean } {
  const items = itemsOf(event, c);
  const veto: string[] = [];
  const down: string[] = [];
  const notes: string[] = [];
  const tips: string[] = [];
  const said: Parameters<typeof noteSayOf>[0] = [];
  let solo = true, lone = '';
  for (const it of items) {
    if (!it.hit(f, c)) continue;
    const nm = sayOf(it, f, c);
    // 日月食（D-0026 第 4 条）：办事地看不见的不忌；办事地不在 16 个城市里的只提醒
    if (it.name === '日月食') {
      const es = eclipse(f, c);
      if (es.some((e) => e.seen === null)) { tips.push(`这天有${es.map((e) => e.k).join('、')}，书上说看得见的地方忌办，看不见就不忌；留意一下办事的地方看不看得见（只提醒）`); continue; }
      if (!es.some((e) => e.seen)) continue;
    }
    const also = typeof it.also === 'function' ? it.also(f) : it.also ?? null;
    let act = it.act ?? sanji(it.san, also);
    // 1.40.0（D-0035 F01 ①、F02 B，R-YXJ-2D0-001）：归忌对婚嫁回到 D-0023 第 3 点——只提醒（《协纪》卷十归忌只忌般移、远回，不忌嫁娶）
    if (event === 'jiaqu' && /^归忌/.test(it.name)) { tips.push('归忌日：这部书列为嫁娶俗忌；官修《协纪辨方书》说归忌只忌搬家、远行回家，不忌嫁娶，只提醒'); continue; }
    // 杨公忌综合评级已另降一等（D-0019 第 2 条），本书只说时不再降（同说照样不能用）
    if (it.name === '杨公忌' && act === 'down') { tips.push(`这天逢杨公忌，不宜用`); continue; }
    const g = gradeShow(it.grade);
    if (act === 'veto') veto.push(also && it.san === '俗' ? `${nm}（${g}，${also}也这么说）` /* 第二十轮 M1：不说「本书」 */ : `${nm}（${g}）`);
    // 他书也说、创始人定最多降一等的（安香周堂）：写明他书也说，「只这一部书说」不用（第十二轮回归 j2-4）
    else if (act === 'down') { if (also) solo = false; down.push(also ? `${nm}（${also}也说，${g}）` : `${nm}（${g}）`); lone ||= also ? '' : LONE(it, f); }
    else if (it.tip) tips.push(it.tip(f, c));
    else { notes.push(nm); if (!/大退/.test(nm)) said.push({ nm, how: howOf(it, f), opp: look(OPPOSITE, event === 'jisi' && c.wang ? 'gongde' : event, it.name) }); }
  }
  if (lone) down.push(down.pop()!.replace(/（[^（）]*）$/, (x) => lone + x)); // 说明放在几个名目后面，不夹在中间
  // 白虎、朱雀「麟宿符制」「凤宿符制」（ZHENGLI 16B-40）：这天正是麒麟日、凤凰日的，说一句已可制
  const ssn = SEASON(f);
  if (notes.some((n) => /虎/.test(n)) && '井尾牛壁'[ssn] === f.xiu) tips.push(`这天是麒麟日（${'春夏秋冬'[ssn]}${f.xiu}宿值日），书说逢麒麟日可制白虎`);
  if (notes.some((n) => /朱雀/.test(n)) && '危昴胃毕'[ssn] === f.xiu) tips.push(`这天是凤凰日（${'春夏秋冬'[ssn]}${f.xiu}宿值日），书说逢凤凰日可制朱雀`);
  // 罗天大退（ZHENGLI 16B-43）：书说「伪退」，闽广一带避，浙皖等地不忌
  if (notes.some((n) => /大退/.test(n))) tips.push('大退日（罗天大退）：只有福建、广东一带避，多数地方不忌。书里说不是真的退气，别的方面都好就能用（只提醒）；《选择求真》也说不可靠'); // 第九轮 w5-T2
  // 1.32.0（D-0028 Q79）：《选择求真》的反方说明（等级照本书三级，不变）
  const all = [...veto, ...down, ...notes];
  if (all.some((n) => /绝烟/.test(n))) tips.push('「正绝烟火」：《剋择讲义》说忌，《选择求真》说是「以伪传伪」，还说有名家砌灶专挑这种日子（绝处逢生），只说明');
  if (all.some((n) => /红纱|红沙/.test(n))) tips.push('「红纱日」：《剋择讲义》说忌，《选择求真》说是后人附会、不可靠，只说明'); // 第九轮 F2（x6-T3）：不再「《剋择讲义》：红纱：」两个冒号连着；页顶也会列，不说「这天」
  if (all.some((n) => /披麻/.test(n))) tips.push('「披麻日」：《剋择讲义》说忌，《选择求真》说是后人附会、不可靠，只说明');
  // 古墓杀（第十、十一期各山小注「此忌祖坟傍附而葬，他事不忌」）：附葬祖坟填了坟的坐向才提醒（D-0026 第 5 条）
  if (event === 'fuzang' && c.fen) tips.push(...zuoxiangNotes('fuzang', c.fen, c.jian, f).filter((x) => x.includes('古墓杀')));
  return { veto: [...new Set(veto)], down: [...new Set(down)], notes: [...new Set(notes.filter((n) => !/大退/.test(n)))], noteSay: noteSayOf(said), tips: [...new Set(tips)], solo };
}
export const B050_BOOK = '《剋择讲义》';
/** 综合评级「为什么」里的两句（server/zonghe.ts）；src/domain/plain.ts tierTrace 按句尾「，不宜」「，降一等」认。 */
export const b050Why = (b: ReturnType<typeof b050Of>) => [
  ...(b.veto.length ? [`${B050_BOOK}：这天逢${b.veto.join('；')}，不宜`] : []),
  ...(b.down.length ? [`${B050_BOOK}${b.solo ? '（只这一部书说）' : ''}：这天逢${b.down.join('；')}，降一等`] : []),
];
/** 只提醒的那几样（选日子详情「留意」）。 */
export const b050Note = (b: ReturnType<typeof b050Of>) => [
  ...(b.notes.length ? [`${B050_BOOK}：这天逢${b.notes.join('、')}，细看：${b.noteSay}，只提醒（等级不变）`] : []),
  ...b.tips.map((t) => (t.includes(B050_BOOK) ? t : `${B050_BOOK}：${t}`)), // 句子里已点了书名的不再挂「《剋择讲义》：」
];
/**
 * 订婚纳采的槟榔杀日（1.31.0，D-0027 第 6 条，候选 S1-09；书页 86–89「女命十二地支与十二地支日吉凶论」）：
 * 正槟榔杀＝女命三合局死墓绝三支，槟榔三杀＝本命三杀支，盘隔山杀；只提醒，嫁娶不算（N4）。
 */
export function binlangDay(bride: string, dayZhi: string): string | null {
  const row = S1T['nvming-zhi-ri'].rows.find((r) => r.key === `${bride}女`);
  const v = row?.cells[ZHI.indexOf(dayZhi)];
  return v && /槟榔|盘隔山/.test(v) ? v : null;
}

// ---------------------------------------------------------------- 本命（1.31.0，D-0027 第 3、5 条，R-YXJ-1U0-003、005）
/**
 * 本命三杀（申子辰命杀未……，嫁娶便例要诀「正三杀」，书页 77–78）：订婚、裁衣、理发书写「三杀大忌不用」——不能用；
 * 冠笄、安床、嫁娶写「非真亦少用」——降一等（书页 68、76、91、95、98、101）。裁寿衣同裁衣，剃胎头同理发。
 */
const SANSHA_ACT: Partial<Record<EventId, Act>> = { dinghun: 'veto', caiyi: 'veto', caishouyi: 'veto', titou: 'veto', titai: 'veto', guanji: 'down', anchuang: 'down', jiaqu: 'down' };
type FX = { 妻星: Record<string, string>; 天官: Record<string, string>; 正冲妻星: Record<string, string>; 正冲天官: Record<string, string>; 夫星: Record<string, string>; 天嗣: Record<string, string>; 正冲夫星: Record<string, string>; 正冲天嗣: Record<string, string> };
const FUXING = (S2J as unknown as { fuxing: { nan: FX; nv: FX } }).fuxing;
type Ming = { who: string; zhi: string; gz?: string; sex?: '男' | '女' };
const gzOf = (gz?: string, zhi?: string) => (gz && gz.length === 2 && (!zhi || gz[1] === zhi) ? gz : undefined);
/** 这件事看谁的生肖、生年：订婚、嫁娶看新人双方；安床看事主与女主人（乾造、坤造）；裁衣、冠笄、理发等看「为谁办」那一位（我家里的事主格）。 */
function mingsOf(ev: EventId, zhu?: Zhu, couple?: Couple): Ming[] {
  const out: Ming[] = [];
  if (ev === 'jiaqu' || ev === 'dinghun') {
    if (couple?.bride) out.push({ who: '女方', zhi: couple.bride, gz: gzOf(couple.brideGz, couple.bride), sex: '女' });
    if (couple?.groom) out.push({ who: '男方', zhi: couple.groom, gz: gzOf(couple.groomGz, couple.groom), sex: '男' });
  } else if (ev === 'anchuang') {
    // 乾造、坤造：两格都填了才当夫妻分男女（妻星、天官、天嗣要分男女；只填一格的不分，AI 推定）
    const two = !!(gzOf(zhu?.gz) && gzOf(zhu?.nv));
    if (gzOf(zhu?.gz)) out.push({ who: '事主', zhi: zhu!.gz![1], gz: zhu!.gz, ...(two ? { sex: '男' as const } : {}) });
    if (gzOf(zhu?.nv)) out.push({ who: '女主人', zhi: zhu!.nv![1], gz: zhu!.nv, ...(two ? { sex: '女' as const } : {}) });
  } else if (SANSHA_ACT[ev] && gzOf(zhu?.gz)) out.push({ who: '本人', zhi: zhu!.gz![1], gz: zhu!.gz });
  return out;
}
/**
 * 1.41.0（D-0037 Q5 B，R-YXJ-2E0-001）：女方办事那年满 50 周岁以上的，天嗣（正冲、偏冲）不看——不降不说。
 * 周岁＝办事日期所在年（立春起）减出生年（立春起）；差不到 18 的按再大一个甲子算（女主人、新娘不会是小孩）。
 * shortcut: 生日只存在设备上、服务器只有生年干支，当年生日前后可能差一岁；要精确到生日须由页面另传，等创始人要再做。
 */
const JZ60 = Array.from({ length: 60 }, (_, i) => '甲乙丙丁戊己庚辛壬癸'[i % 10] + '子丑寅卯辰巳午未申酉戌亥'[i % 12]);
export const TIANSI_AGE = 50;
export function tianSiOld(gz: string, f: Pick<DayFacts, 'yearGanzhi'>): boolean {
  const a = (JZ60.indexOf(f.yearGanzhi) - JZ60.indexOf(gz) + 60) % 60;
  return (a < 18 ? a + 60 : a) >= TIANSI_AGE;
}
const MU: Record<string, string> = { 申: '辰', 子: '辰', 辰: '辰', 寅: '戌', 午: '戌', 戌: '戌', 巳: '丑', 酉: '丑', 丑: '丑', 亥: '未', 卯: '未', 未: '未' };
/**
 * 某事某天按人的生肖、生年（《剋择讲义》乾坤二造忌例）：veto 不能用、down 降一等、notes 只提醒。
 * 本命三杀与回头贡杀要生肖；刑日又逢三杀、男命正冲妻星天官、女命天嗣要生年干支（D-0027 第 5 条：只在填了生年干支时算）。
 */
export function b050Ming(event: EventId, f: DayFacts, zhu?: Zhu, couple?: Couple): { veto: string[]; down: string[]; notes: string[] } {
  const veto: string[] = [];
  const down: string[] = [];
  const notes: string[] = [];
  const act0 = SANSHA_ACT[event];
  if (!act0) return { veto, down, notes };
  const yz = [f.yearZhi, f.monthZhi, f.zhi];
  for (const m of mingsOf(event, zhu, couple)) {
    const shu = `属${ANIMAL[m.zhi]}的${m.who}`;
    if (SANSHA[m.zhi] === f.zhi) {
      // 刑日又逢三杀，有贵人可解也不取（书页 49）
      if (m.gz && xingOf(m.zhi, f.zhi)) veto.push(`${shu}本命三杀日又相刑（${f.zhi}日，书说刑又逢三杀不取）`);
      else (act0 === 'veto' ? veto : down).push(`${shu}本命三杀（${f.zhi}日，${act0 === 'veto' ? '三杀大忌不用' : '三杀非真亦少用'}）`);
    }
    const ht = HUITOU[m.zhi];
    if (ht) {
      const have = [...ht].filter((x) => yz.includes(x));
      if (have.length === 3) veto.push(`${shu}回头贡杀（年月日${ht}三字全，大忌不用，吉不能抵制）`);
      else if (have.length === 2 && event !== 'jiaqu') notes.push(`年月日已有${have.join('')}，${shu}回头贡杀只差一字：时辰勿取${[...ht].find((x) => !yz.includes(x))}时`);
    }
    if (!m.gz || !m.sex) continue;
    const g = m.gz[0];
    const zhong = event === 'jiaqu' ? veto : down; // 嫁娶「正冲大忌」不能用；安床「正冲方忌」「偏冲亦忌」降一等（书页 76、101）
    if (m.sex === '男') {
      if (FUXING.nan.正冲妻星[g] === f.ganzhi) zhong.push(`男方${m.gz}命正冲妻星（${f.ganzhi}日）`);
      if (FUXING.nan.正冲天官[g] === f.ganzhi) zhong.push(`男方${m.gz}命正冲天官（${f.ganzhi}日）`);
      else if (CHONG[FUXING.nan.天官[g][1]] === f.zhi) down.push(`男方${m.gz}命偏冲天官（${f.zhi}日，偏冲亦忌）`);
    } else {
      const ts = FUXING.nv.天嗣[g];
      const kid = !tianSiOld(m.gz, f); // 1.41.0（D-0037 Q5）：过了生育年龄不看天嗣
      if (kid && FUXING.nv.正冲天嗣[g] === f.ganzhi) zhong.push(`女方${m.gz}命正冲天嗣（${f.ganzhi}日）`);
      else if (kid && CHONG[ts[1]] === f.zhi) (event === 'jiaqu' && '寅申巳亥'.includes(ts[1]) ? notes : down).push(`女方${m.gz}命偏冲天嗣（${f.zhi}日，${event === 'jiaqu' && '寅申巳亥'.includes(ts[1]) ? '天嗣落寅申巳亥，书说偏冲权用' : '偏冲亦忌'}）`);
      // 正冲夫星：裁决只点了妻星、天官、天嗣，夫星只提醒（AI 推定，R-YXJ-1U0-005）
      // 第八轮 R6-2（D-0035 F09 维持只提醒）：「书列大忌」却照推荐读着打架，说清官修的书不忌
      if (FUXING.nv.正冲夫星[g] === f.ganzhi) notes.push(`女方${m.gz}命正冲夫星（${f.ganzhi}日）：只这部书说冲夫星，官修的书不忌，留意即可`);
    }
  }
  // 裁寿衣（书页 91）：加忌三合入墓（按本人生年三合局的墓支日理解，AI 推定），宜娄宿
  if (event === 'caishouyi') {
    const m = mingsOf(event, zhu, couple)[0];
    if (m && MU[m.zhi] === f.zhi) notes.push(`${f.zhi}日是属${ANIMAL[m.zhi]}的本人三合入墓的日子：书说裁寿衣加忌三合入墓（只提醒）`);
    if (f.xiu === '娄') notes.push('这天娄宿值日，正适合裁寿衣');
  }
  return { veto: [...new Set(veto)], down: [...new Set(down)], notes: [...new Set(notes)] };
}

/** 今日页、详情的一句（D-0026 第 4 条）：「这天有月全食（北京能看见）」；看不见的也说一句，不改等级。 */
export function eclipseSay(date: string, zone = BEIJING): string | null {
  const es = eclipseOn(date, zone);
  if (!es.length) return null;
  const known = es[0].seen !== null;
  const city = known ? cityName(zone) : '';
  return `这天有${es.map((e) => e.k).join('、')}${known ? (es.some((e) => e.seen) ? `（${city}能看见）` : `（${city}看不见）`) : ''}`;
}

// ---------------------------------------------------------------- 时辰（D-0025 第 9 条；1.30.0 第 1 条「按事忌的时辰」）
const HOUR_GAN0: Record<string, number> = { 甲: 0, 己: 0, 乙: 2, 庚: 2, 丙: 4, 辛: 4, 丁: 6, 壬: 6, 戊: 8, 癸: 8 };
/** 五鼠遁时干。 */
export const hourGan = (dayGan: string, i: number) => '甲乙丙丁戊己庚辛壬癸'[(HOUR_GAN0[dayGan] + i) % 10];
/** 地兵时（五鼠遁见庚）：书页 396「见庚地兵勿动土」，破土表 555「大忌破土、修坟」，动土平基表「庚时不用」；附葬祖坟要破土，同修坟。 */
const DIBING = new Set<EventId>(['dongtu', 'pingji', 'pochou', 'shigu', 'gaizang', 'fuzang']);
/** 天兵时（五鼠遁见丙）：竖柱上梁表「大凶勿用」（445，竖柱与上梁同表，照表也算竖柱）；入殓「吉不能抵制」（550）。 */
const TIANBING = new Set<EventId>(['shangliang', 'shuzhu', 'rulian']);
/** 这件事这个时辰按《剋择讲义》另忌（判凶，日子等级不变）。i：子时 0 … 亥时 11。 */
export function b050Hour(event: EventId, dayGan: string, dayZhi: string, i: number): string | null {
  const g = hourGan(dayGan, i);
  if (DIBING.has(event) && g === '庚') return `地兵时（五鼠遁见庚）：《剋择讲义》大忌${event === 'gaizang' || event === 'fuzang' ? '破土、修坟' : event === 'pingji' ? '动土平基' : '动土、破土'}`;
  if (TIANBING.has(event) && g === '丙') return `天兵时（五鼠遁见丙）：《剋择讲义》${event === 'rulian' ? '入殓忌，吉不能抵制' : '大忌竖柱上梁'}`;
  if (event === 'kaiye' && (g === '壬' || g === '癸')) return '截路空（五鼠遁见壬癸）：《剋择讲义》俗忌开市';
  // 1.32.0（D-0028 Q92）：雷兵时与天兵、地兵同歌同法，书写「大忌修船」
  if (event === 'zaochuan' && g === '戊') return '雷兵时（五鼠遁见戊）：《剋择讲义》大忌修船';
  if (event === 'xietu' && ZHI[(ZHI.indexOf(dayZhi) + 11) % 12] === ZHI[i]) return '天狗下食时（日支前一位）：《剋择讲义》谢土俗忌';
  return null;
}

// ---------------------------------------------------------------- 当天回避（D-0025 第 18 条；1.30.0 加除灵周堂 16B-37）
const ZTD = ZT as unknown as {
  六十日的呼之人: { day: Record<string, string[]> };
  移柩周堂: Record<'大月' | '小月', Record<string, { zhi: string; ji: boolean; bi: string }>>;
  除灵周堂: Record<'大月' | '小月', Record<string, { zhi: string; ji: boolean; bi: string }>>;
};
const HUIBI_EV = new Set<EventId>(['rulian', 'chubin', 'anzang', 'chuling']);
/** 周堂里的单字称呼说成白话（第九轮 F1：「婿」「男」像漏字）。 */
const QIN: Record<string, string> = { 父: '父亲', 母: '母亲', 男: '儿子', 女: '女儿', 孙: '孙辈', 妇: '媳妇', 婿: '女婿' };
/**
 * 当天回避（只在师傅的日课单上印；家庭版详情只提一句、不点名，见 server/almanac.ts）：
 * 六十日的呼之人（书页 567，入殓、移柩、安葬之时少避片刻）；安葬掩土时太岁压某几岁（568）；出殡移柩周堂、除灵周堂值谁、谁回避（570–571、590–591）。
 */
export function huibiOf(event: EventId, f: DayFacts): string[] {
  if (!HUIBI_EV.has(event)) return [];
  const out: string[] = [];
  if (event !== 'chuling') {
    const act = event === 'rulian' ? '入殓' : event === 'chubin' ? '起棺移柩' : '下葬';
    const dh = ZTD.六十日的呼之人.day[f.ganzhi];
    if (dh?.length) out.push(`${dh.join('、')}年生的人${act}那一刻暂避片刻（老规矩叫「的呼」）`); // 第九轮 F1：括号里的名目说清是什么
  }
  if (event === 'anzang') out.push('掩土时七、十六、二十五、三十四、四十三、五十二岁的人避片刻（老规矩叫「太岁压」；再往上每加九岁也要避）'); // 原书后两数印作六十七、七十六（校勘只留在文档，R-YXJ-1S0-018）
  if (event === 'chubin' || event === 'chuling') {
    const tb = event === 'chubin' ? ZTD.移柩周堂 : ZTD.除灵周堂;
    const z = tb[f.lunarMonthDays === 30 ? '大月' : '小月'][LUNAR[f.lunarDay]];
    const nm = event === 'chubin' ? '移柩周堂' : '除灵周堂';
    const where = event === 'chubin' ? '（停柩在厅堂才论）' : '';
    if (z) out.push(z.ji ? `${nm}值「亡」：大吉，不必回避${where}` : `${nm}值「${QIN[z.zhi] ?? z.zhi}」：${z.bi.replace(/^仙命之(.)/, (_, w: string) => `过世的人的${QIN[w] ?? w}`)}${where}`); // 第九轮 F1：「婿」「男」说成女婿、儿子
  }
  // 1.32.0（D-0028 Q74 第 5、15 条）：葬日周堂（《永宁通书》《鳌头通书》，大月从父顺数、小月从母逆数），值到的那位下葬时回避片刻；除灵焚化回避（《臞仙肘后神枢》）
  if (event === 'anzang') {
    const who = (f.lunarMonthDays === 30 ? ['父', '男', '孙', '亡人', '女夫', '母', '女', '客'] : ['母', '女夫', '亡人', '孙', '男', '父', '客', '女'])[(f.lunarDay - 1) % 8];
    out.push(who === '亡人' ? '葬日周堂值「亡人」：吉，不必回避' : `葬日周堂值「${QIN[who === '女夫' ? '婿' : who] ?? who}」：下葬那一刻${({ 父: '父亲辈', 母: '母亲辈', 男: '儿子', 女: '女儿', 孙: '孙辈', 女夫: '女婿', 客: '来送葬的客人' } as Record<string, string>)[who]}暂避片刻`);
  }
  if (event === 'chuling') out.push('除灵焚化灵屋、灵位时，孕妇、产妇、出家人、守寡的人和孝子避开片刻（《臞仙肘后神枢》）');
  return out;
}
/**
 * 师傅核对单上的资料（ZHENGLI 16B-41、16C-05；只印核对单，不改判定）：
 * 安后土吉凶方（书页 595–596，以坟坐山为主）；大月建（620，「大忌修方、修坟」，逆布九宫）、小月建（621，「到此一宫杀小儿」）。
 * 震宫杀月（621–623，单忌上梁）与罗天退月（620）书里只给丙寅年一例、推法要再核，这一版不印（R-YXJ-1T0-009）。
 */
const GONG = ['', '坎（北）', '坤（西南）', '震（东）', '巽（东南）', '中宫（屋子中间）', '乾（西北）', '兑（西）', '艮（东北）', '离（南）'];
const GONG_NO: Record<string, number> = { 坎: 1, 坤: 2, 震: 3, 巽: 4, 中: 5, 乾: 6, 兑: 7, 艮: 8, 离: 9 };
const ZTX = ZT as unknown as { 安后土吉凶方: { shan: Record<string, Record<string, { fang: string; ji: boolean }>> }; 小月建: { yang: string[]; yin: string[] } };
export function ziliaoOf(event: EventId, f: DayFacts, fen?: string): string[] {
  const out: string[] = [];
  // 成服照礼不挑日子，规则里不判重丧；师傅第一眼就查这一条，核对单上照样写明（2026-12-30 盲审 y18）。月表同 yuxiaji.ts ZHONGSANG
  if (event === 'chengfu' && '甲乙戊丙丁己庚辛戊壬癸己'[f.monthNo - 1] === f.gan) out.push('这天是重丧日：成服照礼办，不挑日子；介意的另择一天');
  // 第九轮 z10-T1：安床周堂值凶的化解办法（原在「留意」里，住宿舍的人用不上），只印核对单
  if (event === 'anchuang' && '疾凶倒病'.includes(anchuangZt(f))) out.push(`安床周堂值「${anchuangZt(f)}」的化解：书说逢显星、曲星、传星或值日可制，没有就贴黄纸写「显曲传到此」（《剋择讲义》）`);
  if (fen && (event === 'anzang' || event === 'libei' || event === 'fuzang')) {
    const k = Object.keys(ZTX.安后土吉凶方.shan).find((x) => x.includes(fen));
    const t = k ? ZTX.安后土吉凶方.shan[k] : undefined;
    if (t) {
      const ji = Object.values(t).filter((x) => x.ji && x.fang !== '○').map((x) => x.fang);
      out.push(`安后土（坟前土地公）：坐${fen}山宜安在${ji.join('、')}方，其余方位不取，忌丑方（与后土相冲）（《剋择讲义》）`);
    }
  }
  if (event === 'gaizang' || event === 'xiufang' || event === 'fuzang' || event === 'shengji') {
    const start = '子午卯酉'.includes(f.yearZhi) ? GONG_NO.艮 : '辰戌丑未'.includes(f.yearZhi) ? GONG_NO.中 : GONG_NO.坤;
    const big = (((start - f.monthNo) % 9) + 9) % 9 + 1;
    const small = ('子寅辰午申戌'.includes(f.yearZhi) ? ZTX.小月建.yang : ZTX.小月建.yin)[f.monthNo - 1];
    out.push(`本月大月建在${GONG[big]}：《剋择讲义》大忌在这一方修方、修坟（新坟地、新下葬和别的事不忌）`);
    out.push(`本月小月建在${GONG[GONG_NO[small]]}：《剋择讲义》说这一方忌动（伤小孩）`);
  }
  return out;
}
/** 家庭版详情那一句（不点名年龄、生年）。 */
export const HUIBI_HOME = '老规矩：当天有几种生年、岁数的亲属在入殓、出殡、下葬那一刻要回避片刻（各家讲究不同，按自家习惯；在意的可以再请懂行的人看）'; // 第九轮 F1：选日子、分享、日课单同一说法
/** 除灵的家庭版那一句（D-0026，16B-37）。 */
export const HUIBI_HOME_CHULING = '老规矩：除灵当天按「除灵周堂」，有一位亲属要在门外、堂后或房里回避片刻（各家讲究不同，按自家习惯；在意的可以再请懂行的人看）';

// ---------------------------------------------------------------- 过世的人（D-0025 第 10、11 条）与坐向专忌（第 16 条）
type Xm = Record<string, string>;
const XMT = (XM as unknown as { xianming: Record<string, Xm> }).xianming;
/** 扫地空亡（落枕空）：落枕两支里纳音剋亡命的两个干支（书页 550、562–566）。 */
export const saodiOf = (wang: string): string[] => [XMT[wang]?.扫地空亡1, XMT[wang]?.扫地空亡2].filter(Boolean);
/** 亡命仙命表（书页 562–566）的某一栏。 */
export const xianming = (wang: string): Xm | undefined => XMT[wang];
/** 寿生坟寿木年全忌（书页 610–614）：在世的人的生年一栏。 */
export const shoumuMing = (gz: string): Xm | undefined => (XM as unknown as { shoumu: { ming: Record<string, Xm> } }).shoumu.ming[gz];

// 坐向专忌（D-0025 第 16 条）：《剋择讲义》第十、十一期各山诸杀表（./data/B050-24shan.json），填了坐向才提醒，不改等级。
const SHAN24 = (KZ24 as unknown as { shan: { shan: string; sha: Record<string, string> }[] }).shan;
const GZ = (s: string): string[] => [...(s.match(/[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]/g) ?? [])];
const JIAZI = Array.from({ length: 60 }, (_, i) => '甲乙丙丁戊己庚辛壬癸'[i % 10] + ZHI[i % 12]);
const ZANG_FEN = new Set<EventId>(['anzang', 'gaizang', 'libei', 'fuzang']);
/** event 的坐向 shan（房子或坟）逢本山专忌的日子；jian：四维山兼向（「兼丑未」）；wang：过世的人的生年干支（刺穴、丧坑看）。 */
export function zuoxiangNotes(event: EventId, shan: string, jian: string | undefined, f: DayFacts, wang?: string): string[] {
  const s = SHAN24.find((x) => x.shan === shan)?.sha;
  if (!s) return [];
  const side = jian ? `兼${jian[1]}` : '正线';
  const head = `坐向专忌（《剋择讲义》${shan}山）：`;
  const out: string[] = [];
  const cd = new RegExp(`${side}([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])`).exec(s.冲丁杀 ?? '')?.[1];
  if (cd === f.ganzhi) out.push(`${head}冲丁杀日（冲${side === '正线' ? '正线' : side}分金），书说修方最凶、造葬亦忌；《选择求真》说是后人添的，不可信`);
  for (const k of ['山方杀', '星曜杀', '曜杀'] as string[])
    if (GZ((s[k] ?? '').split('（')[0]).includes(f.ganzhi)) out.push(`${head}${k}日，书上说犯了大忌`);
  const xun = GZ((s.日流太岁 ?? '').split('（')[0])[0];
  if (xun) { const i = JIAZI.indexOf(xun), j = JIAZI.indexOf(f.ganzhi); if ((j - i + 60) % 60 < 10) out.push(`${head}日流太岁（${xun}旬）：书上说开头这十天凶`); }
  if (ZANG_FEN.has(event)) {
    const jf = (s.剑锋杀 ?? '').split('（')[0];
    const ym = /(\S)年\s*(\S)月/.exec(jf);
    const hit = ym ? f.yearZhi === ym[1] || f.monthZhi === ym[2] : /^\S\S 月/.test(jf) ? GZ(jf)[0] === f.monthGanzhi : /^(\S)(\S) 年月/.test(jf) ? jf.slice(0, 2).includes(f.yearZhi) || jf.slice(0, 2).includes(f.monthZhi) : false;
    if (hit) out.push(`${head}剑锋杀（${(ym ? [f.yearZhi === ym[1] && `${ym[1]}年`, f.monthZhi === ym[2] && `${ym[2]}月`].filter(Boolean).join('、') : jf.trim()) /* 只写犯中的那一样 */}），书上说安葬、修填别用；《选择求真》说是后人添的，不可信`);
    if (wang && event === 'anzang') {
      const ny = XMT[wang]?.nayin;
      const cx = new RegExp(`${side}([金木水火土])`).exec(s.刺穴杀 ?? '')?.[1];
      if (ny && cx === ny) out.push(`${head}刺穴杀（过世的人纳音${ny}），书说取分金相生、吉多可用`);
      if ((s.丧坑 ?? '').replace('忌仙命', '').includes(wang[1])) out.push(`${head}丧坑（逝者生年地支为${wang[1]}），书说俗忌丧葬`);
    }
  }
  // 古墓杀（第十、十一期各山小注「此忌祖坟傍附而葬，他事不忌」）：只附葬祖坟看（D-0026 第 5 条）
  if (event === 'fuzang') {
    const gm = /^(\S+) (年|月)/.exec((s.古墓杀 ?? '').trim());
    if (gm && gm[1].includes(gm[2] === '年' ? f.yearZhi : f.monthZhi)) out.push(`${head}古墓杀（${gm[1]}${gm[2]}），书说忌在祖坟旁附葬`);
  }
  return out;
}
