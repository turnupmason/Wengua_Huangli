/**
 * 推算「宿曜本命宿」（2026-12-15）：《宿曜经》（唐不空译、杨景风注）按农历月日推本命宿、三九秘宿、两人结交、某天对本人宜忌、甘露／金刚峰／罗刹日。
 * 依据：docs/knowledge/tianwen/B056-宿曜经.md（二节推法 :49–62、五节三九 :150–176、六节曜宿相合日 :177–235）；
 * 数据 docs/sources/data/B056-yuexiu.json、B056-tables.json；《选择》（古今图书集成）录本 docs/knowledge/zeri/B085-选择.md:566–592、:705–714。
 * 各表很小，照书抄在下面（行号见注）；tests/suyao.test.ts 逐格对照 JSON。AI 录入整理；创始人 2026-12-06 授权默认审定。
 * 七曜陵犯、六害宿要知道当时五星在哪一宿（经云问司天者），不做。闰月：经文未说，按所闰的本月算（与「古书论日」同一口径）。
 */
import { dayCn, lunarOf as lite, MON_CN, termOn } from './lunarLite';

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

const XIU28 = '角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸';
/** 公历日 → 农历月日与宿（闰月按本月）。照表算（lunarLite.ts），今日那句话、「今天对你」不用等历法库；tests/suyao.test.ts 逐日核对。jie 只认分、至、四立、清明。 */
export function lunarOf(date: string) {
  const l = lite(date), m = Math.abs(l.m), n = Date.parse(`${date}T00:00:00Z`) / 864e5;
  return { m, d: l.d, leap: l.m < 0, text: `${l.m < 0 ? '闰' : ''}${MON_CN[m - 1]}月${dayCn(l.d)}`, xiu: xiuOf(m, l.d), week: (((n + 4) % 7) + 7) % 7, xiu28: XIU28[(((n + 7) % 28) + 28) % 28], jie: termOn(date) };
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
  衰: '不宜远行、搬迁、买卖、裁衣、剃头、剪指甲。',
  危: '宜交朋友、谈婚事、聚会宴请；又说不宜远行、搬迁、买卖、裁衣、剃头、剪指甲。', // 卷上原文「衰危壞」三位同一句（B056-tables.json zhiri_juanshang_P12「…裁衣、剃頭剪甲」）
  坏: '不宜远行、搬迁、买卖、裁衣、剃头、剪指甲；只宜镇压、降伏仇敌这类事。',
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
/** 不剃头、不剪指甲、不裁衣的几位：卷上衰、危、坏，加卷下又一说的命、胎、危、坏。黄历那边「适合剪指甲」「适合穿新衣服」撞上了就换一件（N11-2）。 */
export const NO_CUT = '命胎衰危坏';

/**
 * 本命宿的人是什么性情（B056-27xiu.json 各宿 shengren_gaikuo 的白话，照书取要点，不添书里没有的；第十一轮 r22-3）。
 * 书里说得不好听的不照抄，另在 XING_TIP 里说成一句提醒（N11-4）。
 */
export const XING: Record<string, string> = {
  角: '会经营，手巧，做事合人心意', 亢: '能带头，口才好，会经营，爱整洁', 氐: '明事理，心善，人聪明', 房: '有威信，人快活，钱财宽裕',
  心: '受家里人敬爱，看重是非', 尾: '衣食不缺，好强，会省钱', 箕: '爱到处走，吃得了苦，做买卖能得利',
  斗: '爱出游，会的本事多，结交的多是好人', 女: '肯用心，守规矩，待人大方，少生病', 虚: '有积蓄，一生快活，不太辛苦',
  危: '胆子大，吃得了苦，会办事', 室: '做事果断，胆子大', 壁: '细心谨慎，疼孩子',
  奎: '会赚钱，花完还能再来；大方，爱走动', 娄: '本事多，性情随和大方，工作勤快细心', 胃: '胆子大，性子急，爱吃肉喝酒',
  昴: '心善，爱学习，口才好，会省钱', 毕: '聪明大方，话不多，心思稳定', 觜: '谨慎，爱干净，守规矩，重礼数', 参: '有主见，敢说话，遇事不怕',
  井: '重感情，爱惜名声，适合做公职', 鬼: '为人正派，见识多，会管事', 柳: '有主见，不肯受欺负，待人大方',
  星: '好胜，有名声', 张: '说话讨人喜欢，常有人肯在钱上帮忙', 翼: '嘴稳，待人大方，爱出游、爱音乐', 轸: '有产业，爱到处走，少生病',
};
/** 书里那半句不好听的，说成平常人做得到的一句提醒（N11-4）；只给本人看，分享和说对方时不带。 */
export const XING_TIP: Partial<Record<string, string>> = {
  尾: '和人争起来，让半步更顺', 箕: '酒少喝两杯', 危: '脾气来得快，话慢半拍说', 室: '急的时候，先缓一缓再开口', 壁: '书坐不住，就一回少读几页',
  奎: '开了头的事，记得收尾', 胃: '话慢点说，少得罪人', 参: '争起来，先听对方说完', 井: '手头宽的时候，先存一点', 柳: '遇上知心朋友，多走动', 星: '动气的时候，先歇口气', 轸: '少跟别人比，心里更舒坦',
};
/** 两个人互相落在哪一位，经里对这一位怎么说（卷上结交法、两卷直日宜忌的白话；第十一轮 r25-7）。 */
const JIAO: Record<string, string> = {
  荣: '一起办事、见人容易顺', 安: '相处安稳', 成: '一起学东西、做事容易成', 友: '宜常来往、聚会', 亲: '宜亲近来往、聚会',
};
/** kin：对方是另一半、家里人，书里那几句「结交」换成一家人的话（N23h-8）。 */
const JIAO_KIN: Record<string, string> = { ...JIAO, 友: '宜多聚聚', 亲: '宜亲近、多聚聚' };
export const jiaoSay = (r: { bInA: Pos; aInB: Pos }, kin = false) => {
  const s = (p: Pos) => (kin ? JIAO_KIN : JIAO)[p.name] ?? (kin ? '书里没单说好，照平常相处就好' : '书里没列进可以结交的几位，平常来往就好');
  if (r.bInA.name === '命' && r.aInB.name === '命') return `你们俩是同一宿：${s(r.bInA)}。`;
  return `在你这边，对方是「${r.bInA.name}」位：${s(r.bInA)}。在对方那边，你是「${r.aInB.name}」位：${r.aInB.name === r.bInA.name || s(r.aInB) === s(r.bInA) ? '也是一样' : s(r.aInB)}。`;
};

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
