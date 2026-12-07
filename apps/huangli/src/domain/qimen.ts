/**
 * 时家奇门转盘起局。
 * 依据：B046《奇门遁甲统宗》第一节「时家起局算法」七步与第二节「超神接气与置闰」；B047《御定奇门宝鉴》钓叟歌注与释义。
 * 排盘逻辑逐行移植自 docs/knowledge/qimen/qimen_pan.py（35 项例题自检全过）；置闰移植自 zhirun_check.js
 * （阈值：超神 ≥ 8 日于芒种、大雪后置闰，可完整复现 B046 康熙五十六至五十八年例）。
 * 宫号洛书：1 坎 2 坤 3 震 4 巽 5 中 6 乾 7 兑 8 艮 9 离。AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import { Solar } from 'lunar-javascript';
import { GAN, JIAZI, gi, ke, xing } from './ganzhi';

export const RING = [1, 8, 3, 4, 9, 2, 7, 6];
export const GONG_NAME: Record<number, string> = { 1: '坎', 2: '坤', 3: '震', 4: '巽', 5: '中', 6: '乾', 7: '兑', 8: '艮', 9: '离' };
const STAR: Record<number, string> = { 1: '蓬', 2: '芮', 3: '冲', 4: '辅', 5: '禽', 6: '心', 7: '柱', 8: '任', 9: '英' };
const DOOR: Record<number, string> = { 1: '休', 2: '死', 3: '伤', 4: '杜', 6: '开', 7: '惊', 8: '生', 9: '景' };
/** 八神：值符、腾蛇、太阴、六合、勾陈（下兼白虎）、朱雀（下兼玄武）、九地、九天。 */
export const GOD = ['符', '蛇', '阴', '合', '勾', '雀', '地', '天'];
export const GOD_NAME: Record<string, string> = { 符: '值符', 蛇: '腾蛇', 阴: '太阴', 合: '六合', 勾: '勾陈', 雀: '朱雀', 地: '九地', 天: '九天' };
const SEQ = '戊己庚辛壬癸丁丙乙';
const XUN_YI = '戊己庚辛壬癸';
const mod = (a: number, n: number) => ((a % n) + n) % n;

export function dipan(yang: boolean, ju: number): Record<number, string> {
  const d: Record<number, string> = {};
  for (let k = 0; k < 9; k++) d[mod(ju - 1 + (yang ? k : -k), 9) + 1] = SEQ[k];
  return d;
}

export interface QimenPan {
  di: Record<number, string>;
  /** 天盘：宫 → [星（寄宫带禽）, 天盘干（寄宫带中五之干）]。 */
  tian: Record<number, [string, string]>;
  men: Record<number, string>;
  shen: Record<number, string>;
  zhifu: string;
  zhishi: string;
  fuAt: number;
  shiAt: number;
}

/** h：时干支序号 0..59；ji：中五寄宫（默认 2 坤；一本阴遁寄艮 8）。 */
export function pan(yang: boolean, ju: number, h: number, ji = 2): QimenPan {
  const d = dipan(yang, ju);
  const where: Record<string, number> = {};
  for (const [p, g] of Object.entries(d)) where[g] = Number(p);
  const j = (p: number) => (p === 5 ? ji : p);
  const stem = h % 10;
  const yi = XUN_YI[(h - stem) / 10];
  const src = where[yi];
  const tg = stem === 0 ? yi : GAN[stem];
  const tgt = j(where[tg]);
  const off = RING.indexOf(tgt) - RING.indexOf(j(src));
  const tian: Record<number, [string, string]> = {};
  RING.forEach((p, i) => {
    const s = RING[mod(i - off, 8)];
    tian[p] = [STAR[s] + (s === ji ? '禽' : ''), d[s] + (s === ji ? d[5] : '')];
  });
  const land = j(mod(src - 1 + (yang ? stem : -stem), 9) + 1);
  const doff = RING.indexOf(land) - RING.indexOf(j(src));
  const men: Record<number, string> = {};
  for (const p of RING) men[RING[mod(RING.indexOf(p) + doff, 8)]] = DOOR[p];
  const shen: Record<number, string> = {};
  for (let k = 0; k < 8; k++) shen[RING[mod(RING.indexOf(tgt) + (yang ? k : -k), 8)]] = GOD[k];
  return { di: d, tian, men, shen, zhifu: STAR[src], zhishi: DOOR[j(src)], fuAt: tgt, shiAt: land };
}

/** 天盘某干加地盘某干所在的宫。 */
export const find = (p: QimenPan, up: string, down: string) => RING.filter((q) => p.tian[q][1].includes(up) && p.di[q] === down);

// ---------- 局数：超神接气置闰 ----------
const QI24 = ['冬至', '小寒', '大寒', '立春', '雨水', '惊蛰', '春分', '清明', '谷雨', '立夏', '小满', '芒种', '夏至', '小暑', '大暑', '立秋', '处暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪'];
/** 阴阳二遁顺逆起例（上中下元局数）。 */
export const JU_TABLE: Record<string, [number, number, number]> = {
  冬至: [1, 7, 4], 惊蛰: [1, 7, 4], 小寒: [2, 8, 5], 大寒: [3, 9, 6], 春分: [3, 9, 6], 立春: [8, 5, 2], 雨水: [9, 6, 3], 清明: [4, 1, 7], 立夏: [4, 1, 7], 谷雨: [5, 2, 8], 小满: [5, 2, 8], 芒种: [6, 3, 9],
  夏至: [9, 3, 6], 白露: [9, 3, 6], 小暑: [8, 2, 5], 大暑: [7, 1, 4], 秋分: [7, 1, 4], 立秋: [2, 5, 8], 处暑: [1, 4, 7], 霜降: [5, 8, 2], 小雪: [5, 8, 2], 寒露: [6, 9, 3], 立冬: [6, 9, 3], 大雪: [4, 7, 1],
};
const YIN = new Set(QI24.slice(12));
const UPPER: Record<string, string> = { DONG_ZHI: '冬至', XIAO_HAN: '小寒', DA_HAN: '大寒', LI_CHUN: '立春', YU_SHUI: '雨水', JING_ZHE: '惊蛰', DA_XUE: '大雪' };
const dayNum = (y: number, m: number, d: number) => Math.round(Date.UTC(y, m - 1, d) / 86400000);
const REF = dayNum(2026, 12, 6); // 甲寅日（序号 50），lunar-javascript 核对
export const dayGzIndex = (dn: number) => mod(dn - REF + 50, 60);
const ymdOf = (dn: number) => new Date(dn * 86400000).toISOString().slice(0, 10);

const qiCache = new Map<number, [string, number][]>();
/** 某公历年前后的节气交节日（北京时间日期 → 日序）。 */
function qiOfYear(y: number): [string, number][] {
  let v = qiCache.get(y);
  if (!v) {
    const table = Solar.fromYmd(y, 6, 1).getLunar().getJieQiTable() as Record<string, { getYear(): number; getMonth(): number; getDay(): number }>;
    v = Object.entries(table).map(([k, s]) => [UPPER[k] ?? k, dayNum(s.getYear(), s.getMonth(), s.getDay())] as [string, number]).filter(([n]) => QI24.includes(n));
    qiCache.set(y, v);
  }
  return v;
}

export interface QimenSegment { start: string; jieqi: string; run: boolean; diff: number | null; yang: boolean }
/** 自 fromYear 起逐个上元符头领节气，列到 toYear 年底。 */
export function segments(fromYear: number, toYear: number, threshold = 8): (QimenSegment & { f: number })[] {
  const seen = new Map<string, [string, number]>();
  for (let y = fromYear - 1; y <= toYear + 1; y++) for (const q of qiOfYear(y)) seen.set(`${q[0]}@${q[1]}`, q);
  const jq = [...seen.values()].sort((a, b) => a[1] - b[1]);
  let i0 = dayNum(fromYear, 1, 1);
  while (dayGzIndex(i0) % 15) i0++;
  let label = jq.findIndex(([, at]) => at - i0 >= -7 && at - i0 <= 7);
  const end = dayNum(toYear + 1, 1, 1);
  const out: (QimenSegment & { f: number })[] = [];
  for (let f = i0; f < end && label + 1 < jq.length; f += 15) {
    const [name, at] = jq[label];
    const diff = at - f;
    const prev = out[out.length - 1];
    if ((name === '夏至' || name === '冬至') && diff >= threshold && prev && !prev.run) {
      out.push({ f, start: ymdOf(f), jieqi: prev.jieqi, run: true, diff: null, yang: prev.yang });
      continue;
    }
    out.push({ f, start: ymdOf(f), jieqi: name, run: false, diff, yang: !YIN.has(name) });
    label++;
  }
  return out;
}

export interface QimenJu { yang: boolean; ju: number; yuan: '上' | '中' | '下'; jieqi: string; run: boolean; diff: number | null; futou: string; dayGz: string; hourGz: string }
/** 置闰法从 1900 年起推（自 1700 年起推结果相同，见测试）。 */
export const ANCHOR_YEAR = 1900;
/** 公历日期时刻 → 局。23 时起属次日子时。 */
export function qimenJu(y: number, m: number, d: number, hh: number, threshold = 8): QimenJu {
  const dn = dayNum(y, m, d) + (hh >= 23 ? 1 : 0);
  const segs = segments(ANCHOR_YEAR, y + 1, threshold);
  const s = [...segs].reverse().find((x) => x.f <= dn)!;
  const yuanIdx = Math.min(2, Math.floor((dn - s.f) / 5));
  const dg = dayGzIndex(dn);
  const hz = Math.floor(((hh + 1) % 24) / 2);
  const hg = mod(((dg % 10) % 5) * 12 + hz, 60);
  return { yang: s.yang, ju: JU_TABLE[s.jieqi][yuanIdx], yuan: '上中下'[yuanIdx] as '上', jieqi: s.jieqi, run: s.run, diff: s.diff, futou: ymdOf(s.f), dayGz: JIAZI[dg], hourGz: JIAZI[hg] };
}

// ---------- 格局（B046 第四节、B047） ----------
export interface QimenGe { name: string; gong: number | null; note: string; ji: boolean }
const PAIRS: [string, string, string, boolean, string][] = [
  ['戊', '丙', '青龙返首', true, '百事吉，利主'],
  ['丙', '戊', '飞鸟跌穴', true, '百事吉，利客'],
  ['乙', '辛', '青龙逃走', false, '失财、身残；不利客'],
  ['辛', '乙', '白虎猖狂', false, '财耗；客胜主败'],
  ['癸', '丁', '腾蛇夭矫', false, '惊疑；主宜固守'],
  ['丁', '癸', '朱雀投江', false, '文书口舌；主胜客败'],
  ['庚', '癸', '大格', false, '车破马倒，中道而止'],
  ['庚', '己', '刑格', false, '车破马倒，中道而止'],
  ['庚', '壬', '小格', false, '车破马倒，中道而止'],
  ['庚', '丙', '太白入荧', false, '贼来'],
  ['丙', '庚', '荧入太白', false, '贼去'],
];
const MENPO: Record<string, number[]> = { 开: [3, 4], 惊: [3, 4], 休: [9], 生: [1], 死: [1], 景: [6, 7], 伤: [8, 2], 杜: [2, 8] };
const JIXING: Record<string, number> = { 戊: 3, 己: 2, 庚: 8, 辛: 9, 壬: 4, 癸: 4 };

export function qimenGe(p: QimenPan, dayGz: string, hourGz: string): QimenGe[] {
  const out: QimenGe[] = [];
  // 星在本宫时天盘干就是本宫地盘干（含寄来的中五之干），不算「加」
  for (const [up, down, name, ji, note] of PAIRS) for (const q of find(p, up, down)) if (p.tian[q][0][0] !== STAR[q]) out.push({ name, gong: q, note, ji });
  for (const q of RING) {
    const m = p.men[q];
    if (MENPO[m]?.includes(q)) out.push({ name: `门迫（${m}门临${GONG_NAME[q]}）`, gong: q, note: '门克宫，吉门不吉、凶门更凶', ji: false });
  }
  for (const [qi, q] of [['乙', 2], ['丙', 6], ['丁', 8]] as const) if (p.tian[q][1].includes(qi)) out.push({ name: `三奇入墓（${qi}临${GONG_NAME[q]}）`, gong: q, note: '奇入墓，不可用', ji: false });
  const yi = p.tian[p.fuAt][1][0];
  if (JIXING[yi] === p.fuAt) out.push({ name: '六仪击刑', gong: p.fuAt, note: '值符之仪临刑宫，不可用', ji: false });
  const dg = dayGz[0];
  const hg = hourGz[0];
  if (ke(xing(hg), xing(dg)) && gi(hg) % 2 === gi(dg) % 2) out.push({ name: '五不遇时', gong: null, note: '时干克日干，日月损光明', ji: false });
  if (RING.every((q) => p.tian[q][0][0] === STAR[q])) out.push({ name: '伏吟', gong: null, note: '星在本宫，主静', ji: false });
  if (RING.every((q) => p.tian[q][0][0] === STAR[RING[mod(RING.indexOf(q) + 4, 8)]])) out.push({ name: '反吟', gong: null, note: '星加对宫，主反复', ji: false });
  return out;
}

// ---------- 白话解释（据《奇门遁甲统宗》卷二「八门所主」「九星所主」） ----------
/** 八门：吉凶与所宜。 */
export const DOOR_MEANING: Record<string, { ji: '吉' | '平' | '凶'; good: string }> = {
  开: { ji: '吉', good: '远行、嫁娶、搬家、营建、求财、见贵人、考试都相宜（只是不宜治政）' },
  休: { ji: '吉', good: '嫁娶、搬家、营建、求财都相宜，面见上级、到任、拜见贵人最好' },
  生: { ji: '吉', good: '求财、嫁娶、搬家、见贵人、考试相宜；只有埋葬不宜' },
  伤: { ji: '凶', good: '只宜收债、捕猎、追捕' },
  杜: { ji: '平', good: '宜躲避、隐藏、捕盗；其他事不宜' },
  景: { ji: '平', good: '宜上书献策、求见贵人、宴会' },
  死: { ji: '凶', good: '只宜吊丧、埋葬、捕猎' },
  惊: { ji: '凶', good: '只宜捕盗、处理官司是非' },
};
/** 九星：吉凶等级（书中：辅禽心大吉，冲任小吉，蓬芮大凶，英柱小凶）与所宜。 */
export const STAR_MEANING: Record<string, { ji: string; good: string }> = {
  辅: { ji: '大吉', good: '嫁娶、搬家、营建、经商、见贵人、考试都宜' },
  禽: { ji: '大吉', good: '嫁娶、搬家、营建、经商、祭祀祈福都宜' },
  心: { ji: '大吉', good: '嫁娶、搬家、营建、见贵人、考试宜' },
  冲: { ji: '小吉', good: '宜武职上任、报怨；嫁娶营建不宜' },
  任: { ji: '小吉', good: '嫁娶、见贵人宜；搬家营建不宜' },
  英: { ji: '小凶', good: '见贵人、考试可用；营建防火' },
  柱: { ji: '小凶', good: '诸事不宜，只宜修垒练兵' },
  蓬: { ji: '大凶', good: '诸事不宜，只宜安边筑城' },
  芮: { ji: '大凶', good: '诸事不宜，只宜尊师交友' },
};
export const GONG_DIR: Record<number, string> = { 1: '正北', 2: '西南', 3: '正东', 4: '东南', 5: '中央', 6: '西北', 7: '正西', 8: '东北', 9: '正南' };
