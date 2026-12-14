/**
 * 《剋择讲义注解》（台账 B050）下册各事忌例按「三级」落到等级（规则集 1.29.0；创始人 2026-12-12 D-0025，规则记录 docs/rules/R-YXJ-1S0-001～）。
 *
 * 三级口径（D-0025 第 1 条，sanji）：
 *   大忌（大忌勿用、大凶不用、吉难抵制……）＝不能用（综合等级封顶「凶」）；
 *   俗忌（俗忌勿用、从俗不用、从俗大忌……）＝只这本书说就降一等，另有一部已收的书同说（同一件事、同一种日子）就不能用；
 *   可制（麟宿符制、三德可解、合生旺进补、吉多可用……）＝只提醒。
 * 「另有一部书同说」逐对核过原文数据（《协纪》《永吉》《鳌头》《玉匣记》《象吉》《选择》），见各条 also 与规则记录 R-YXJ-1S0-001；
 * 只核到一部分日子的按日子分（also 写成函数）。创始人逐条另定等级的（D-0025 第 5、13 条等）用 act 覆盖。
 * 丧葬各事的逐月表读 ./data/B050-q89-jili.json（docs/sources/data 的副本，tests/rule-1290.test.ts 校验逐字节一致）；
 * 营造等各事只收 D-0025 第 8、14、15 条点名的几样，表值照 B050-q46-liuqi.json、B050-q7-jili.json 录在下面。
 * 只在服务器上用；页面只收到合看后的等级与白话理由。
 */
import JILI from './data/B050-q89-jili.json';
import XM from './data/B050-q89-xianming.json';
import ZT from './data/B050-q89-zhoutang.json';
import KZ24 from './data/B050-24shan.json';
import { deShen, type DayFacts } from './yuxiaji';
import type { EventId } from '../src/domain/almanacShared';

export type San = '大' | '俗' | '制';
export type Act = 'veto' | 'down' | 'note';
/** 三级口径（D-0025 第 1 条）：大忌不能用；俗忌只本书说降一等、另有一部书同说不能用；可制只提醒。 */
export const sanji = (san: San, also?: string | null): Act => (san === '大' ? 'veto' : san === '制' ? 'note' : also ? 'veto' : 'down');

const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const LUNAR = ['', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];
const lunarNo = (s: string) => LUNAR.indexOf(s);
const SEASON = (f: DayFacts) => Math.floor((f.monthNo - 1) / 3);
const m0 = (f: DayFacts) => f.monthNo - 1;

/** 书中等级原词 → 三级。修坟添葬表分「修」「添」，按「修」读（修坟改葬）；「添凶修吉」对修坟不算。 */
export function sanOf(grade: string): San | null {
  if (/^添凶修吉/.test(grade)) return null;
  if (/^修添俱/.test(grade)) return '大';
  if (/^修(忌|凶)添吉|修坟/.test(grade)) return '俗';
  if (/吉难抵制|吉不能抵制/.test(grade)) return '大';
  if (/制|可解|进补|合生旺|吉多|可从权用|合吉多用|权用|进局补|合进/.test(grade)) return '制';
  if (/^从俗大忌/.test(grade)) return '俗';
  if (/大忌|大凶/.test(grade)) return '大';
  if (/俗|忌|勿用|不用/.test(grade)) return '俗';
  return null;
}

interface Item {
  name: string;
  /** 书中等级原词。 */
  grade: string;
  san: San;
  hit: (f: DayFacts) => boolean;
  /** 另有一部已收书同说（书名）；只部分日子同说的写成函数。 */
  also?: string | ((f: DayFacts) => string | null);
  /** 创始人逐条另定（D-0025）：覆盖三级。 */
  act?: Act;
  /** 只提醒时另写的整句（缺省并进「书说可以制化或只是两书说法相反」那一句）。 */
  tip?: (f: DayFacts) => string;
  /** 页面上的叫法（缺省用 name）。 */
  say?: string;
}

// ---------------------------------------------------------------- 正八座（D-0025 第 4 条）
/** 正八座日按当年年支（立春换年）：「此系年家八座名日，黄帝八座，忌安葬」（书页 545；破土 555、安葬 556、谢土 573、启攒 594、修添 601、开生坟 606）。 */
export const ZHENG_BAZUO: Record<string, string> = { 子: '癸酉', 丑: '甲戌', 寅: '丁亥', 卯: '甲子', 辰: '乙丑', 巳: '甲寅', 午: '丁卯', 未: '甲辰', 申: '己巳', 酉: '甲午', 戌: '丁未', 亥: '甲申' };
const bazuo = (grade = '大忌勿用'): Item => ({ name: '正八座日', grade, san: '大', act: 'veto', hit: (f) => ZHENG_BAZUO[f.yearZhi] === f.ganzhi, say: '正八座日（当年太岁的八座）' });
const BAZUO_EV = new Set<EventId>(['chubin', 'anzang', 'libei', 'pochou', 'gaizang', 'shengji']);

// ---------------------------------------------------------------- 丧葬各事：照本书第八、九期忌例表
type JItem = { name: string; grade: string; months?: (string | string[])[]; kind?: string; rule?: string };
const JE = (JILI as unknown as { events: Record<string, { items: JItem[] }> }).events;
const TABLE: Partial<Record<EventId, string>> = { pochou: '破土', gaizang: '修坟添葬', shoumu: '合寿木', shengji: '开生坟', chuling: '除灵罢服', xietu: '安龙谢土', chengfu: '成服', shigu: '破土启攒', anling: '安灵', rulian: '入殓', chubin: '移柩' };
const DATUI: [number, string][] = [[1, '子'], [3, '未'], [5, '午'], [9, '酉'], [11, '卯'], [13, '寅'], [17, '丑'], [21, '子'], [25, '戌'], [27, '卯'], [29, '申']];
function cellHit(it: JItem, f: DayFacts): boolean {
  const v = it.months?.[m0(f)];
  if (v == null) return false;
  return (Array.isArray(v) ? v : [v]).some((x) => {
    if (!x || x.startsWith('○')) return false;
    if (lunarNo(x) > 0) return lunarNo(x) === f.lunarDay;
    if (it.kind === '天干') return x === f.gan;
    return x.length === 1 ? x === f.zhi : x === f.ganzhi;
  });
}
/** 按规则文字判的几样（表里没有逐月值）；没做的（真灭没、日月食、地空、周堂、时辰类）返回 null。 */
function ruleHit(it: JItem): ((f: DayFacts) => boolean) | null {
  if (/^横天朱雀(十七)?$/.test(it.name)) return (f) => f.lunarDay === 17;
  if (/^土王用/.test(it.name)) return (f) => f.tuWang;
  if (it.name === '天牛守冢') return (f) => [1, 3, 5, 6, 7, 9].includes(f.monthNo);
  if (it.name === '大退日') return (f) => DATUI.some(([d, z]) => d === f.lunarDay && z === f.zhi);
  return null;
}
/**
 * 另有一部书同说（逐对核过，2026-12-12；出处详见 R-YXJ-1S0-001 附表）。键：入口|条目名。
 * 只部分日子同说的写函数；书相反的、需按事归类才成立的（修坟地囊、开生坟土符、拾骨地囊与土王用事、谢土遊祸与黄帝死）不算同说（D-0025 追加）；
 * 修坟天牛守冢（他书「墓龙」表名目不同）第十二轮回归后创始人定为不同说，降一等。
 */
const ALSO: Record<string, string | ((f: DayFacts) => string | null)> = {
  'pochou|土瘟日': '《玉匣记》《永吉通书》', 'pochou|土王用事': '《协纪辨方书》',
  'gaizang|土府': '《协纪辨方书》《永吉通书》', 'gaizang|土符': '《永吉通书》', 'gaizang|土瘟': '《象吉通书》', 'gaizang|正四废': '《协纪辨方书》',
  'shoumu|受死': '《玉匣记》《永吉通书》《鳌头通书》', 'shoumu|重丧': '《玉匣记》《永吉通书》《鳌头通书》', 'shoumu|鲁班': '《永吉通书》《鳌头通书》', 'shoumu|刀砧': '《永吉通书》《鳌头通书》', 'shoumu|火星': '《永吉通书》《象吉通书》',
  'shoumu|木呼': (f) => (f.monthNo === 4 && f.ganzhi === '戊戌' ? null : '《鳌头通书》《选择》'),
  'shoumu|天火': (f) => (f.monthNo % 2 === 1 ? '《永吉通书》《鳌头通书》' : null),
  'shengji|受死': '《玉匣记》《鳌头通书》', 'shengji|重丧': '《玉匣记》《鳌头通书》', 'shengji|土瘟': '《象吉通书》',
  'chuling|大重日': '《鳌头通书》《象吉通书》（重复即巳亥）', 'chuling|重复日': '《鳌头通书》《象吉通书》（名为重丧）',
  'chengfu|月破': '《鳌头通书》《协纪辨方书》《选择》', 'chengfu|大重日': '《鳌头通书》《象吉通书》（重复即巳亥）', 'chengfu|复日': '《鳌头通书》《象吉通书》（名为重丧）',
  'xietu|受死': '《选择》', 'xietu|天狗': '《选择》',
  'shigu|土府日': '《协纪辨方书》《永吉通书》', 'shigu|土符日': '《永吉通书》', 'shigu|土瘟日': '《象吉通书》', 'shigu|月破': '《协纪辨方书》《永吉通书》',
  'shigu|大重日': '《永吉通书》', 'shigu|三丧': '《永吉通书》', 'shigu|重丧': '《协纪辨方书》《永吉通书》',
  'chubin|月破': '《永吉通书》', 'chubin|大重日': '《永吉通书》', 'chubin|重丧': '《永吉通书》',
};
/** 创始人逐条另定（D-0025 第 13 条）：入殓、出殡三丧降一等，白虎朱雀只提醒（三级照常即是）；入殓的重丧、巳亥本书「制化权用」只提醒（《永吉》那一票照旧忌）。 */
const ACT: Record<string, Act> = { 'rulian|三丧': 'down', 'chubin|三丧': 'down', 'xietu|寅日': 'note' }; // 谢土寅日：《永吉》《鳌头》说祭土神宜寅卯日，两书相反，只提醒（D-0025 第 15 条）
/** 「不宜哭泣」这类不是三级用语的，只提醒。 */
const NOTE_ONLY = new Set(['除灵罢服|辰日']);
/** 表里名目的白话叫法。 */
const SAY: Record<string, string> = { 大重日: '大重日（巳亥日）', 重日: '重日（巳亥日）', 复日: '复日（与重丧同表）', 重复日: '重复日（与重丧同表）', 土王用: '土王用事后', 辰日: '辰日（书说不宜哭泣）' };

const tableItems = new Map<EventId, Item[]>();
function itemsOf(ev: EventId): Item[] {
  const hit0 = tableItems.get(ev);
  if (hit0) return hit0;
  const t = TABLE[ev];
  const out: Item[] = [];
  for (const it of t ? JE[t].items : []) {
    if (/八座/.test(it.name) && it.kind === '年支') continue; // 正八座另算
    const san = NOTE_ONLY.has(`${t}|${it.name}`) ? '制' : sanOf(it.grade);
    if (!san) continue;
    const hit = it.months ? (f: DayFacts) => cellHit(it, f) : ruleHit(it);
    if (!hit) continue;
    const prev = out.find((x) => x.name === it.name);
    if (prev) { const h0 = prev.hit; prev.hit = (f) => h0(f) || hit(f); continue; } // 两栏（巳、亥）合一条
    out.push({ name: it.name, grade: it.grade, san, hit, also: ALSO[`${ev}|${it.name}`], act: ACT[`${ev}|${it.name}`], say: SAY[it.name] });
  }
  if (BAZUO_EV.has(ev) || ev === 'xietu' || ev === 'shigu') out.push(ev === 'shigu' ? { ...bazuo('破土勿用'), san: '俗', act: undefined } : bazuo());
  out.push(...(EXTRA[ev] ?? []));
  tableItems.set(ev, out);
  return out;
}

// ---------------------------------------------------------------- 安葬（D-0025 第 5 条；立碑「宜忌与安葬同参」）
const SANSANG = '辰辰辰未未未戌戌戌丑丑丑';
const ANZANG: Item[] = [
  { name: '三丧日', grade: '大忌勿用', san: '大', hit: (f) => SANSANG[m0(f)] === f.zhi },
  { name: '四季八座', grade: '忌仝收日', san: '大', act: 'veto', hit: (f) => ['乙卯', '丙午', '庚申', '辛酉'][SEASON(f)] === f.ganzhi },
  { name: '开日', grade: '开星凶日，安葬亦忌', san: '大', act: 'down', hit: (f) => f.jianchu === '开' },
  { name: '横天朱雀（十七）', grade: '俗忌勿用', san: '俗', act: 'down', hit: (f) => f.lunarDay === 17 },
  // 月杀「三德可解」：逢天德、月德不降（D-0025 第 5 条）
  { name: '月杀', grade: '三德可解', san: '制', act: 'down', hit: (f) => '丑戌未辰'[m0(f) % 4] === f.zhi && !deShen(f).some((d) => d === '天德' || d === '月德') },
  bazuo(),
];

// ---------------------------------------------------------------- 营造等各事（D-0025 第 7、8、14、15 条点名的几样）
const SIFEI = ['庚申辛酉', '壬子癸亥', '甲寅乙卯', '丙午丁巳'];
const isSiFei = (f: DayFacts) => SIFEI[SEASON(f)].includes(f.ganzhi);
const TIANHUO = (f: DayFacts) => '子酉午卯'[m0(f) % 4] === f.zhi;
const HUOXING = ['乙丑甲戌癸未壬辰辛丑庚戌己未', '甲子癸酉壬午辛卯庚子己酉戊午', '壬申辛巳庚寅己亥戊申丁巳'];
const isHuoxing = (f: DayFacts) => HUOXING[m0(f) % 3].match(/../g)!.includes(f.ganzhi);
const SHOUSI = '戌辰亥巳子午丑未寅申卯酉';
const shousi = (f: DayFacts) => SHOUSI[m0(f)] === f.zhi;
const TIANGOU = (f: DayFacts) => ZHI[(m0(f) + 4) % 12] === f.zhi;
const YOUHUO = (f: DayFacts) => '巳寅亥申'[m0(f) % 4] === f.zhi;
const DINANG: string[] = ['庚子庚午', '癸丑乙未', '壬午甲子', '己酉己卯', '壬戌甲辰', '丙辰丙戌', '丁巳丁亥', '丙申丙寅', '辛未辛丑', '戊申戊寅', '辛卯辛酉', '癸酉乙卯'];
const dinang = (f: DayFacts) => DINANG[m0(f)].match(/../g)!.includes(f.ganzhi);
const SIFEI_VETO: Item = { name: '正四废', grade: '大凶勿用／俗忌勿用', san: '大', act: 'veto', hit: isSiFei };
/** 瘟入日（书页 455、419，甲乙两栏；正月＝立春后，格内为农历日）。 */
const WENRU = [[0, 6], [0, 5], [3, 4], [25, 27], [24, 26], [23, 25], [0, 20], [27, 19], [17, 18], [0, 13], [0, 12], [0, 11]];
const wenru = (f: DayFacts) => WENRU[m0(f)].includes(f.lunarDay);
const JUEYAN = (f: DayFacts) => ['丁卯', '甲子', '癸酉', '庚午'][m0(f) % 4] === f.ganzhi;
/**
 * 入宅周堂（书页 459，16 日一轮）、安香周堂（8 日一轮）：书里吉凶用圈点标，页面只说「值凶」。周堂类（安香、安门、开市）最多降一等，他书同说也不升为不能用（创始人 2026-12-12 D-0025 追加）；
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
const WANGYING = ['甲寅', '甲午', '甲戌', '丁巳', '丁酉', '丁丑', '庚申', '庚子', '庚辰', '癸亥', '癸卯', '癸未'];
const MIEMEN = '巳辰卯寅丑子亥戌酉申未午';
const BAFENG = [['丁巳', '丁丑'], ['甲申', '甲辰'], ['丁未', '丁亥'], ['甲寅', '甲戌']];
const DUIHUANG = new Set(['乙丑', '己巳', '壬申', '癸未', '丙戌', '庚寅', '丁酉', '庚子', '甲辰', '辛亥', '乙卯', '戊午']);
const MUMA = '巳未酉申戌子亥丑卯寅辰午';
const FUSHA = '辰未戌丑';
const POQUN = ['庚寅', '庚申', '壬辰', '戊辰', '甲寅', '己卯'];
/** 倒栏杀（书页 517，按年干，牛马猪羊鸡）；《永吉》卷十、《鳌头》卷四「倒栏煞定局」同支、各取五虎遁的那一个干支。 */
const DAOLAN: Record<string, [string, string[]]> = {
  牛: ['巳未酉亥丑', ['己巳', '癸未', '丁酉', '辛亥', '乙丑']],
  马: ['戌子寅辰午', ['甲戌', '戊子', '庚寅', '甲辰', '戊午']],
  猪: ['卯巳未酉亥', ['丁卯', '辛巳', '乙未', '己酉', '癸亥']],
  羊: ['亥丑卯巳未', ['乙亥', '己丑', '辛卯', '乙巳', '己未']],
  鸡: ['丑卯巳未酉', ['丁丑', '己卯', '癸巳', '丁未', '辛酉']],
};
const ganGroup = (g: string) => '甲乙丙丁戊己庚辛壬癸'.indexOf(g) % 5;
const daolan = (chu: string): Item => ({
  name: '倒栏杀', grade: '俗忌（书页 517）', san: '俗', say: `倒栏杀（${chu}）`,
  hit: (f) => DAOLAN[chu][0][ganGroup(f.yearGan)] === f.zhi,
  also: (f) => (DAOLAN[chu][1][ganGroup(f.yearGan)] === f.ganzhi ? '《永吉通书》《鳌头通书》' : null),
});
/** 六畜胎神（书页 517，修拆勿用）：牛二、八月占栏；羊正、六、十二月；猪正、二、十一、十二月；马新造不忌（只提醒）。他书牛、马全同，猪十一月、羊十二月不同。 */
const taishen = (chu: string, months: number[], diff: number[]): Item => ({
  name: `${chu}胎神`, grade: '修拆勿用', san: '俗', say: `${chu}胎神占栏`, hit: (f) => months.includes(f.monthNo), also: (f) => (diff.includes(f.monthNo) ? null : '《永吉通书》'),
});
const pqItem: Item = { name: '破群日', grade: '俗忌不用', san: '俗', act: 'veto', hit: (f) => POQUN.includes(f.ganzhi) };
const tuwang = (also: string | null): Item => ({ name: '土王用事', grade: '俗忌勿用', san: '俗', hit: (f) => f.tuWang, ...(also ? { also } : {}) });
const EXTRA: Partial<Record<EventId, Item[]>> = {
  // 第 7 条：祭祀拜神补天狗、游祸（《鳌头》原文已列，本书给逐月值），不能用
  jisi: [{ name: '天狗', grade: '俗忌不用', san: '俗', hit: TIANGOU, also: '《鳌头通书》' }, { name: '游祸', grade: '俗忌不用', san: '俗', hit: YOUHUO, also: '《鳌头通书》' }],
  // 第 8 条
  shangliang: [{ name: '天火日', grade: '大忌勿用', san: '大', hit: TIANHUO }, { name: '火星日', grade: '大忌勿用', san: '大', hit: isHuoxing }],
  dingsang: [{ name: '地柱日', grade: '大忌定磉', san: '大', hit: (f) => f.ganzhi === '己巳' || f.ganzhi === '己亥' }],
  // 第 14 条
  banjia: [
    { name: '瘟入日', grade: '大凶不用', san: '大', hit: wenru },
    { name: '横天朱雀（廿五）', grade: '从俗大忌', san: '俗', hit: (f) => f.lunarDay === 25, also: '《象吉通书》《鳌头通书》' },
    { name: '受死日', grade: '俗忌不用', san: '俗', hit: shousi, also: '《鳌头通书》《象吉通书》' },
    { name: '天火日', grade: '俗忌不用', san: '俗', hit: TIANHUO, also: (f) => (f.monthNo % 2 === 1 ? '《永吉通书》《鳌头通书》' : null) },
    { name: '正绝烟', grade: '俗忌勿用', san: '俗', hit: JUEYAN, also: '《永吉通书》' },
    { name: '入宅周堂', grade: '俗忌', san: '俗', act: 'note', hit: (f) => '徙亡耗离刑'.includes(ruzhaiZt(f)), also: '《永吉通书》', say: '入宅周堂值凶', tip: (f) => `这天入宅周堂值「${ruzhaiZt(f)}」（凶位，《永吉通书》也这样排）；周堂是轮值俗例，只提醒（等级不变）` },
  ],
  chuhuo: [
    { name: '瘟入日', grade: '大凶不用', san: '大', hit: wenru },
    { name: '横天朱雀（廿五）', grade: '俗忌勿用', san: '俗', hit: (f) => f.lunarDay === 25 },
    { name: '受死日', grade: '俗忌勿用', san: '俗', hit: shousi },
    { name: '天火日', grade: '避忌勿用', san: '俗', hit: TIANHUO },
    { name: '正绝烟', grade: '俗忌勿用', san: '俗', hit: JUEYAN },
    { name: '安香周堂', grade: ZT_CAP, san: '俗', act: 'down', hit: (f) => '害杀灾'.includes(anxiangZt(f)), also: '《永吉通书》《鳌头通书》', say: '安香周堂值凶' },
  ],
  // 第 15 条
  dongtu: [
    { name: '乙未土公死日', grade: '俗忌勿用', san: '俗', hit: (f) => f.ganzhi === '乙未' },
    { name: '癸未土公忌日', grade: '俗忌勿用', san: '俗', hit: (f) => f.ganzhi === '癸未', also: '《永吉通书》（称土公死）' },
    { name: '地囊日', grade: '从俗大忌', san: '俗', hit: dinang, also: '《协纪辨方书》' },
  ],
  jiama: [{ name: '斧杀', grade: '大凶不用', san: '大', hit: (f) => FUSHA[SEASON(f)] === f.zhi }, { name: '木马杀', grade: '架马不用', san: '俗', hit: (f) => MUMA[m0(f)] === f.zhi, also: '《玉匣记》《永吉通书》《鳌头通书》' }],
  famu: [{ name: '斧杀', grade: '大凶不用', san: '大', hit: (f) => FUSHA[SEASON(f)] === f.zhi }],
  gaiwu: [
    { name: '八风日', grade: '俗忌勿用', san: '俗', hit: (f) => BAFENG[SEASON(f)].includes(f.ganzhi), also: (f) => ((SEASON(f) === 0 && f.ganzhi === '丁巳') || (SEASON(f) === 2 && f.ganzhi === '丁亥') ? null : '《永吉通书》') },
    { name: '丁巳赤帝死日', grade: '俗忌勿用', san: '俗', hit: (f) => f.ganzhi === '丁巳', also: '《鳌头通书》《选择》' },
  ],
  chaiwu: [{ name: '受死日', grade: '俗忌勿用', san: '俗', hit: shousi, also: '《选择》' }, { name: '太岁堆黄年', grade: '忌拆卸', san: '俗', hit: (f) => DUIHUANG.has(f.yearGanzhi) }],
  anmen: [{ name: '灭门日', grade: '俗忌勿用', san: '俗', hit: (f) => MIEMEN[m0(f)] === f.zhi, also: '《鳌头通书》' }, { name: '安门周堂值争讼', grade: ZT_CAP, san: '俗', act: 'down', hit: (f) => menZt(f) === '争讼' }],
  kaiye: [
    { name: '受死日', grade: '大凶勿用', san: '大', hit: shousi },
    { name: '亡赢失本', grade: '忌勿用', san: '俗', hit: (f) => WANGYING[m0(f)] === f.ganzhi, also: '《鳌头通书》' },
    { name: '开市周堂值债木、争讼', grade: ZT_CAP, san: '俗', act: 'down', hit: (f) => menZt(f) === '债木' || menZt(f) === '争讼', say: `开市周堂值凶` },
    SIFEI_VETO,
  ],
  anzao: [{ name: '丁日', grade: '俗忌勿用（彭祖百忌）', san: '俗', hit: (f) => f.gan === '丁', also: '《象吉通书》《选择》' }, { name: '修灶凶日', grade: '修灶凶', san: '俗', hit: (f) => [7, 15, 27].includes(f.lunarDay), also: '《选择》' }, SIFEI_VETO],
  // 池塘、装机器两书相反的日子只提醒
  kaitang: [{ name: '开日', grade: '从俗不用（与《玉匣记》宜开相反）', san: '制', act: 'note', hit: (f) => f.jianchu === '开' }, SIFEI_VETO],
  anji: [{ name: '平日', grade: '俗忌勿用（与《玉匣记》宜平相反）', san: '制', act: 'note', hit: (f) => f.jianchu === '平' }, SIFEI_VETO],
  chuanjing: [tuwang('《协纪辨方书》'), SIFEI_VETO],
  kaigou: [tuwang('《协纪辨方书》')],
  cangku: [tuwang('《协纪辨方书》'), SIFEI_VETO],
  zuoce: [tuwang(null), SIFEI_VETO],
  majiu: [pqItem, SIFEI_VETO, daolan('马'), { name: '马胎神', grade: '新造不忌', san: '制', hit: (f) => [2, 5, 6, 8].includes(f.monthNo), say: '马胎神占枋（新造不忌）' }],
  niulan: [pqItem, SIFEI_VETO, daolan('牛'), taishen('牛', [2, 8], [])],
  zhujuan: [pqItem, SIFEI_VETO, daolan('猪'), taishen('猪', [1, 2, 11, 12], [11])],
  qinshe: [pqItem, SIFEI_VETO, daolan('鸡')],
  yangzhan: [pqItem, SIFEI_VETO, daolan('羊'), taishen('羊', [1, 6, 12], [12])],
};

/** 某事某天按《剋择讲义》三级：veto（不能用）、down（降一等）、notes（只提醒）。说明文字已写成页面用的白话。 */
export function b050Of(event: EventId, f: DayFacts): { veto: string[]; down: string[]; notes: string[]; tips: string[]; solo: boolean } {
  const items = event === 'anzang' || event === 'libei' ? ANZANG : itemsOf(event);
  const veto: string[] = [];
  const down: string[] = [];
  const notes: string[] = [];
  const tips: string[] = [];
  let solo = true;
  for (const it of items) {
    if (!it.hit(f)) continue;
    const also = typeof it.also === 'function' ? it.also(f) : it.also ?? null;
    const act = it.act ?? sanji(it.san, also);
    const nm = it.say ?? it.name;
    if (act === 'veto') veto.push(also && it.san === '俗' ? `${nm}（本书${it.grade}，${also}同说）` : `${nm}（${it.grade}）`);
    // 他书也说、创始人定最多降一等的（安香周堂）：写明他书也说，「只这一部书说」不用（第十二轮回归 j2-4）
    else if (act === 'down') { if (also) solo = false; down.push(also ? `${nm}（${also}也说，${it.grade}）` : `${nm}（${it.grade}）`); }
    else if (it.tip) tips.push(it.tip(f));
    else notes.push(nm);
  }
  return { veto: [...new Set(veto)], down: [...new Set(down)], notes: [...new Set(notes)], tips, solo };
}
export const B050_BOOK = '《剋择讲义》';
/** 综合评级「为什么」里的两句（server/zonghe.ts）；src/domain/plain.ts tierTrace 按句尾「，不宜」「，降一等」认。 */
export const b050Why = (b: ReturnType<typeof b050Of>) => [
  ...(b.veto.length ? [`${B050_BOOK}：这天逢${b.veto.join('；')}，不宜`] : []),
  ...(b.down.length ? [`${B050_BOOK}${b.solo ? '（只这一部书说）' : ''}：这天逢${b.down.join('；')}，降一等`] : []),
];
/** 只提醒的那几样（选日子详情「留意」）。 */
export const b050Note = (b: ReturnType<typeof b050Of>) => [
  ...(b.notes.length ? [`${B050_BOOK}：这天逢${b.notes.join('、')}，书说可以制化或只是两书说法相反，只提醒（等级不变）`] : []),
  ...b.tips.map((t) => `${B050_BOOK}：${t}`),
];

// ---------------------------------------------------------------- 时辰（D-0025 第 9 条）
const HOUR_GAN0: Record<string, number> = { 甲: 0, 己: 0, 乙: 2, 庚: 2, 丙: 4, 辛: 4, 丁: 6, 壬: 6, 戊: 8, 癸: 8 };
/** 五鼠遁时干。 */
export const hourGan = (dayGan: string, i: number) => '甲乙丙丁戊己庚辛壬癸'[(HOUR_GAN0[dayGan] + i) % 10];
/** 这件事这个时辰按《剋择讲义》另忌（判凶，日子等级不变）。i：子时 0 … 亥时 11。 */
export function b050Hour(event: EventId, dayGan: string, dayZhi: string, i: number): string | null {
  const g = hourGan(dayGan, i);
  if ((event === 'dongtu' || event === 'pochou' || event === 'shigu') && g === '庚') return '地兵时（五鼠遁见庚）：《剋择讲义》大忌动土、破土';
  if ((event === 'shangliang' || event === 'rulian') && g === '丙') return `天兵时（五鼠遁见丙）：《剋择讲义》${event === 'rulian' ? '入殓忌，吉不能抵制' : '大忌上梁'}`;
  if (event === 'kaiye' && (g === '壬' || g === '癸')) return '截路空（五鼠遁见壬癸）：《剋择讲义》俗忌开市';
  if (event === 'xietu' && ZHI[(ZHI.indexOf(dayZhi) + 11) % 12] === ZHI[i]) return '天狗下食时（日支前一位）：《剋择讲义》谢土俗忌';
  return null;
}

// ---------------------------------------------------------------- 当天回避（D-0025 第 18 条）
const ZTD = ZT as unknown as {
  六十日的呼之人: { day: Record<string, string[]> };
  移柩周堂: Record<'大月' | '小月', Record<string, { zhi: string; ji: boolean; bi: string }>>;
};
const HUIBI_EV = new Set<EventId>(['rulian', 'chubin', 'anzang']);
/**
 * 当天回避（只在师傅的日课单上印；家庭版详情只提一句、不点名，见 server/almanac.ts）：
 * 六十日的呼之人（书页 567，入殓、移柩、安葬之时少避片刻）；安葬掩土时太岁压某几岁（568）；出殡移柩周堂值谁、谁回避（570–571）。
 */
export function huibiOf(event: EventId, f: DayFacts): string[] {
  if (!HUIBI_EV.has(event)) return [];
  const act = event === 'rulian' ? '入殓' : event === 'chubin' ? '起棺移柩' : '下葬';
  const out: string[] = [];
  const dh = ZTD.六十日的呼之人.day[f.ganzhi];
  if (dh?.length) out.push(`${dh.join('、')}年生的人${act}那一刻少避片刻（的呼）`);
  if (event === 'anzang') out.push('掩土时七、十六、二十五、三十四、四十三、五十二岁的人避片刻（太岁压；以后每九年一轮）'); // 原书后两数印作六十七、七十六（校勘只留在文档，R-YXJ-1S0-018）
  if (event === 'chubin') {
    const z = ZTD.移柩周堂[f.lunarMonthDays === 30 ? '大月' : '小月'][LUNAR[f.lunarDay]];
    if (z) out.push(z.ji ? '移柩周堂值「亡」：大吉，不必回避（停柩在厅堂才论）' : `移柩周堂值「${z.zhi}」：${z.bi.replace(/^仙命之/, '过世的人的')}（停柩在厅堂才论）`);
  }
  return out;
}
/** 家庭版详情那一句（不点名年龄、生年）。 */
export const HUIBI_HOME = '老规矩：当天有几种生年、岁数的亲属在入殓、出殡、下葬那一刻要回避片刻（各家讲究不同，请师傅看）';

// ---------------------------------------------------------------- 过世的人（D-0025 第 10、11 条）与坐向专忌（第 16 条）
type Xm = Record<string, string>;
const XMT = (XM as unknown as { xianming: Record<string, Xm> }).xianming;
/** 扫地空亡（落枕空）：落枕两支里纳音剋亡命的两个干支（书页 550、562–566）。 */
export const saodiOf = (wang: string): string[] => [XMT[wang]?.扫地空亡1, XMT[wang]?.扫地空亡2].filter(Boolean);
/** 亡命仙命表（书页 562–566）的某一栏。 */
export const xianming = (wang: string): Xm | undefined => XMT[wang];

// 坐向专忌（D-0025 第 16 条）：《剋择讲义》第十、十一期各山诸杀表（./data/B050-24shan.json），填了坐向才提醒，不改等级。
const SHAN24 = (KZ24 as unknown as { shan: { shan: string; sha: Record<string, string> }[] }).shan;
const GZ = (s: string): string[] => [...(s.match(/[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]/g) ?? [])];
const JIAZI = Array.from({ length: 60 }, (_, i) => '甲乙丙丁戊己庚辛壬癸'[i % 10] + ZHI[i % 12]);
const ZANG_FEN = new Set<EventId>(['anzang', 'gaizang', 'libei']);
/** event 的坐向 shan（房子或坟）逢本山专忌的日子；jian：四维山兼向（「兼丑未」）；wang：过世的人的生年干支（刺穴、丧坑看）。 */
export function zuoxiangNotes(event: EventId, shan: string, jian: string | undefined, f: DayFacts, wang?: string): string[] {
  const s = SHAN24.find((x) => x.shan === shan)?.sha;
  if (!s) return [];
  const side = jian ? `兼${jian[1]}` : '正线';
  const head = `坐向专忌（《剋择讲义》${shan}山）：`;
  const out: string[] = [];
  const cd = new RegExp(`${side}([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])`).exec(s.冲丁杀 ?? '')?.[1];
  if (cd === f.ganzhi) out.push(`${head}冲丁杀日（冲${side === '正线' ? '正线' : side}分金），书说修方最凶、造葬亦忌`);
  for (const k of ['山方杀', '星曜杀', '曜杀'] as string[])
    if (GZ((s[k] ?? '').split('（')[0]).includes(f.ganzhi)) out.push(`${head}${k}日，书说日犯大忌`);
  const xun = GZ((s.日流太岁 ?? '').split('（')[0])[0];
  if (xun) { const i = JIAZI.indexOf(xun), j = JIAZI.indexOf(f.ganzhi); if ((j - i + 60) % 60 < 10) out.push(`${head}日流太岁（${xun}旬），书说初次旬凶`); }
  if (ZANG_FEN.has(event)) {
    const jf = (s.剑锋杀 ?? '').split('（')[0];
    const ym = /(\S)年\s*(\S)月/.exec(jf);
    const hit = ym ? f.yearZhi === ym[1] || f.monthZhi === ym[2] : /^\S\S 月/.test(jf) ? GZ(jf)[0] === f.monthGanzhi : /^(\S)(\S) 年月/.test(jf) ? jf.slice(0, 2).includes(f.yearZhi) || jf.slice(0, 2).includes(f.monthZhi) : false;
    if (hit) out.push(`${head}剑锋杀（${jf.trim()}），书说俗忌安葬、修填勿用`);
    if (wang && event === 'anzang') {
      const ny = XMT[wang]?.nayin;
      const cx = new RegExp(`${side}([金木水火土])`).exec(s.刺穴杀 ?? '')?.[1];
      if (ny && cx === ny) out.push(`${head}刺穴杀（过世的人纳音${ny}），书说取分金相生、吉多可用`);
      if ((s.丧坑 ?? '').replace('忌仙命', '').includes(wang[1])) out.push(`${head}丧坑（逝者生年地支为${wang[1]}），书说俗忌丧葬`);
    }
  }
  return out;
}
