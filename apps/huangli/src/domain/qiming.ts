/**
 * 起名（推算 › 起名；创始人 2026-12-07 定口径，docs/decisions/0015-qiming.md）。纯前端计算，姓名、生辰不上传。
 * - 笔画：起名字库（docs/sources/data/qiming-zi.json）的康熙笔画，偏旁按部首本字还原、一至十按数值。
 * - 五格：《五行起名详解》《姓名判断术批判》《宝宝起名实用宝典》三书合编（docs/knowledge/qiming/起名-五格合编.md）。
 * - 81 数等级：只用《五行起名详解》（D4）。三才判吉凶（D6）：《易经与起名》125 组表，缺的两组用《姓名判断术批判》补。
 * - 读音、用字：《起名指南》第十二章等（docs/sources/scripts/B096-起名指南/yinyun_check.py 的同一套规则）。
 * - 八字（选填，D1）：只数八个字的五行（不计藏干），列出缺的五行，看名字补没补上。
 */
import { WX5 } from './ganzhi';

export interface ZiEntry {
  z: string;
  fan: string;
  fan_all?: { z: string; kx: number }[];
  kx: number;
  bu: number | null;
  /** 字库读音；紧凑包（qiming-app.json）不带，界面读音用 pinyin-pro。 */
  py?: string[];
}
/**
 * 解开 qiming-app.json（scripts/build-qiming.ts 生成），还原成按原表文件名取的对象，形状与原表一样，只少了用不到的字段。
 * 起名第一次只取这一个文件，不再取 11 个原始表（第三轮试用 M-08）。
 */
export function unpackQiming(p: {
  zi: string; shu81: [number, Grade][]; yinyun: YinyunData; nannv: { male_frequency: NannvData['male_frequency']; chars: [string, string][] }; yitizi: string; b095wx: string;
  baihua: Record<string, string>; peizi: [string, string, string, string | null, string | null][]; sancai95: string[][]; sancai93: Record<'chenggong_tian_ren' | 'jichu_ren_di', string[][]>; ziyi: Record<string, string>;
  sx95?: Record<string, string[]>; sx94?: Record<string, string[]>; yue?: Record<string, string>;
}): Record<string, unknown> {
  const chars = p.zi.split('|').map((s): ZiEntry => {
    const [, z, fan, kx, bu, all] = /^(\D)(\D?)(\d+)\.(\d*)(?::(.*))?$/u.exec(s)!;
    const e: ZiEntry = { z, fan: fan || z, kx: +kx, bu: bu ? +bu : null };
    if (all) e.fan_all = [...all.matchAll(/(\D)(\d+)/gu)].map((m) => ({ z: m[1], kx: +m[2] }));
    return e;
  });
  const pairs = (l: string[][]) => l.map(([pair, jx, kw]) => ({ pair, jx, kw }));
  return {
    'qiming-zi.json': { chars },
    'qiming-wuge.json': { shu81: { 表: p.shu81.map(([数, B092等级]) => ({ 数, B092等级 })) } },
    'B096-yinyun.json': p.yinyun,
    'B096-nannv.json': { male_frequency: p.nannv.male_frequency, chars: p.nannv.chars.map(([字, 倾向]) => ({ 字, 倾向 })) },
    'B096-yitizi.json': { groups: [{ 异体: [...p.yitizi] }] },
    'B095-zidian.json': { entries: p.b095wx.split('|').map((s) => ({ 字: [...s][0], 五行: [...s][1] })) },
    'qiming-81-baihua.json': { 白话: p.baihua },
    'qiming-peizi.json': { zi: p.peizi.map(([z, wx, wxs, sex, lei]) => ({ z, wx, wxs, sex, lei })) },
    'B095-sancai.json': { items: p.sancai95.map(([天, 人, 地, 等级, 要点]) => ({ 天, 人, 地, 等级, 要点 })) },
    'B093-sancai.json': { chenggong_tian_ren: pairs(p.sancai93.chenggong_tian_ren), jichu_ren_di: pairs(p.sancai93.jichu_ren_di) },
    'qiming-ziyi.json': { ziyi: p.ziyi },
    'B095-shengxiao-full.json': { items: Object.entries(p.sx95 ?? {}).map(([生肖, 宜用字根]) => ({ 生肖, 宜用字根 })) },
    'B094-shengxiao.json': { items: Object.entries(p.sx94 ?? {}).map(([生肖, 宜用字根_书明言]) => ({ 生肖, 宜用字根_书明言 })) },
    // 粤语读音（Unihan kCantonese，空格分隔的几种读法）；还没生成 qiming-yue.json 时为空，界面就不显示
    'qiming-yue.json': { chars: p.yue ?? {} },
  };
}

/**
 * 生肖宜用部件（第三轮 I-17，D-0020）：只列书中说「属某宜用含某部件的字」，不列忌、不过滤候选，只作参考。
 * 《易经与起名》按书中分组（组间「；」）；《宝宝起名实用宝典》只取书中明说的字根。书中的校注（疑、印误）不显示。
 */
export function shengxiaoParts(sx: string, b095: { 生肖: string; 宜用字根: string[] }[], b094: { 生肖: string; 宜用字根_书明言: string[] }[]): { book: string; parts: string }[] {
  const tidyG = (g: string) => [...new Set(g.replace(/（[^）]*(?:疑|印)[^）]*）/g, '').trim().split(/\s+/))].join('、');
  const a = b095.find((x) => x.生肖 === sx)?.宜用字根 ?? [];
  // 「乡」所举的字全是纟旁，数据稿注为「纟」之误（B094-shengxiao.json 马）
  const b = (b094.find((x) => x.生肖 === sx)?.宜用字根_书明言 ?? []).map((r) => (r === '乡' ? '纟' : r));
  return [
    ...(a.length ? [{ book: '《易经与起名》', parts: a.map(tidyG).join('；') }] : []),
    ...(b.length ? [{ book: '《宝宝起名实用宝典》', parts: b.join('、') }] : []),
  ];
}

/**
 * 粤拼（如 zeng6）→ 香港证件英文拼法参考（如 CHENG）。港府拼法没有统一规则、同音字常有几种写法，这里取最常见的写法，只作参考（第三轮 I-20②）。
 * 声母：b p→P，d t→T，g k→K，gw kw→KW，z c→CH（ang、eoi、e、单 i 前作 TS），s→S（yu、eon、eot、oeng、oek 前作 SH），j→Y，ng、m、n、l、f、h、w 照写。
 */
export function hkSpell(jp: string): string {
  const m = /^(gw|kw|ng|[bpmfdtnlgkhwzcsj]?)([a-z]*?)\d?$/.exec(jp.toLowerCase());
  if (!m) return jp.toUpperCase();
  const [, ini, fin] = m;
  if (!fin) return ini.toUpperCase(); // 吴 ng、唔 m
  const whole: Record<string, string> = { zi: 'TSZ', ci: 'TSZ', si: 'SZE', ji: 'YEE', lei: 'LEE', waa: 'WAH' };
  if (whole[ini + fin]) return whole[ini + fin];
  const F: Record<string, string> = {
    aa: 'A', aai: 'AI', aau: 'AU', aam: 'AM', aan: 'AN', aang: 'ANG', aap: 'AP', aat: 'AT', aak: 'AK',
    ou: 'O', un: 'OON', eon: 'UN', eot: 'UT', eoi: 'UI', oeng: 'EUNG', oek: 'EUK', oe: 'OE', yu: 'U', yun: 'UEN', yut: 'UET',
  };
  const f = F[fin] ?? fin.toUpperCase();
  const I: Record<string, string> = { b: 'P', p: 'P', d: 'T', t: 'T', g: 'K', k: 'K', gw: 'KW', kw: 'KW', j: 'Y' };
  const i = ini === 'z' || ini === 'c' ? (/^(ang|eoi|e)$/.test(fin) ? 'TS' : 'CH') : ini === 's' ? (/^(yu|eon|eot|oeng|oek)$/.test(fin) ? 'SH' : 'S') : I[ini] ?? ini.toUpperCase();
  return i + f;
}

/** 带声调号的拼音（lǚ）→ 数字调（lü3）；已是数字调的照旧。 */
function toNum(py: string): string {
  const T = 'āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ';
  let tone = '';
  const base = [...py.toLowerCase()].map((c) => {
    const k = T.indexOf(c);
    if (k < 0) return c;
    tone = String((k % 4) + 1);
    return 'aeiouü'[Math.floor(k / 4)];
  }).join('').replace(/v/g, 'ü');
  return /\d$/.test(base) ? base : base + (tone || '0');
}
/** 拼音拆成声母与（还原 y、w 写法后的）韵母：yi→i、wu→u、yu→ü，j q x 后的 u 是 ü，iu→iou、ui→uei、un→uen。 */
function splitPy(num: string): { ini: string; fin: string; tone: number } | null {
  const m = /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw]?)([a-zü]*)(\d)$/.exec(toNum(num));
  if (!m) return null;
  let [, ini, fin] = m;
  const tone = Number(m[3]);
  if (ini === 'y') [ini, fin] = ['', fin.startsWith('u') ? 'ü' + fin.slice(1) : fin.startsWith('i') ? fin : 'i' + fin];
  else if (ini === 'w') [ini, fin] = ['', fin.startsWith('u') ? fin : 'u' + fin];
  if (/^[jqx]$/.test(ini) && fin.startsWith('u')) fin = 'ü' + fin.slice(1);
  if (ini) fin = fin.replace(/^iu$/, 'iou').replace(/^ui$/, 'uei').replace(/^un$/, 'uen');
  return { ini, fin, tone };
}

/**
 * 拼音 → 注音符号（第七轮 K10，x20：台湾用户要注音）。轻声记号「˙」放前面。拆不出的原样返回。
 */
export function zhuyin(py: string): string {
  const p = splitPy(py);
  if (!p) return py;
  const I: Record<string, string> = { b: 'ㄅ', p: 'ㄆ', m: 'ㄇ', f: 'ㄈ', d: 'ㄉ', t: 'ㄊ', n: 'ㄋ', l: 'ㄌ', g: 'ㄍ', k: 'ㄎ', h: 'ㄏ', j: 'ㄐ', q: 'ㄑ', x: 'ㄒ', zh: 'ㄓ', ch: 'ㄔ', sh: 'ㄕ', r: 'ㄖ', z: 'ㄗ', c: 'ㄘ', s: 'ㄙ' };
  const R: Record<string, string> = { '': '', a: 'ㄚ', o: 'ㄛ', e: 'ㄜ', ai: 'ㄞ', ei: 'ㄟ', ao: 'ㄠ', ou: 'ㄡ', an: 'ㄢ', en: 'ㄣ', ang: 'ㄤ', eng: 'ㄥ', er: 'ㄦ', n: 'ㄣ', ng: 'ㄥ' };
  let fin = p.fin.replace(/^iong$/, 'üng').replace(/^ong$/, 'ung');
  // zhi chi shi ri zi ci si 的「i」不写
  if (/^(zh|ch|sh|r|z|c|s)$/.test(p.ini) && fin === 'i') fin = '';
  const med = /^[iuü]/.test(fin) ? fin[0] : '';
  const rest = fin.slice(med.length);
  const M: Record<string, string> = { i: 'ㄧ', u: 'ㄨ', ü: 'ㄩ' };
  const r = med && rest === 'e' ? 'ㄝ' : R[rest];
  if (r === undefined) return py;
  const body = (I[p.ini] ?? '') + (M[med] ?? '') + r;
  return p.tone === 0 || p.tone === 5 ? `˙${body}` : body + ['', '', 'ˊ', 'ˇ', 'ˋ'][p.tone];
}

/**
 * 拼音 → 台湾护照常用的威妥玛拼法（去掉送气撇号与 ü 上两点，全大写，如 lin2→LIN、zhi4→CHIH、xue2→HSUEH）。
 * 第七轮 K10（x20）。台湾护照外文姓名可选汉语拼音、通用拼音、威妥玛等，这里只给威妥玛作参考，以领事事务局登记为准。
 */
export function wgSpell(py: string): string {
  const p = splitPy(py);
  if (!p) return py.toUpperCase();
  const { ini, fin } = p;
  if (!ini) {
    const Z: Record<string, string> = { i: 'I', ia: 'YA', ie: 'YEH', iao: 'YAO', iou: 'YU', ian: 'YEN', in: 'YIN', iang: 'YANG', ing: 'YING', iong: 'YUNG', ü: 'YU', üe: 'YUEH', üan: 'YUAN', ün: 'YUN', u: 'WU', ua: 'WA', uo: 'WO', uai: 'WAI', uei: 'WEI', uan: 'WAN', uen: 'WEN', uang: 'WANG', ueng: 'WENG', e: 'O', er: 'ERH' };
    return Z[fin] ?? fin.toUpperCase();
  }
  const whole: Record<string, string> = { zi: 'TZU', ci: 'TZU', si: 'SSU', zhi: 'CHIH', chi: 'CHIH', shi: 'SHIH', ri: 'JIH' };
  if (whole[ini + fin]) return whole[ini + fin];
  const I: Record<string, string> = { b: 'P', p: 'P', d: 'T', t: 'T', g: 'K', k: 'K', j: 'CH', q: 'CH', x: 'HS', zh: 'CH', ch: 'CH', r: 'J', z: 'TS', c: 'TS' };
  const gkh = /^[gkh]$/.test(ini);
  const F: Record<string, string> = {
    e: gkh ? 'O' : 'E', uo: gkh || ini === 'sh' ? 'UO' : 'O', uei: ini === 'g' || ini === 'k' ? 'UEI' : 'UI', uen: 'UN', ong: 'UNG', iong: 'IUNG',
    ie: 'IEH', ian: 'IEN', iou: 'IU', ü: 'U', üe: 'UEH', üan: 'UAN', ün: 'UN',
  };
  return (I[ini] ?? ini.toUpperCase()) + (F[fin] ?? fin.toUpperCase());
}
/** 台湾护照式的整名拼法：姓、名之间空一格，名字两个字以上用连字号连起来（如 LIN CHIH-MING）。 */
export const twPassport = (xing: string[], ming: string[]) => `${xing.map(wgSpell).join('')} ${ming.map(wgSpell).join('-')}`;
export interface ZiLib {
  get(ch: string): ZiEntry | undefined;
  /** 用户直接输入的是繁体字（字库里作为某个简体的繁体出现）。 */
  isFan(ch: string): boolean;
}
export function ziLib(json: { chars: ZiEntry[] }): ZiLib {
  const by = new Map(json.chars.map((e) => [e.z, e]));
  const fan = new Map<string, ZiEntry>();
  for (const e of json.chars) for (const t of e.fan_all?.map((x) => x.z) ?? [e.fan]) if (!by.has(t) && !fan.has(t)) fan.set(t, e);
  return { get: (ch) => by.get(ch) ?? fan.get(ch), isFan: (ch) => !by.has(ch) && fan.has(ch) };
}
/** 繁体转简体：字库里作为繁体出现的字换成对应简体，其余照旧（解梦、检索输入繁体用）。 */
export const toJian = (lib: ZiLib, s: string) => [...s].map((c) => (lib.isFan(c) ? lib.get(c)!.z : c)).join('');
/** 选定的繁体字形的康熙笔画（一简多繁时用户可以换）。 */
export const strokesOf = (e: ZiEntry, fan = e.fan) => e.fan_all?.find((x) => x.z === fan)?.kx ?? e.kx;

// ---------------------------------------------------------------- 五格

export interface Wuge { tian: number; ren: number; di: number; wai: number; zong: number }
/** 三书合编的公式（单姓／复姓 × 单名／双名）；其他字数（三字名等）不算，返回 null（待创始人定 D7）。 */
export function wuge(xing: number[], ming: number[]): Wuge | null {
  const zong = [...xing, ...ming].reduce((a, b) => a + b, 0);
  const [s1, s2] = xing;
  const [g1, g2] = ming;
  if (xing.length === 1 && ming.length === 1) return { tian: s1 + 1, ren: s1 + g1, di: g1 + 1, wai: 2, zong };
  if (xing.length === 1 && ming.length === 2) return { tian: s1 + 1, ren: s1 + g1, di: g1 + g2, wai: g2 + 1, zong };
  if (xing.length === 2 && ming.length === 1) return { tian: s1 + s2, ren: s2 + g1, di: g1 + 1, wai: s1 + 1, zong };
  if (xing.length === 2 && ming.length === 2) return { tian: s1 + s2, ren: s2 + g1, di: g1 + g2, wai: s1 + g2, zong };
  // 单姓三字名：前两字当复姓、后两字当双名（B092 p074 熊恩宇泽，D-0015 D7）
  if (xing.length === 1 && ming.length === 3) return wuge([s1, g1], [g2, ming[2]]);
  return null;
}
/** 单姓三字名的另一算法（B094 p016 程清晨原）：天＝姓＋1、人＝姓＋名一、地＝名二＋名三、外＝总－人＋1。 */
export function wugeB094(xing: number[], ming: number[]): Wuge | null {
  if (xing.length !== 1 || ming.length !== 3) return null;
  const zong = xing[0] + ming[0] + ming[1] + ming[2];
  const ren = xing[0] + ming[0];
  return { tian: xing[0] + 1, ren, di: ming[1] + ming[2], wai: zong - ren + 1, zong };
}
/** 超过 81 取 ((n−1) mod 80)+1（《五行起名详解》除 80 取余，余 0 按 80）。 */
export const norm81 = (n: number) => (n <= 81 ? n : ((n - 1) % 80) + 1);
const WX_BY_DIGIT = ['水', '木', '木', '火', '火', '土', '土', '金', '金', '水'] as const;
/** 格数个位定五行：1、2 木；3、4 火；5、6 土；7、8 金；9、0 水。 */
export const wxOfNum = (n: number) => WX_BY_DIGIT[n % 10];

export type Grade = '吉' | '半吉' | '凶';
export type Shu81 = Map<number, Grade>;
export function shu81(json: { shu81: { 表: { 数: number; B092等级: Grade }[] } }): Shu81 {
  return new Map(json.shu81.表.map((r) => [r.数, r.B092等级]));
}
export const gradeOf = (n: number, t: Shu81) => t.get(norm81(n))!;

const SHENG: Record<string, string> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const KE: Record<string, string> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
/** a 对 b 的五行关系（相生、相克、比和），三才一节的说明用。 */
export function relWord(a: string, b: string): string {
  if (a === b) return '相同';
  if (SHENG[a] === b) return `${a}生${b}`;
  if (SHENG[b] === a) return `${b}生${a}`;
  if (KE[a] === b) return `${a}克${b}`;
  return `${b}克${a}`;
}

/** 某个姓的吉数笔画组合：名的每个字 1–30 画，人格、地格、总格都是《五行起名详解》的吉数。 */
export function goodCombos(xing: number[], len: 1 | 2, t: Shu81): number[][] {
  const out: number[][] = [];
  const ok = (w: Wuge) => [w.ren, w.di, w.zong].every((n) => gradeOf(n, t) === '吉');
  for (let a = 1; a <= 30; a++) {
    if (len === 1) {
      const w = wuge(xing, [a]);
      if (w && ok(w)) out.push([a]);
      continue;
    }
    for (let b = 1; b <= 30; b++) {
      const w = wuge(xing, [a, b]);
      if (w && ok(w)) out.push([a, b]);
    }
  }
  return out;
}

// ---------------------------------------------------------------- 三才（D6：判吉凶，创始人 2026-12-07「这些都要做」）

export interface SancaiTables {
  b095: { items: { 天: string; 人: string; 地: string; 等级: string; 要点: string }[] };
  b093: { chenggong_tian_ren: { pair: string; jx: string; kw: string }[]; jichu_ren_di: { pair: string; jx: string; kw: string }[] };
}
export interface Sancai { wx: string; grade: string; say: string; src: string; alt?: string }
/** 书中要点里讲疾病、死亡的分句不给用户看（不作医疗、生死断言），其余照列。 */
// 第三轮试用 u1：给婴儿看的三才断语写「克妻子」太吓人，克妻、克夫、刑偶、伤子一类的分句也不列
const noIllness = (s: string) => s.split(/[，；]/).filter((x) => x && !/病|脑|肺|心脏|呼吸|血|发狂|死|夭|短命|残|伤身|克妻|克夫|克子|妻子|刑偶|伤子|丧偶|欠子/.test(x)).join('，');
/** 天、人、地三格五行合判：《易经与起名》125 组表；书中缺的两组（火金金、火水水）用《姓名判断术批判》成功运（天配人）＋基础运（人配地）。 */
export function sancaiOf(w: Wuge, t: SancaiTables): Sancai {
  const [a, b, c] = [w.tian, w.ren, w.di].map(wxOfNum);
  const hit = t.b095.items.find((x) => x.天 === a && x.人 === b && x.地 === c && x.等级 !== '书中缺');
  const cg = t.b093.chenggong_tian_ren.find((x) => x.pair === a + b)!;
  const jc = t.b093.jichu_ren_di.find((x) => x.pair === b + c)!;
  const grade = cg.jx === '吉' && jc.jx === '吉' ? '吉' : cg.jx === '凶' && jc.jx === '凶' ? '凶' : '半吉';
  // 两书等级不同时带上另一本的（第四轮 I-66：火火土本书判凶，别的书多作吉）
  if (hit) return { wx: a + b + c, grade: hit.等级, say: noIllness(hit.要点), src: '《易经与起名》', ...(hit.等级 !== grade ? { alt: `《姓名判断术批判》的表算作${grade}` } : {}) };
  return { wx: a + b + c, grade, say: noIllness(`${cg.kw}，${jc.kw}`), src: '《姓名判断术批判》' };
}
/** 等级排先后用：吉 > 小吉、中吉 > 半吉 > 半凶 > 凶。 */
export const SANCAI_RANK: Record<string, number> = { 吉: 4, 中吉: 3, 小吉: 3, 半吉: 2, 半凶: 1, 凶: 0 };

// ---------------------------------------------------------------- 字形五行（《五行起名详解》偏旁十组与部首表，按部首）

/**
 * 康熙部首号 → 五行：《五行起名详解》偏旁十组（木、艸 → 木；火、日 → 火；土、山 → 土；金、刀 → 金；水、雨 → 水）
 * 加 p021 部首表（B092-zi-wuxing.json bushou_bihua，如 竹 → 木、玉 → 金、子 → 水、口 → 金、心 → 火）。
 * 与 docs/sources/scripts/B092-B096-起名/build_peizi.cjs 的 B092_RAD 相同。
 */
const RAD_WX: Record<number, string> = Object.fromEntries(
  Object.entries({
    木: [2, 5, 26, 57, 63, 75, 97, 115, 118, 137, 140, 169],
    火: [4, 61, 72, 86, 109, 155],
    土: [1, 32, 44, 46, 52, 64, 102, 138, 161, 163, 170],
    金: [3, 16, 18, 21, 30, 62, 96, 108, 112, 146, 154, 160, 167],
    水: [8, 15, 39, 47, 74, 85, 128, 162, 173, 195, 203],
  }).flatMap(([w, ns]) => ns.map((n) => [n, w])),
);
export const shapeWx = (e: ZiEntry | undefined) => (e?.bu ? RAD_WX[e.bu] ?? null : null);
/**
 * 偏旁定不了的字，按读音的声母定五行：《五行起名详解》声母表（B092-zi-wuxing.json shengmu_wuxing，p022），
 * 与 build_peizi.cjs 的 b092Wx 第三步相同。用户自己填的字（「诺」「知」「大」）也能标五行（第三轮试用 m3 y3 y4）。
 * py 是不带声调的拼音或带数字声调的拼音（如 nuo4）。零声母（a、e、o 开头）书中没列，返回 null。
 */
const SOUND_WX: [string, string][] = Object.entries({ g: '木', k: '木', h: '木', d: '火', t: '火', n: '火', l: '火', j: '金', q: '金', x: '金', zh: '金', ch: '金', sh: '金', r: '金', z: '金', c: '金', s: '金', y: '金', b: '水', p: '水', m: '水', f: '水', w: '水' }).sort((a, b) => b[0].length - a[0].length);
export const soundWx = (py: string) => SOUND_WX.find(([i]) => py.toLowerCase().startsWith(i))?.[1] ?? null;

// ---------------------------------------------------------------- 八字五行（选填）

const GAN_WX: Record<string, string> = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
const ZHI_WX: Record<string, string> = { 寅: '木', 卯: '木', 巳: '火', 午: '火', 辰: '土', 戌: '土', 丑: '土', 未: '土', 申: '金', 酉: '金', 亥: '水', 子: '水' };
export { WX5 };
/** 四柱（或缺时柱的三柱）各字的本五行个数，不计藏干（《五行起名详解》《宝宝起名实用宝典》《易经与起名》都这样数）。 */
export function baziCount(pillars: string[]): Record<string, number> {
  const c: Record<string, number> = { 金: 0, 木: 0, 水: 0, 火: 0, 土: 0 };
  for (const p of pillars) {
    c[GAN_WX[p[0]]]++;
    c[ZHI_WX[p[1]]]++;
  }
  return c;
}

// ---------------------------------------------------------------- 读音（《起名指南》第十二章；只出提示，不打分）

export interface YinyunData {
  initial_groups: Record<string, string[]>;
  loud_finals: { rank: number; finals: Record<string, string> }[];
  homophone_bad: Record<string, string>;
}
export interface NannvData { male_frequency: { top50_double: string[]; top50_single: string[] }; chars: { 字: string; 倾向: string }[] }

const INITIALS = ['zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's'];
const YW: Record<string, string> = { yi: 'i', ya: 'ia', ye: 'ie', yao: 'iao', you: 'iou', yan: 'ian', yin: 'in', yang: 'iang', ying: 'ing', yong: 'iong', yu: 'ü', yue: 'üe', yuan: 'üan', yun: 'ün', wu: 'u', wa: 'ua', wo: 'uo', wai: 'uai', wei: 'uei', wan: 'uan', wen: 'uen', wang: 'uang', weng: 'ueng' };
const COMMON_SURNAMES = new Set('王李张刘陈杨周黄赵');

/** 'zhang1' → [声母, 韵母, 声调]。 */
export function parsePinyin(syl: string): [string, string, number] {
  const m = /^([a-zü]+?)([1-5])$/.exec(syl.toLowerCase().replace(/v/g, 'ü'));
  if (!m) return ['', syl, 5];
  const s = m[1];
  const tone = Number(m[2]);
  if (s in YW || /^[yw]/.test(s)) return ['', YW[s] ?? s, tone];
  const ini = INITIALS.find((i) => s.startsWith(i)) ?? '';
  let fin = s.slice(ini.length);
  if ('jqx'.includes(ini) && ini && fin.startsWith('u')) fin = 'ü' + fin.slice(1);
  fin = ({ ui: 'uei', un: 'uen', iu: 'iou' } as Record<string, string>)[fin] ?? fin;
  return [ini, fin, tone];
}
const rhymeCore = (f: string) => (f.length > 1 && 'iuü'.includes(f[0]) ? f.slice(1) : f);

/** 连姓念出来不好听的词（第十一轮 r13-7「沈凡」听着像「审犯」）。shortcut: 手挑的常见词，不是全表；有人再报再加。 */
const BAD_SOUND: [string, [string, string, number][], boolean][] = [...'审犯:shen3 fan4|犯人:fan4 ren2|犯法:fan4 fa3|饭桶:fan4 tong3|饭渣:fan4 zha1|肚子疼:du4 zi3 teng2|死人:si3 ren2|失败:shi1 bai4|失身:shi1 shen1|阳痿:yang2 wei3|猥琐:wei3 suo3|糊涂:hu2 tu2|笨蛋:ben4 dan4|傻子:sha3 zi3|骗子:pian4 zi3|流产:liu2 chan3|流氓:liu2 mang2|流血:liu2 xue4|无耻:wu2 chi3|无能:wu2 neng2|无用:wu2 yong4|妖精:yao1 jing1|猪头:zhu1 tou2|猪肉:zhu1 rou4|猪食:zhu1 shi2|狗屎:gou3 shi3|变态:bian4 tai4|倒霉:dao3 mei2|没命:mei2 ming4|没钱:mei2 qian2|没用:mei2 yong4|没戏:mei2 xi4|霉运:mei2 yun4|黑心:hei1 xin1|坏蛋:huai4 dan4|祸害:huo4 hai4|欠债:qian4 zhai4|赔钱:pei2 qian2|输光:shu1 guang1|牢饭:lao2 fan4|假货:jia3 huo4|假药:jia3 yao4|假正经:jia3 zheng4 jing1|贪污:tan1 wu1|胖子:pang4 zi3|聋子:long2 zi3|疯子:feng1 zi3|小三:xiao3 san1|收尸:shou1 shi1|完蛋:wan2 dan4|完了:wan2 le5|魔鬼:mo2 gui3|残废:can2 fei4|残疾:can2 ji2|烂人:lan4 ren2|土匪:tu3 fei3|尸体:shi1 ti3|白痴:bai2 chi1|白费:bai2 fei4|负心:fu4 xin1|下流:xia4 liu2|下贱:xia4 jian4|禽兽:qin2 shou4|送终:song4 zhong1|送死:song4 si3|废人:fei4 ren2|废物:fei4 wu4|阴险:yin1 xian3|愚蠢:yu2 chun3|神经病:shen2 jing1 bing4|屎尿:shi3 niao4|史前:shi3 qian2'
  .split('|').map((x) => [x, false] as const), ...'屎真香:shi3 zhen1 xiang1|猪一群:zhu1 yi4 qun2|卫生巾:wei4 sheng1 jin1|神经病:shen3 jing1 bing4|狐狸精:hu2 li2 jing1|犯贱:fan4 jian4|好贱:hao3 jian4|真贱:zhen1 jian4|真丑:zhen1 chou3|真讨厌:zhen1 tao3 yan4|来月经:lai4 yue4 jing1|脚后跟:jiao3 hou4 gen1|戴绿帽:dai4 lv4 mao4|猪大肠:zhu1 da4 chang2|猪八戒:zhu1 ba1 jie4|猪脑:zhu1 nao3|马桶:ma3 tong3|马屁:ma3 pi4|梅毒:mei2 du2|艾滋:ai4 zi1|避孕套:bi4 yun4 tao4|膀胱:pang2 guang1|包皮:bao1 pi2|高潮:gao1 chao2|不雅的词:yin1 jing1|不雅的词:yin1 mao2|阴谋:yin1 mou2|妓女:ji4 nv3|狐臭:hu2 chou4|胡闹:hu2 nao4|胡说:hu2 shuo1|牛粪:niu2 fen4|狗蛋:gou3 dan4|赔本:pei2 ben3|赖账:lai4 zhang4|赖皮:lai4 pi2|上吊:shang4 diao4|上当:shang4 dang4|毛病:mao2 bing4|没救:mei2 jiu4|胃疼:wei4 teng2|报废:bao4 fei4|白骨精:bai2 gu3 jing1|瘟神:wen1 shen2' // 盲审四 v14f-6：报来的「史珍香、朱逸群、魏生津、沈京冰」，连同常被拿来取笑的一起补
  .split('|').map((x) => [x, x.split(' ').length === 2] as const)].map(([x, exact]) => [x.split(':')[0], x.split(':')[1].split(' ').map(parsePinyin), exact]);
/** 连姓念，听着像哪个不好听的词：声母、韵母都一样，头一个字声调也一样。 */
export function badSound(syls: string[], fu: number): { at: number; n: number; word: string } | null {
  const P = syls.map(parsePinyin);
  for (let a = fu - 1; a < P.length; a++) for (const [word, W, exact] of BAD_SOUND) {
    if (a + W.length <= P.length && W.every((x, i) => x[0] === P[a + i][0] && x[1] === P[a + i][1] && ((i > 0 && !exact /* 后补的两个字的词，声调要全一样：高超不算「高潮」，毛秉文不算「毛病」 */) || x[2] === P[a + i][2]))) return { at: a, n: W.length, word };
  }
  return null;
}

/** 整个名字念出来就有谐音（史珍香）。只占前两个字的（郝建华）留在读音提示里说，不当头一句。 */
export const hasXieyin = (hints: string[], name: string) => hints.some((x) => x.startsWith(`「${name}」连着念`) || x.startsWith('读音容易让人联想到「'));
/** n 条要留意的，数得出来就照实说几处（盲审四 v14f-3）。 */
export const heedN = (n: number) => (n === 1 ? '有一处可斟酌' : n === 2 ? '有两处可斟酌' : '有几处可斟酌');

/** 读音提示（fu＝姓的字数）。 */
export function yinyunHints(hanzi: string, syls: string[], fu: number, yy: YinyunData): string[] {
  const P = syls.map(parsePinyin);
  const tones = P.map((p) => p[2]);
  const out: string[] = [];
  const group: Record<string, string> = {};
  for (const [g, lst] of Object.entries(yy.initial_groups)) for (const i of lst) group[i] = g;
  const rank: Record<string, number> = {};
  for (const g of yy.loud_finals) for (const f of Object.keys(g.finals)) rank[f] = g.rank;
  // 推算 C2：「韵母」「拗口」一条里说过，下面两字一组的不再说一遍
  let saidRhyme = false;
  if (new Set(tones).size === 1) {
    const sameRhyme = new Set(P.map((p) => rhymeCore(p[1]))).size === 1;
    saidRhyme = sameRhyme;
    out.push(`全名几个字声调相同，读起来平板、费力${sameRhyme ? '，韵母又相近' : ''}`);
  } else if (tones.slice(fu - 1).some((t, i, a) => i > 0 && t === a[i - 1])) {
    out.push('有相邻两个字声调相同，还可以；最好三个字声调都不同，或第一、三字同调');
  }
  if (fu === 2 && P.length > 2 && tones[0] === tones[1] && tones[2] === tones[1]) out.push('复姓两字同调时，名的第一个字最好不要再同调');
  const H = [...hanzi];
  // 第九轮 T7（v13-T1）：三个字都同一个声母（「唐甜甜」）合成一句，不按两两再说三遍
  const allSame = P.length > 2 && !!P[0][0] && P.every((p) => p[0] === P[0][0]);
  if (allSame) {
    const rhyme = P.findIndex((p, k) => k > 0 && p[1] === P[k - 1][1]);
    out.push(`「${hanzi}」${P.length === 3 ? '三' : P.length}个字都以 ${P[0][0]} 开头，读着拗口${rhyme > 0 ? `；「${H[rhyme - 1]}${H[rhyme]}」韵母也相同，像绕口令` : ''}`);
  }
  for (let a = fu - 1; a < P.length - 1 && !allSame; a++) {
    const [i1, i2] = [P[a][0], P[a + 1][0]];
    const g = group[i1];
    // 书中分组没收 f、r、w、y；同一个声母连着也拗口（第五轮扩字库后配出「睿嵘」）
    if (!(i1 && i1 === i2) && (!g || g !== group[i2])) continue;
    // 翘舌（zh ch sh）和平舌（z c s）书中归一组，但发音部位不同（第三轮试用 y1「陈思」）：交给下面「混在一起」那条说
    const qiao = (i: string) => ['zh', 'ch', 'sh'].includes(i);
    if (i1 && i2 && i1 !== i2 && g === 'zhchsh-zcs' && qiao(i1) !== qiao(i2)) continue;
    const head = !i1 && !i2 ? '两个字都没有声母，连着读容易粘成一个音' : i1 === i2 ? `两个字都以 ${i1} 开头，读着拗口` : `两个字开头的音（${i1}、${i2}）发音部位相同，连着读费力`;
    out.push(`「${H[a]}${H[a + 1]}」${head}${P[a][1] === P[a + 1][1] && !saidRhyme ? '，韵母也相同，像绕口令' : ''}`);
  }
  // 不相邻的字（姓和名的第二字、复姓和名）开头的音一样，也拗口（《起名指南》：避开和姓声母相同的字；第二轮试用「陈润春」）
  for (let a = 0; a < P.length && !allSame; a++)
    for (let b = Math.max(a + 2, fu); b < P.length; b++)
      if (P[a][0] && P[a][0] === P[b][0]) out.push(`「${H[a]}」「${H[b]}」都以 ${P[a][0]} 开头，读着拗口`);
  const inis = new Set(P.map((p) => p[0]));
  if (inis.has('n') && inis.has('l')) out.push('同时有 n 和 l 声母，有些地方的人分不清，不如只用其一');
  if (['zh', 'ch', 'sh'].some((x) => inis.has(x)) && ['z', 'c', 's'].some((x) => inis.has(x))) out.push('翘舌音（zh ch sh）和平舌音（z c s）混在一起，发音部位不同，连着读容易咬混，不如只用一组');
  const [, fin, t] = P[P.length - 1];
  if ((rank[fin] ?? 1) <= 1) out.push('最后一个字的韵母不够响亮，叫起来不够亮');
  if (t === 3) out.push('最后一个字是第三声（拐弯的调），响亮程度稍差');
  const bad = badSound(syls, fu);
  if (bad) out.unshift(`「${H.slice(bad.at, bad.at + bad.n).join('')}」连着念，听着像「${bad.word}」`);
  if (yy.homophone_bad[hanzi]) out.push(`读音容易让人联想到「${yy.homophone_bad[hanzi]}」`);
  return out;
}

/** 用字提示。lib 找不到的字算表外字。 */
export function yongziHints(xing: string, ming: string, gender: string, lib: ZiLib, yitizi: Set<string>, nannv: NannvData): string[] {
  const out: string[] = [];
  const all = [...xing, ...ming];
  // 字都没有的，只说这一条，别的提示（单名重名多）不凑
  const none = [...new Set(all)].filter((c) => !lib.get(c));
  if (none.length) return [`「${none.join('、')}」${none.length > 1 ? '这几个字' : '这个字'}的笔画查不到；太生僻，建议换`, ...none.filter((c) => yitizi.has(c) && !xing.includes(c)).map((c) => `「${c}」列为异体字，登记前请向当地办理机构核实`)];
  for (const ch of new Set(all)) { // 第八轮 U10（k1）：姓和名里同一个字出现两次，提示只说一次
    const e = lib.get(ch)!;
    if (lib.isFan(ch)) out.push(`「${ch}」是繁体字，对应的规范简化字「${e.z}」`);
    // 1955 年异体字表里后来恢复为规范字的（邱、於、淼、喆等，已在《通用规范汉字表》里）不算淘汰
    // 繁体本字（如「詠」是「咏」的繁体，香港常用）上一条已说，不再说成「已淘汰的异体字」（第三轮试用 m1）
    if (yitizi.has(ch) && !xing.includes(ch) && e.z !== ch && !lib.isFan(ch)) out.push(`「${ch}」列为异体字，登记前请向当地办理机构核实`);
  }
  const given = [...ming];
  if (given.length === 1) out.push('单名重名的人多，书中建议多用双名');
  if (given.length === 2 && given[0] === given[1]) out.push('叠字名（如「莉莉」）实际等于单名，重名的人多，更适合作小名');
  if (given.length > 1 && given[0] === '小') out.push('「小」字开头适合作小名，不宜作大名');
  if (COMMON_SURNAMES.has(xing) && (nannv.male_frequency.top50_double.includes(ming) || nannv.male_frequency.top50_single.includes(ming))) out.push(`常见姓配上很常用的名字「${ming}」，重名的人会很多`);
  // 第十轮 p23-5：明显像玩笑、小名的字，和近年扎堆的名字，不再说「没问题」。整理者按常见程度挑的，不是书中规则
  const odd = given.filter((c) => '狗猪蛋屎尿屁粪臭傻蠢笨呆痴疯贱骚奸淫娼妓鬼死尸坟病毒贼盗奴丑癌瘫残棺葬'.includes(c));
  if (odd.length) out.push(`「${[...new Set(odd)].join('、')}」字读着像玩笑或小名，作大名容易被取笑，建议换字`);
  if (TOO_COMMON.has(ming) || HOT_NAMES.has(ming)) out.push(`「${ming}」近年用得很多，同名的人会不少`);
  const bus = all.map((c) => lib.get(c)?.bu).filter(Boolean);
  if (all.length > 2 && bus.length === all.length && new Set(bus).size === 1) out.push('全名几个字偏旁相同，显得单调，书中说不宜');
  else if (given.length === 2 && lib.get(given[0])?.bu && lib.get(given[0])?.bu === lib.get(given[1])?.bu) out.push('名的两个字偏旁相同，显得单调');
  if (gender === '男' || gender === '女') {
    const other = gender === '男' ? '女' : '男';
    const hit = [...new Set(nannv.chars.filter((e) => e.倾向 === other && given.includes(e.字)).map((e) => e.字))];
    if (hit.length) out.push(`${hit.join('、')}多用在${other}孩名字里（不必太拘泥）`);
  }
  return out;
}

// ---------------------------------------------------------------- 自动配字（D-0015；创始人 2026-12-07「自动配字……也要做」）

/** 候选字：字、康熙笔画、字五行（《易经与起名》字库所注）、带声调数字的拼音（如 hao4）；性别倾向与刚柔（qiming-peizi.json）。 */
export interface PoolZi { z: string; n: number; wx: string; py: string; sex?: string | null; lei?: string | null }
/**
 * 两个字不搭（2026-12-07 试用里的「赵娥剑」「黄诗豹」）就不配在一起：一个阳刚（刚、强、威、峰……）一个阴柔（女字旁、花草、美、雅……）；
 * 两个都阳刚（「刚乾」「威栋」，太硬）；书中一个注男名用、一个注女名用。规则是整理者定的，不是书中原文。
 */
export const clash = (a: PoolZi, b: PoolZi) => (!!a.lei && !!b.lei && (a.lei !== b.lei || a.lei === '刚')) || (!!a.sex && !!b.sex && a.sex !== b.sex);
/** jin：读音和哪位知名人物相同（第四轮 I-23，只标一句）。 */
export interface Peizi { ming: string; n: number[]; w: Wuge; wx: string[]; fill: string[]; jin?: string; /** 偏男、都行、偏女（r13-8） */ sex: '男' | '' | '女'; py: string[] }

/** 稳定的伪随机序（同一个姓每次结果一样，又不按笔画扎堆）。 */
const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h ^ c.codePointAt(0)!, 16777619) >>> 0), 2166136261);

/** 名字补上了八字所缺的哪几种五行：名里有这种五行的字，或人格、地格、总格属这种五行（起名书的两种补法）。名单和详情都用它。 */
export const buWx = (que: string[], ziWx: string[], w: Wuge | null) => que.filter((q) => ziWx.includes(q) || (!!w && [w.ren, w.di, w.zong].some((n) => wxOfNum(n) === q)));
const GE_NAME = { ren: '人格', di: '地格', zong: '总格' } as const;
/**
 * 补上的五行是靠字补的还是靠格补的（第三轮试用 y3：「陈俊光」三个字都属火，名单却说补上了木，其实是总格 31 属木）。
 * 字里有就说「靠字补」，没有才看人格、地格、总格。返回如「木靠「林」字补」「木靠总格 31 补」，不缺或没补上返回空数组。
 */
export function buHow(bu: string[], zis: { z: string; wx: string | null }[], w: Wuge | null): string[] {
  return bu.map((q) => {
    const z = zis.find((x) => x.wx === q);
    if (z) return `${q}靠「${z.z}」字补`;
    const k = w && (['ren', 'di', 'zong'] as const).find((g) => wxOfNum(w[g]) === q);
    return k ? `${q}靠${GE_NAME[k]} ${w![k]} 补` : '';
  }).filter(Boolean);
}

/**
 * 填了名字时的一句总评（第三轮试用 y1：「你的名字总体好不好」没有一句结论）。
 * 只把下面各节的结果串起来：人格、地格、总格吉不吉，三才等级，读音、用字有没有毛病，八字缺的补没补上。不另下判断。
 */
export function nameVerdict(o: { grades: Grade[]; sancai?: string; yin: number; yong: number; /** 连姓念有谐音 */ xie?: boolean; que: string[]; bu: string[] }): string {
  const bad = o.grades.filter((g) => g === '凶').length;
  // fix16 E-13：没有凶数、只是三才凶的，结论直说「三才凶」，不先说「没有凶数」又说凶
  const sancaiOnly = !bad && (o.sancai ?? '').includes('凶');
  const parts = [
    sancaiOnly ? '' : bad ? `人格、地格、总格里有 ${bad} 个凶数` : o.grades.every((g) => g === '吉') ? '人格、地格、总格都是吉数' : '人格、地格、总格没有凶数',
    o.sancai && !sancaiOnly ? `三才${o.sancai}` : '',
    o.yin ? '读音有要留意的地方' : '读音顺口',
    o.yong ? '用字有要留意的地方' : '用字没问题',
    o.que.length ? (o.bu.length === o.que.length ? `出生时间里缺的${o.que.join('、')}补上了` : o.bu.length ? `出生时间里缺的补上了${o.bu.join('、')}` : `出生时间里缺的${o.que.join('、')}没补上`) : '',
  ].filter(Boolean);
  // 先给一句结论（第四轮 I-58：「总的来看」只是罗列）
  const sum = o.xie ? '念出来有谐音，再想想' : bad ? '笔画上有书里说不吉的地方' : sancaiOnly ? `人格、地格、总格本身都不凶，只是三才配起来书里说${o.sancai}` : o.yin || o.yong ? `大体不错，${heedN(o.yin + o.yong)}` : '整体不错';
  // 第六轮 I-19：先说凶数、三才凶，后面又说五格不必当真，读着打架；有凶的时候在同一句结论里说清这套算法的分量
  const tail = bad || sancaiOnly ? '凶数、三才是近代从日本传来的五格算法，不是古法，书里也说不必为此改名；名字好不好，主要还在意思、读音和字形。' : '笔画算法只作参考，名字好不好，主要还在意思、读音和字形。';
  return `${sum}：${parts.join('，')}。${tail}`;
}

/**
 * 知名人物的名字（第四轮 I-23 k18：配出「李易峰」，自填也说「用字没问题」）：同名的不配，读音相同的标一句。
 * shortcut: 手写的常见知名人物名单，只防明显撞名；要全面需另备名人库。
 */
const FAMOUS: [string, string][] = [
  ['李易峰', 'li yi feng'], ['吴亦凡', 'wu yi fan'], ['郑爽', 'zheng shuang'], ['张哲瀚', 'zhang zhe han'], ['李云迪', 'li yun di'], ['黄海波', 'huang hai bo'],
  ['柯震东', 'ke zhen dong'], ['房祖名', 'fang zu ming'], ['罗志祥', 'luo zhi xiang'], ['王力宏', 'wang li hong'], ['高云翔', 'gao yun xiang'], ['李小璐', 'li xiao lu'],
  ['刘德华', 'liu de hua'], ['张学友', 'zhang xue you'], ['周杰伦', 'zhou jie lun'], ['王菲', 'wang fei'], ['李连杰', 'li lian jie'], ['陈冠希', 'chen guan xi'],
  ['陈奕迅', 'chen yi xun'], ['林俊杰', 'lin jun jie'], ['张艺谋', 'zhang yi mou'], ['杨幂', 'yang mi'], ['赵丽颖', 'zhao li ying'], ['刘亦菲', 'liu yi fei'],
  ['范冰冰', 'fan bing bing'], ['王俊凯', 'wang jun kai'], ['王源', 'wang yuan'], ['黄晓明', 'huang xiao ming'], ['邓超', 'deng chao'], ['李晨', 'li chen'],
  ['吴京', 'wu jing'], ['胡歌', 'hu ge'], ['张杰', 'zhang jie'], ['李宇春', 'li yu chun'], ['周星驰', 'zhou xing chi'], ['梁朝伟', 'liang chao wei'],
  ['张国荣', 'zhang guo rong'], ['刘翔', 'liu xiang'], ['姚明', 'yao ming'], ['马云', 'ma yun'], ['李嘉诚', 'li jia cheng'], ['成龙', 'cheng long'],
  ['毛泽东', 'mao ze dong'], ['周恩来', 'zhou en lai'], ['邓小平', 'deng xiao ping'], ['江泽民', 'jiang ze min'], ['胡锦涛', 'hu jin tao'], ['习近平', 'xi jin ping'],
  ['李克强', 'li ke qiang'], ['孙中山', 'sun zhong shan'], ['蒋介石', 'jiang jie shi'], ['秦桧', 'qin hui'], ['和珅', 'he shen'],
];
/** 一个名字（简体）与读音（带不带声调都行）撞了哪位知名人物：same 同名，sound 读音相同。 */
export function famousOf(name: string, py: string[]): { same?: string; sound?: string } {
  const key = py.map((s) => s.replace(/\d/g, '').toLowerCase()).join(' ');
  const same = FAMOUS.find(([n]) => n === name)?.[0];
  return same ? { same } : { sound: FAMOUS.find(([, p]) => p === key)?.[0] };
}
/** 名字偏老气的（第四轮 I-05 n2 m3 点名的），配名字时不列。整理者按试用反馈挑的，不是书中规则。 */
// 第五轮 I-33（m3）：杰栋、永承
const OLD_NAMES = new Set(['远君', '修鸣', '懿章', '永林', '立承', '杰栋', '永承']);
/** 名字两个字连起来是个常用词、意思不适合作名的（第六轮 I-32 k18：「李宣言」），不列。shortcut: 手写的，只防明显的。 */
const WORD_MING = new Set(['宣言', '宣传', '宣布', '宣判', '言论', '文件', '文章', '文字', '明白', '和平', '安全', '国家', '世界', '新闻', '信息', '东西', '天气', '天下', '经济']);
/** 偏女气或是树名、做男孩名末字的（第六轮 I-32：「彬飒」「泓杉」）：第七轮 R10 起男孩名里不列。 */
const SOFT_TAIL = new Set(['飒', '杉']);
/** 姓的末字加名的首字成了常见词（第四轮 I-22：「周易婵」），配名字时不列。shortcut: 手写的常见词，只防明显的。 */
const XING_WORD = new Set(['周易', '周全', '张扬', '张狂', '王八', '马上', '马虎', '高兴', '胡说', '胡来', '白痴', '白费', '吴用', '钱财', '安全', '方便', '杨柳', '朱砂', '毛病', '史诗', '常见', '童话', '金钱', '黄金', '江湖', '韩信']);

/** 太大众的名字（第三轮试用 n2：「刘雨欣」太常见），配名字时不列。整理者按常见程度挑的，不是书中规则。 */
const TOO_COMMON = new Set(['雨欣', '欣怡', '诗涵', '雨涵', '思涵', '欣妍', '诗琪', '雨萱', '思雨']);
/** 近年新生儿里扎堆的名字（自己填时提醒一句，配名仍可列）。shortcut: 手挑的常见名单，不是统计全表；要更全再换公安部年度榜。 */
const HOT_NAMES = new Set(['子涵', '梓涵', '紫涵', '子轩', '梓轩', '梓萱', '子萱', '浩宇', '浩然', '宇轩', '雨桐', '语桐', '一诺', '依诺', '沐宸', '沐辰', '奕辰', '亦辰', '宇航', '欣怡', '可馨', '佳怡', '若汐', '艺涵', '俊杰', '子墨', '梓豪', '子豪', '皓轩', '诗涵', '奕泽', '沐阳', '语汐', '若曦']);
/** 「补上了……」一句话；不缺返回空串。 */
export function buSay(que: string[], bu: string[]): string {
  if (!que.length) return '';
  const rest = que.filter((q) => !bu.includes(q));
  if (!bu.length) return `没补上出生时间里缺的${que.join('、')}`;
  return `按笔画，补上了出生时间里缺的${rest.length ? `${bu.join('、')}，还缺${rest.join('、')}` : que.join('、')}`; // 字义上不是木，按笔画算是（r23e-5）
}

/** 字义平淡的字（凡：平凡），配得上也排在最后（第十一轮 r13-7、r40-11）。 */
const DULL = new Set('凡');

/** 名字偏男（0）、不分（1）、偏女（2）：看字的性别倾向和刚柔。 */
const sexRank = (zs: PoolZi[]) => (zs.some((z) => z.sex === '女' || z.lei === '柔') ? 2 : zs.some((z) => z.sex === '男' || z.lei === '刚') ? 0 : 1);

/**
 * 给定姓，从候选字里配出人格、地格、总格都是吉数，三才不凶（不要凶、半凶），读音没有《起名指南》所说毛病的名字。
 * 排序（最吉的在前，创始人 2026-12-07）：补上八字所缺五行多的 → 三才等级高的 → 天格、外格也吉的。同一个字最多出现两次。
 * 补五行、三才都一样的一档里，男名、女名、不分男女的轮流排（不选性别时前几名不全是女名，第二轮试用 u5）。
 * all：门槛不降（第三轮 I-16，D-0020）。「同一个字最多两次」的名单排在前面，其余同样合格、只是字重复的接在后面，一批批往下翻；
 * 往后翻的同一个字最多再出两次（D-0022 第 39 点，I-33）。
 */
export function peizi(xing: string, xingN: number[], xingPy: string[], pool: PoolZi[], len: 1 | 2, t81: Shu81, que: string[], yy: YinyunData, sancai?: SancaiTables, max = 120, all = false, pick: { duo?: string[]; want?: string; /** 给双胞胎配对用：同一个字不限次数 */ loose?: boolean } = {}): Peizi[] {
  const want = new Set(pick.want ?? ''); // 第十轮 p23-10：「想要的字」，名里至少有一个；不受同一个字最多出两次的限制
  const byN = new Map<number, PoolZi[]>();
  for (const p of pool) byN.set(p.n, [...(byN.get(p.n) ?? []), p]);
  const raw: { zs: PoolZi[]; c: number[]; fill: string[]; k: number; score: number }[] = [];
  for (const c of goodCombos(xingN, len, t81)) {
    const w = wuge(xingN, c)!;
    const sc = sancai ? SANCAI_RANK[sancaiOf(w, sancai).grade] ?? 0 : 4;
    if (sc <= SANCAI_RANK.半凶) continue;
    // 同样补五行时：三才等级高的在前，再看天格、外格是否也吉
    const base = sc * 10 + [w.tian, w.wai].filter((n) => gradeOf(n, t81) === '吉').length;
    const [la, lb] = c.map((n) => byN.get(n) ?? []);
    const pairs = len === 1 ? la.map((a) => [a]) : la.flatMap((a) => (lb ?? []).filter((b) => b.z !== a.z && a.z !== '小' && !clash(a, b)).map((b) => [a, b]));
    for (const zs of pairs) {
      if (want.size && !zs.some((z) => want.has(z.z))) continue;
      const fill = buWx(que, zs.map((z) => z.wx), w);
      // 第七轮 R10（k18）：「彬飒」「鸿杉」这类男孩名排后仍在名单里，读着别扭，直接不列（女孩名里照用）
      if (zs.length > 1 && SOFT_TAIL.has(zs[zs.length - 1].z) && !zs.some((z) => z.sex === '女')) continue;
      raw.push({ zs, c, fill, k: hash(xing + zs.map((z) => z.z).join('')), score: zs.reduce((n, z) => n - (pick.duo?.includes(z.wx) ? 300 : 0) - (DULL.has(z.z) ? 5000 : 0), 0) + que.filter((q) => zs.some((z) => z.wx === q)).length * 1000 + fill.length * 100 + base }); // 第十轮 p23-3：靠字补的在前，靠笔画格补的在后；出生时间里已经过多的那样五行，字再加就往后排
    }
  }
  raw.sort((a, b) => b.score - a.score || a.k - b.k);
  const used = new Map<string, number>();
  const kept: (typeof raw)[number][] = [];
  const rest: (typeof raw)[number][] = [];
  const seen = new Set<string>();
  for (const r of raw) {
    if (!all && kept.length >= max) break;
    const ming = r.zs.map((z) => z.z).join('');
    if (TOO_COMMON.has(ming) || yinyunHints(xing + ming, [...xingPy, ...r.zs.map((z) => z.py)], xingN.length, yy).length) continue;
    // 第四轮：颠倒重复（冠俊、俊冠）只留一个（I-21）；偏老的名、姓加首字成词（I-05 I-22）、知名人物同名（I-23）不列
    // 第五轮 I-32（k18）：和知名人物读音相同或相近（不论声调，如「李宜峰」近「李易峰」）的也不列
    if (seen.has([...ming].reverse().join('')) || OLD_NAMES.has(ming) || WORD_MING.has(ming) || XING_WORD.has(xing.slice(-1) + ming[0]) || famousOf(xing + ming, []).same || famousOf(xing + ming, [...xingPy, ...r.zs.map((z) => z.py)]).sound) continue;
    seen.add(ming);
    if (!pick.loose && r.zs.some((z) => !want.has(z.z) && (used.get(z.z) ?? 0) >= 2) || kept.length >= max) {
      if (all) rest.push(r);
      continue;
    }
    r.zs.forEach((z) => used.set(z.z, (used.get(z.z) ?? 0) + 1));
    kept.push(r);
  }
  const out = interleave(kept, xingN);
  const byMing = new Map(raw.map((r) => [r.zs.map((z) => z.z).join(''), r.zs.map((z) => z.py)]));
  const mark = (l: Peizi[]) => l.map((p) => {
    const sound = famousOf(xing + p.ming, [...xingPy, ...(byMing.get(p.ming) ?? [])]).sound;
    return sound ? { ...p, jin: sound } : p;
  });
  // D-0022 第 39 点（I-33）：往后翻的名单里同一个字最多再出两次（「冠」前面两次，后面不再一直出），其余不列
  const more = new Map<string, number>();
  const rest2 = rest.filter((r) => !r.zs.some((z) => !want.has(z.z) && (more.get(z.z) ?? 0) >= 2) && (r.zs.forEach((z) => more.set(z.z, (more.get(z.z) ?? 0) + 1)), true));
  return mark(all ? [...out, ...spread(interleave(rest2, xingN), out)] : out);
}

/** 双胞胎的一对名字：同一位置共一个字。 */
export interface Pair { a: Peizi; b: Peizi; zi: string }
/**
 * 双胞胎（D-0039、r23-4）：两份名单里各取一个，同一位置用同一个字，另一个字声母、韵母都不同，叫起来分得清；
 * 每个名字只用一次，同一个字最多两对。a、b 是同一份名单时就是两个男孩（女孩）。
 */
export function twins(a0: Peizi[], b0: Peizi[], max = 24): Pair[] {
  const bright = (l: Peizi[]) => { const x = l.filter((p) => ![...p.ming].some((c) => DULL.has(c))); return x.length ? x : l; }; // 指名要「凡」的才出
  const [a, b] = [bright(a0), bright(b0)];
  const out: Pair[] = [];
  const used = new Set<string>();
  const count = new Map<string, number>();
  const by = new Map<string, Peizi[]>();
  for (const y of b) [...y.ming].forEach((c, i) => by.set(c + i, [...(by.get(c + i) ?? []), y]));
  for (const cap of [1, 2]) for (const x of a) { // 先每个字出一对，再出第二对，不连着两对共一个字
    if (out.length >= max) break;
    if (used.has(x.ming)) continue;
    for (const i of [0, 1]) {
      const zi = x.ming[i], j = 1 - i;
      if ((count.get(zi) ?? 0) >= cap) continue;
      const [ini, fin] = parsePinyin(x.py[j]);
      const y = by.get(zi + i)?.find((q) => q.ming !== x.ming && !used.has(q.ming) && !x.ming.includes(q.ming[j]) && parsePinyin(q.py[j])[0] !== ini && parsePinyin(q.py[j])[1] !== fin);
      if (!y) continue;
      out.push({ a: x, b: y, zi });
      used.add(x.ming).add(y.ming);
      count.set(zi, (count.get(zi) ?? 0) + 1);
      break;
    }
  }
  return out;
}

/**
 * 往后翻的名单里同一个字不连着出（第四轮 I-21：「冠」连出 5 次）：每次挑最近 6 个里没用过这些字的下一个。
 * 第五轮 I-08（n2：男孩 12 个里「承」占 5 个）：最近 6 个都用过时，挑字用得最少的，前面名单（before）用过的字也算。
 * 第五轮扩字库后（「琰」占了剩下名字的一成，全挤在末尾连出）：「用得少」按这个字已用的占它全部名字的比例算，
 * 每个字均匀摊到整张名单里；会连着三个名字出同一个字的最后才挑。
 * shortcut: 只在剩下的前 60 个里挑，名单很长时够用。
 */
function spread(l: Peizi[], before: Peizi[] = []): Peizi[] {
  const left = [...l];
  const out: Peizi[] = [];
  const count = new Map<string, number>();
  for (const p of before) for (const c of p.ming) count.set(c, (count.get(c) ?? 0) + 1);
  const total = new Map(count);
  for (const p of left) for (const c of p.ming) total.set(c, (total.get(c) ?? 0) + 1);
  while (left.length) {
    const last = [...before, ...out].slice(-6).map((p) => p.ming);
    const recent = last.join('');
    const cost = (p: Peizi) =>
      [...p.ming].filter((c) => last.length >= 2 && last.slice(-2).every((m) => m.includes(c))).length * 1000 +
      [...p.ming].filter((c) => recent.includes(c)).length +
      Math.max(...[...p.ming].map((c) => (count.get(c) ?? 0) / total.get(c)!));
    const i = left.slice(0, 60).reduce((b, p, k) => (cost(p) < cost(left[b]) ? k : b), 0);
    const [p] = left.splice(i, 1);
    for (const c of p.ming) count.set(c, (count.get(c) ?? 0) + 1);
    out.push(p);
  }
  return out;
}

/** 同一档（补五行个数、三才等级相同）里按男、女、不分轮流取。 */
function interleave(kept: { zs: PoolZi[]; c: number[]; fill: string[]; score: number }[], xingN: number[]): Peizi[] {
  const out: Peizi[] = [];
  for (let i = 0; i < kept.length; ) {
    const tier = Math.floor(kept[i].score / 10);
    let j = i;
    while (j < kept.length && Math.floor(kept[j].score / 10) === tier) j++;
    const bins: (typeof kept)[number][][] = [[], [], []];
    for (const r of kept.slice(i, j)) bins[sexRank(r.zs)].push(r);
    for (let k = 0; out.length < j; k++) for (const b of [bins[0], bins[2], bins[1]]) if (b[k]) out.push({ ming: b[k].zs.map((z) => z.z).join(''), n: b[k].c, w: wuge(xingN, b[k].c)!, wx: b[k].zs.map((z) => z.wx), fill: b[k].fill, sex: (['男', '', '女'] as const)[sexRank(b[k].zs)], py: b[k].zs.map((z) => z.py) });
    i = j;
  }
  return out;
}
