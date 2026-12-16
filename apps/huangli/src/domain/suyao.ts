/**
 * 推算「宿曜本命宿」（2026-12-15）：《宿曜经》（唐不空译、杨景风注）按农历月日推本命宿、三九秘宿、两人结交、某天对本人宜忌、甘露／金刚峰／罗刹日。
 * 依据：docs/knowledge/tianwen/B056-宿曜经.md（二节推法 :49–62、五节三九 :150–176、六节曜宿相合日 :177–235）；
 * 数据 docs/sources/data/B056-yuexiu.json、B056-tables.json；《选择》（古今图书集成）录本 docs/knowledge/zeri/B085-选择.md:566–592、:705–714。
 * 各表很小，照书抄在下面（行号见注）；tests/suyao.test.ts 逐格对照 JSON。AI 录入整理；创始人 2026-12-06 授权默认审定。
 * 七曜陵犯、六害宿要知道当时五星在哪一宿（经云问司天者），不做。闰月：经文未说，按所闰的本月算（与「古书论日」同一口径）。
 */
import { Solar } from 'lunar-javascript';

/** 二十七宿（除牛），角起（B056.md:43）。 */
export const XIU27 = '角亢氐房心尾箕斗女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸';
/** 正月至十二月十五日（望日）所值的宿（B056.md:54；B085.md:710）。 */
export const WANG = '翼角氐心箕女室娄昴觜鬼星';
/** 三九秘宿名，按「从本命宿起数第几宿」（0 起；B056-tables.json sanjiu.names_by_offset）。 */
export const NAMES = [...'命荣衰安危成坏友亲业荣衰安危成坏友亲胎荣衰安危成坏友亲'];
export const JIU = ['一九', '二九', '三九'] as const;

const at = (i: number) => XIU27[((i % 27) + 27) % 27];
/** 经文推法：望宿起，十五日前逆数、后顺数（B056.md:59）。 */
export const xiuOf = (m: number, d: number) => at(XIU27.indexOf(WANG[m - 1]) + d - 15);
/** 简算：生日数加 13，从望宿起顺数（望宿为 1），满 27 去之（B056.md:60；B085.md:712）。 */
export function xiuJian(m: number, d: number) {
  const n = (d + 13) % 27 || 27;
  return at(XIU27.indexOf(WANG[m - 1]) + n - 1);
}

export type Pos = { xiu: string; name: string; jiu: (typeof JIU)[number]; k: number };
/** 宿 x 落在本命宿 ben 的三九哪一位。 */
export function posOf(ben: string, x: string): Pos {
  const k = (XIU27.indexOf(x) - XIU27.indexOf(ben) + 27) % 27;
  return { xiu: x, name: NAMES[k], jiu: JIU[Math.floor(k / 9)], k };
}
/** 本命宿起的三九二十七位。 */
export const sanjiu = (ben: string): Pos[] => Array.from({ length: 27 }, (_, k) => posOf(ben, at(XIU27.indexOf(ben) + k)));

/** 公历日 → 农历月日与宿（闰月按本月）。 */
export function lunarOf(date: string) {
  const [y, mo, d] = date.split('-').map(Number);
  const l = Solar.fromYmd(y, mo, d).getLunar();
  const m0 = l.getMonth() as number;
  const m = Math.abs(m0);
  const day = l.getDay() as number;
  return { m, d: day, leap: m0 < 0, text: `${m0 < 0 ? '闰' : ''}${l.getMonthInChinese()}月${l.getDayInChinese()}`, xiu: xiuOf(m, day), week: Solar.fromYmd(y, mo, d).getWeek() as number, xiu28: l.getXiu() as string };
}

/**
 * 结交（B056-tables.json sanjiu.jiejiao_P12「榮、安、成、友、親為善可交」）；《选择》录本作荣、成、友、亲（B085.md:579）。两说并列。
 */
export const JIAO_JING = '荣安成友亲';
export const JIAO_XUANZE = '荣成友亲';
export function relation(a: string, b: string) {
  const bInA = posOf(a, b);
  const aInB = posOf(b, a);
  const ok = (s: string) => s.includes(bInA.name) && s.includes(aInB.name);
  return { bInA, aInB, jing: ok(JIAO_JING), xuanze: ok(JIAO_XUANZE) };
}

/**
 * 当日月宿落在本人三九某位时的宜忌（白话转述）：卷上 B056-tables.json zhiri_juanshang_P12（= B085.md:581–589 表），卷下 zhiri_juanxia_P27。
 * 卷上没有说「荣」；卷上「危」既在不宜之列又宜结交婚姻，原文如此（B085.md:591）。业宿两卷相反，都列。
 */
const SHANG: Record<string, string> = {
  命: '不宜办大事。', 胎: '不宜办大事。', 业: '做什么都吉祥。',
  衰: '不宜远行、搬迁、买卖、裁衣、剃头剪指甲。',
  危: '宜交朋友、谈婚事、聚会宴请；同一段又把危和衰、坏并列，说不宜远行、搬迁、买卖、裁衣、剃头。',
  坏: '不宜远行、搬迁、买卖、裁衣、剃头剪指甲；只宜镇压、降伏仇敌这类事。',
  安: '宜搬动远行、修整园宅、置办床铺、设坛场。', 成: '宜学习求道、配药。', 友: '宜交朋友，大吉。', 亲: '宜交朋友，大吉。',
};
const XIA: Record<string, string> = {
  命: '不宜办大事。', 胎: '不宜办大事。', 业: '做事好坏都难成，很不顺。',
  荣: '宜上任、拜见长辈上司、递交文书、做买卖、裁穿新衣、洗浴，各种好事都吉。',
  衰: '只宜消灾、治病一类的事。',
  危: '宜交朋友、定婚事、聚会宴请；另一处又说危日不宜远行、搬迁、买卖、婚事、裁衣、剃头、洗浴。',
  坏: '只宜镇压、降伏仇敌，其余都不宜；也不宜远行、搬迁、买卖、婚事、裁衣、剃头、洗浴。',
  安: '宜搬家入宅、修造园宅、安床、设坛场。', 成: '宜学习修道、配养生的药。', 友: '宜交朋友、定婚事、聚会宴请。', 亲: '宜交朋友、定婚事、聚会宴请。',
};
/** 卷下「又一说」：命、胎、危、坏宿日不宜出行、剃发、裁衣、剪指甲。 */
export const XIA_ALSO = '命胎危坏';

/** 曜宿相合的三种日子（B056.md:200–204；tables.json ganlu_jingang_luocha_P15_P27）：七曜即星期，日曜＝星期日。 */
const YAO = '日月火水木金土';
export const SPECIAL: { name: string; xiu: string; say: string }[] = [
  { name: '甘露日', xiu: '轸毕尾柳鬼房星', say: '经里说是大吉祥的日子，宜学道、受戒、出家、建寺一类的事。' },
  { name: '金刚峰日', xiu: '尾心壁昴井张亢', say: '经里说宜做降伏、护摩一类刚猛的事。' },
  { name: '罗刹日', xiu: '胃鬼翼参氐奎柳', say: '经里说这天不宜办大事。' },
];
export const specialOf = (week: number, xiu: string) => SPECIAL.find((s) => s.xiu[week] === xiu);
export const yaoOf = (week: number) => `${YAO[week]}曜`;

export interface Person { date: string; m: number; d: number; leap: boolean; text: string; xiu: string }
export const personOf = (date: string): Person => {
  const l = lunarOf(date);
  return { date, m: l.m, d: l.d, leap: l.leap, text: l.text, xiu: l.xiu };
};

export interface DayFor {
  date: string; text: string; leap: boolean; xiu: string; xiu28: string; week: number; pos: Pos;
  shang?: string; xia: string; also: boolean; special?: (typeof SPECIAL)[number];
}
export function dayFor(ben: string, date: string): DayFor {
  const l = lunarOf(date);
  const pos = posOf(ben, l.xiu);
  return { date, text: l.text, leap: l.leap, xiu: l.xiu, xiu28: l.xiu28, week: l.week, pos, shang: SHANG[pos.name], xia: XIA[pos.name], also: XIA_ALSO.includes(pos.name), special: specialOf(l.week, l.xiu) };
}
