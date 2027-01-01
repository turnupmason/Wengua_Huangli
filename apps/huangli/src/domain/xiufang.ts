/**
 * 推算「修房动土方位」（2026-12-15）：按年（立春换年）、可选节气月，列二十四山各方的年神、月家飞宫，
 * 并按《协纪辨方书》卷三十三「论修方」（协纪录《选择宗镜》）把要修的一方分四档：必不可修／有制可修／空利方／吉方；
 * 卷三十四编者按与之不同处（戊己煞、大小月建、丙丁独火等）并列写出。
 * 推法：卷三年神（docs/knowledge/zeri/B007/03-卷三-义例一-年神.md）、卷八年神月家飞宫（08-卷八-义例六.md）、
 * 卷三十三至三十四利用（33-34-卷三十三至三十四-利用.md:52–60 五虎遁戊己、庚辛；:295–332 修山修向、修方、中宫；:364–700 年神总论、制煞）。
 * 年表（卷十四至十九，docs/sources/data/B007-nianbiao.json）只作对照：tests/xiufang.test.ts 逐年逐项与推法核对（年表印误照知识库记录放过）。
 * 年克山家照年表抽出的 B007-kaishan.json（与选日子同一份）；他书异说表在 xiufangData.ts（scripts/build-xiufang.ts 生成）。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。只列书上的说法，不进选日子判定。
 */
import { GAN, ZHI, JIAZI } from './ganzhi';
import { KAISHAN, OTHER, OTHER_M } from './xiufangData';

/** 二十四山（从壬起顺时针），每三山一宫。 */
export const SH24 = '壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥';
/** 八宫（与 SH24 每三山对应）与方向。 */
export const GONG = ['坎', '艮', '震', '巽', '离', '坤', '兑', '乾'] as const;
export const GONG_DIR = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
/** 卦名当一山用（年表奏书、力士、独火等写卦名）：四正卦指子午卯酉，四维卦即本山。 */
const GUA_SHAN: Record<string, string> = { 坎: '子', 离: '午', 震: '卯', 兑: '酉', 乾: '乾', 坤: '坤', 艮: '艮', 巽: '巽' };
/** 九宫：洛书数 → 宫；飞宫顺飞次序（中→乾→兑→艮→离→坎→坤→震→巽）。 */
const LS = ['', '坎', '坤', '震', '巽', '中', '乾', '兑', '艮', '离'];
const FLY = ['中', '乾', '兑', '艮', '离', '坎', '坤', '震', '巽'];
const mod = (n: number, m: number) => ((n % m) + m) % m;
const Z = (n: number) => ZHI[mod(n, 12)];
/** 宫 → 三山；山 → 宫。 */
export const gongShans = (g: string) => (g === '中' ? [] : [...SH24.slice(GONG.indexOf(g as never) * 3, GONG.indexOf(g as never) * 3 + 3)]);
export const gongOf = (s: string) => GONG[Math.floor(SH24.indexOf(s) / 3)];
export const dirOf = (s: string) => GONG_DIR[Math.floor(SH24.indexOf(s) / 3)];
/** 某字（支、干、卦）落在哪些山上（戊己不在二十四山，无方）。 */
export const shansOf = (t: string) => [...new Set([...t].map((c) => GUA_SHAN[c] ?? c).filter((c) => SH24.includes(c)))];
/** 地支所在宫（洛书数）：子坎、丑寅艮、卯震、辰巳巽、午离、未申坤、酉兑、戌亥乾。 */
const ZHI_LS = [1, 8, 8, 3, 4, 4, 9, 2, 2, 7, 6, 6];

/** 公历年（立春后）→ 年干支；1901–2099。 */
export const yearGz = (y: number) => JIAZI[mod(y - 4, 60)];
/** 三元：1864 上元甲子，1924 中元，1984 下元，2044 上元。 */
export const yuanOf = (y: number) => ['上元', '中元', '下元'][mod(Math.floor((y - 1864) / 60), 3)];
/** 年紫白入中星：上元甲子一白，逐年退一（卷八 08:97、08:131）。 */
export const yearStar = (y: number) => mod(1 - (y - 1864), 9) || 9;
/** 月紫白入中星：子午卯酉年正月八白、辰戌丑未五黄、寅申巳亥二黑，逐月退一（08:117）。 */
const monthStar = (z: number, m: number) => mod([8, 5, 2][z % 3] - (m - 1), 9) || 9;
/** 某星（1–9）在入中星 c 时飞到哪一宫（顺飞）。 */
const starGong = (s: number, c: number) => FLY[mod(s - c, 9)];

/** 五虎遁：年干 → 寅月起各支所遁之干（卷三十三 33-34:56 推算表）。 */
export function wuhu(g: number): Record<string, string> {
  const start = mod((g % 5) * 2 + 2, 10);
  return Object.fromEntries(Array.from({ length: 12 }, (_, k) => [Z(k + 2), GAN[(start + k) % 10]]));
}
const dunOf = (g: number, gans: string) => Object.entries(wuhu(g)).filter(([, gan]) => gans.includes(gan)).map(([z]) => z).join('');

/**
 * 年神（年表各栏同名同写法，卦名、干、支原样）。推法逐条见卷三 03:26–300、卷八 08:171–325；年表无的「戊己煞」「天金神」出卷三十三 33-34:52（五虎遁），「年天喜」出 33-34:316。
 */
export function nianShen(gz: string) {
  const g = GAN.indexOf(gz[0]);
  const z = ZHI.indexOf(gz[1]);
  const h = z % 4; // 三合：0 申子辰 1 巳酉丑 2 寅午戌 3 亥卯未
  const s = Math.floor(mod(z - 2, 12) / 3); // 四方：0 寅卯辰 1 巳午未 2 申酉戌 3 亥子丑
  const fu = '丙甲壬庚'[h] + '丁乙癸辛'[h];
  const xiang = (t: string) => [...t].map((c) => '甲乙丙丁庚辛壬癸'['庚辛壬癸甲乙丙丁'.indexOf(c)]).join('');
  return {
    // 开山立向修方吉
    岁德: '甲庚丙壬戊甲庚丙壬戊'[g],
    岁德合: '己乙辛丁癸己乙辛丁癸'[g],
    岁支德: Z(z + 5),
    阳贵人: '未申酉亥丑子丑寅卯巳'[g],
    阴贵人: '丑子亥酉未申未午巳卯'[g],
    岁禄: '寅卯巳午巳午申酉亥子'[g],
    岁马: '寅亥申巳'[h],
    奏书: '艮巽坤乾'[s],
    博士: '坤乾艮巽'[s],
    太阳: Z(z + 1),
    太阴: Z(z + 3),
    龙德: Z(z + 7),
    福德: Z(z + 9),
    // 开山立向修方凶
    太岁: Z(z),
    岁破: Z(z + 6),
    劫煞: '巳寅亥申'[h],
    灾煞: '午卯子酉'[h],
    岁煞: '未辰丑戌'[h],
    三煞: '巳寅亥申'[h] + '午卯子酉'[h] + '未辰丑戌'[h],
    伏兵: fu[0],
    大祸: fu[1],
    坐煞向煞: `${fu} ${xiang(fu)}`,
    浮天空亡: ['离壬', '坎癸', '巽辛', '震庚', '坤乙', '乾甲', '兑丁', '艮丙', '乾甲', '坤乙'][g],
    // 开山凶
    阴府太岁: ['艮巽', '兑乾', '坎坤', '乾离', '坤震'][g % 5],
    六害: Z(7 - z),
    死符: Z(z + 5),
    灸退: '卯子酉午'[h],
    // 立向凶
    巡山罗睺: SH24[mod(SH24.indexOf(Z(z)) + 1, 24)],
    病符: Z(z - 1),
    // 修方凶
    天官符: '亥申巳寅'[h],
    地官符: Z(z + 4),
    大煞: '子酉午卯'[h],
    大将军: Z(s * 3),
    力士: '巽坤乾艮'[s],
    蚕室: '乾艮巽坤'[s],
    蚕官: '戌丑辰未'[s],
    蚕命: '亥寅巳申'[s],
    岁刑: '卯戌巳子辰申午丑寅酉未亥'[z],
    黄幡: '辰丑戌未'[h],
    豹尾: '戌未辰丑'[h],
    飞廉: '申酉戌巳午未寅卯辰亥子丑'[z],
    丧门: Z(z + 2),
    吊客: Z(z - 2),
    白虎: Z(z + 8),
    金神: ['午未申酉', '辰巳', '寅卯午未子丑', '寅卯戌亥', '申酉子丑'][g % 5],
    独火: '艮震震坎巽巽兑离离坤乾乾'[z],
    五鬼: Z(4 - z),
    破败五鬼: '巽艮坤震离坎兑乾巽艮'[g],
    // 年表不列、卷三十三有
    戊己煞: dunOf(g, '戊己'),
    天金神: dunOf(g, '庚辛'),
    年天喜: Z(9 - z),
  };
}
export type NianShen = ReturnType<typeof nianShen>;

/** 年三元紫白：一白、六白、八白、九紫所到宫（三元各一）。 */
export function sanyuanZibai(y: number) {
  const c = yearStar(y);
  return { 入中: c, 一白: starGong(1, c), 六白: starGong(6, c), 八白: starGong(8, c), 九紫: starGong(9, c), 五黄: starGong(5, c) };
}

/** 月家（节气月 m：1 正月寅 … 12 十二月丑）。飞宫推法见卷八 08:326–384。 */
export function yueShen(gz: string, m: number) {
  const g = GAN.indexOf(gz[0]);
  const z = ZHI.indexOf(gz[1]);
  const mz = mod(m + 1, 12);
  const mg = mod((g % 5) * 2 + 2 + m - 1, 10);
  const n = nianShen(gz);
  const fly = (t: string) => FLY[mod(ZHI.indexOf(t) - mz, 12) % 9];
  const dg = (t: string) => FLY[mod(GAN.indexOf(t) - mg, 10) % 9];
  const c = monthStar(z, m);
  const mh = mz % 4;
  return {
    月建: Z(mz),
    月干支: GAN[mg] + Z(mz),
    月破: Z(mz + 6),
    天道: ['南', '西南', '北', '西', '西北', '东', '北', '东北', '南', '东', '东南', '西'][m - 1],
    天德: '丁坤壬辛乾甲癸艮丙乙巽庚'[m - 1],
    天德合: '壬 丁丙 己戊 辛庚 乙'[m - 1].trim(),
    月德: '丙甲壬庚'[(m - 1) % 4],
    月德合: '辛己丁乙'[(m - 1) % 4],
    月空: '壬庚丙甲'[(m - 1) % 4],
    月紫白_一白: starGong(1, c),
    月紫白_六白: starGong(6, c),
    月紫白_八白: starGong(8, c),
    月紫白_九紫: starGong(9, c),
    月五黄: starGong(5, c),
    天官符: fly(n.天官符),
    地官符: fly(n.地官符),
    小月建: FLY[((z % 2 ? 4 : 0) + m - 1) % 9],
    大月建: LS[c],
    飞大煞: fly(n.大煞),
    丙丁独火: dg('丙') === dg('丁') ? dg('丙') : `${dg('丙')}/${dg('丁')}`,
    月游火: LS[mod(ZHI_LS[mod(z + 1, 12)] - 1 + m - 1, 9) + 1],
    劫煞: '巳寅亥申'[mh],
    灾煞: '午卯子酉'[mh],
    月煞: '未辰丑戌'[mh],
  };
}
export type YueShen = ReturnType<typeof yueShen>;

// ---------------- 修方判断 ----------------

export type Grade = 'bu' | 'zhi' | 'kong' | 'ji';
export const GRADE_SAY: Record<Grade, string> = { bu: '书上说不宜动', zhi: '有煞，书上说化解了才能修', kong: '空利方，挑个好日子就行', ji: '吉方，书上说宜修' };
/** 一条：哪位神、年还是月、怎么看（必不可修／中煞要制／小煞不必制／吉）。 */
export type Item = { name: string; yue?: boolean; kind: 'bu' | 'zhi' | 'xiao' | 'ji'; say?: string };

/** 各神制法与轻重（卷三十四制煞各条，33-34:455–700；白话、只取书中说法）。 */
const ZHI_FA: Record<string, string> = {
  劫煞: '三煞最凶，书上说只能等它弱下去的月份，用三合局去克；三煞在北方时，没有土局能克',
  灾煞: '三煞最凶，书上说只能等它弱下去的月份，用三合局去克；三煞在北方时，没有土局能克',
  岁煞: '三煞最凶，书上说只能等它弱下去的月份，用三合局去克；三煞在北方时，没有土局能克',
  伏兵: '次于三煞，制法同三煞',
  大祸: '次于三煞，制法同三煞',
  天官符: '用三合局或年月纳音克制，再得太阳、紫白、三奇照',
  地官符: '太阳、紫白、本命贵人禄马到方，或在它衰死的月份修',
  白虎: '以吉星照临为主，纳音克制次之',
  大煞: '即打头火，用三合局克制，或一白水星、壬癸水德到方',
  金神: '用丙丁、九紫、寅午戌火局制，秋天金旺难制',
  大将军: '要真太阳或吉星到方；与太阴同方（群丑）更凶',
  岁刑: '太阳、天月德等六德可化',
  太岁: '只宜四柱合太岁、八节三奇等吉星同到；编书的人说盖房可以缓一缓，不如不动',
  飞天官符: '月家飞宫官符小凶，有吉星到方即可',
  飞地官符: '月家飞宫官符小凶，有吉星到方即可',
  飞大煞: '即月家打头火，用月家一白或壬癸水德制',
  丙丁独火: '用一白水星、壬癸水德制',
  月劫煞: '月三煞，制法同年三煞',
  月灾煞: '月三煞，制法同年三煞',
  月煞: '月三煞，制法同年三煞',
};
export const zhiFa = (name: string) => ZHI_FA[name.replace(/（.*$/, '')] ?? '';

const MID = ['劫煞', '灾煞', '岁煞', '伏兵', '大祸', '天官符', '地官符', '白虎', '大煞', '大将军', '岁刑'] as const;
const SMALL = ['黄幡', '豹尾', '飞廉', '五鬼', '破败五鬼', '力士', '蚕室', '蚕官', '蚕命', '独火', '浮天空亡', '丧门', '吊客'] as const;
const JI = ['岁德', '岁德合', '岁支德', '岁禄', '岁马', '阳贵人', '阴贵人', '奏书', '博士', '太阳', '太阴', '龙德', '福德', '年天喜'] as const;
/** 显示名（年表名 → 页面名）。 */
const SAY: Record<string, string> = { 大煞: '大煞（打头火）', 戊己煞: '戊己煞（都天）', 太阳: '四利太阳', 太阴: '四利太阴', 龙德: '四利龙德', 福德: '四利福德', 独火: '年独火', 太岁: '太岁' };
const say = (n: string) => SAY[n] ?? n;

/** 年家：每山（与中宫）落了哪些神。 */
export function nianFang(y: number) {
  const gz = yearGz(y);
  const n = nianShen(gz);
  const at: Record<string, Item[]> = Object.fromEntries([...SH24, '中'].map((s) => [s, []]));
  const put = (t: string, it: Item) => shansOf(t).forEach((s) => at[s].push(it));
  put(n.太岁, { name: '太岁', kind: 'zhi' });
  put(n.岁破, { name: '岁破', kind: 'bu' });
  put(n.戊己煞, { name: say('戊己煞'), kind: 'bu' });
  for (const k of MID) put(n[k], { name: say(k), kind: 'zhi' });
  // 金神：遁得庚辛的一段是天金神（《宗镜》说更重），其余是纳音金（地金神）
  for (const s of shansOf(n.金神)) at[s].push({ name: n.天金神.includes(s) ? '金神（天金神）' : '金神', kind: 'zhi' });
  for (const k of SMALL) put(k === '浮天空亡' ? n[k].slice(-1) : n[k], { name: say(k), kind: 'xiao' });
  for (const k of JI) put(n[k], { name: say(k), kind: 'ji' });
  const zb = sanyuanZibai(y);
  for (const k of ['一白', '六白', '八白', '九紫'] as const) {
    const g = zb[k];
    (g === '中' ? ['中'] : gongShans(g)).forEach((s) => at[s].push({ name: `${k}（年紫白）`, kind: 'ji' }));
  }
  return { gz, n, at, zibai: zb };
}

/** 月家：每山（与中宫）落了哪些月神（飞宫占一宫三山；月破、月三煞、天德等为定位）。 */
export function yueFang(y: number, m: number) {
  const gz = yearGz(y);
  const u = yueShen(gz, m);
  const n = nianShen(gz);
  const at: Record<string, Item[]> = Object.fromEntries([...SH24, '中'].map((s) => [s, []]));
  const gput = (g: string, it: Item) => (g === '中' ? ['中'] : gongShans(g)).forEach((s) => at[s].push({ ...it, yue: true }));
  const sput = (t: string, it: Item) => shansOf(t).forEach((s) => at[s].push({ ...it, yue: true }));
  gput(u.大月建, { name: '大月建', kind: 'bu' });
  gput(u.小月建, { name: '小月建（小儿煞）', kind: 'bu' });
  sput(u.月破, { name: '月破', kind: 'zhi' }); // 卷三十三不可修只列戊己、岁破、太岁带凶、大小月建；其余凶煞皆可制（33-34:322）
  gput(u.天官符, { name: '飞天官符', kind: 'zhi' });
  gput(u.地官符, { name: '飞地官符', kind: 'zhi' });
  gput(u.飞大煞, { name: '飞大煞（月打头火）', kind: 'zhi' });
  // 丙丁独火、月游火：须与年独火、飞大煞同到才忌（卷八按语 08:363、08:384）
  const fire = new Set([gongOf(GUA_SHAN[n.独火]), u.飞大煞]);
  for (const g of new Set(u.丙丁独火.split('/'))) gput(g, { name: '丙丁独火', kind: fire.has(g) ? 'zhi' : 'xiao', say: fire.has(g) ? '与年独火或飞大煞同宫' : '未与年独火、飞大煞同宫' });
  gput(u.月游火, { name: '月游火', kind: 'xiao' });
  sput(u.劫煞, { name: '月劫煞', kind: 'zhi' });
  sput(u.灾煞, { name: '月灾煞', kind: 'zhi' });
  sput(u.月煞, { name: '月煞', kind: 'zhi' });
  for (const k of ['天德', '天德合', '月德', '月德合', '月空'] as const) sput(u[k], { name: k, kind: 'ji' });
  // 天道写八方：取该方正中一山所在宫
  gput(GONG[GONG_DIR.indexOf(u.天道)], { name: '天道', kind: 'ji' });
  for (const k of ['一白', '六白', '八白', '九紫'] as const) gput(u[`月紫白_${k}`], { name: `${k}（月紫白）`, kind: 'ji' });
  return { u, at };
}

/** 年月合看：一山的四档。 */
export function gradeOf(items: Item[]): Grade {
  if (items.some((i) => i.kind === 'bu')) return 'bu';
  if (items.some((i) => i.kind === 'zhi')) return 'zhi';
  return items.some((i) => i.kind === 'ji') ? 'ji' : 'kong';
}

/** 太岁方：带戊己、打头火、金神为必不可修，否则要吉星（卷三十三 33-34:311–316）。 */
function taisui(items: Item[]): Item[] {
  if (!items.some((i) => i.name === '太岁')) return items;
  const with_ = ['戊己煞（都天）', '大煞（打头火）', '金神'].filter((k) => items.some((i) => i.name.startsWith(k)));
  return items.map((i) => (i.name === '太岁' && with_.length ? { ...i, kind: 'bu', say: `叠${with_.join('、')}` } : i));
}

export type Where = '' | '后' | '前' | '中';
export interface Pick {
  shan: string;
  grade: Grade;
  items: Item[];
}
export interface Xiufang {
  y: number;
  gz: string;
  m?: number;
  yue?: YueShen;
  yuan: string;
  zibai: ReturnType<typeof sanyuanZibai>;
  /** 各宫各山年月神。 */
  rows: { gong: string; dir: string; shans: { shan: string; items: Item[] }[] }[];
  zhong: Item[];
  /** 要修的方（逐山）；中宫单列。 */
  picks: Pick[];
  /** 修山、修向、修中宫：按坐山另看的几条。 */
  extra: { grade: Grade; /** 白话，说在前头 */ say: string; text: string }[];
  /** 修中宫的总结论（选了中宫才有）。 */
  zhongGrade?: Grade;
  /** 他书与《协纪》不同处。 */
  /** yue 为真时 theirs、ours 是宫名（月家飞宫），否则是山。 */
  other: { book: string; name: string; theirs: string; ours: string; hit: boolean; yue?: boolean }[];
  /** 年克山家（坐山用）。 */
  nianKe?: { shan: string; ke: boolean; dongzhi: boolean };
}

const OPP = (s: string) => SH24[mod(SH24.indexOf(s) + 12, 24)];

/**
 * 主入口。fang：一山、一宫（坎艮震巽离坤兑乾）或「中」；where：要修的在屋后（修山）、屋前（修向）、屋中（中宫），要坐山。
 */
export function xiufang(y: number, fang: string, opt: { m?: number; shan?: string; where?: Where } = {}): Xiufang {
  if (!(y >= 1901 && y <= 2099)) throw new Error(`年份不对：${y}`);
  const { m, shan, where = '' } = opt;
  if (m !== undefined && !(m >= 1 && m <= 12)) throw new Error(`月份不对：${m}`);
  if (shan && (shan.length !== 1 || !SH24.includes(shan))) throw new Error(`坐山不对：${shan}`);
  const nf = nianFang(y);
  const yf = m ? yueFang(y, m) : undefined;
  const all = (s: string) => taisui([...nf.at[s], ...(yf?.at[s] ?? [])]);
  const rows = GONG.map((g, i) => ({ gong: g, dir: GONG_DIR[i], shans: gongShans(g).map((s) => ({ shan: s, items: all(s) })) }));
  const zhong = all('中');
  const isZhong = fang === '中' || where === '中';
  // 「艮宫」等写明是宫：艮、巽、坤、乾既是宫名又是山名，单写一个字按山
  const shans = fang === '中' ? [] : /^.宫$/.test(fang) && GONG.includes(fang[0] as never) ? gongShans(fang[0]) : SH24.includes(fang) ? [fang] : GONG.includes(fang as never) ? gongShans(fang) : [];
  if (!isZhong && !shans.length) throw new Error(`方位不对：${fang}`);
  const picks = shans.map((s) => ({ shan: s, items: all(s), grade: gradeOf(all(s)) }));

  const n = nf.n;
  const extra: Xiufang['extra'] = [];
  let zhongGrade: Grade | undefined;
  if (shan) {
    const xiang = OPP(shan);
    const sha = shansOf(n.三煞);
    if (where === '后') {
      // 修山：忌开山凶神兼修方凶神；向上只论太岁、三煞（33-34:298）
      if (n.太岁 === xiang) extra.push({ grade: 'bu', say: '今年的太岁正在大门那一边，屋后动工也要避开', text: `太岁在大门这一边（${xiang}）：书上说太岁可坐不可向，屋后修造也忌` });
      if (sha.includes(xiang)) extra.push({ grade: 'zhi', say: '今年最凶的方向（三煞）在大门那一边，屋后要等它弱下去的月份才好动', text: `三煞在大门这一边（${xiang}）：书上说要等三煞弱下去的月份，才能修屋后` });
      const kai = [
        shansOf(n.阴府太岁).includes(shan) && '阴府太岁',
        n.六害 === shan && '六害',
        n.死符 === shan && '死符',
        n.灸退 === shan && '炙退',
      ].filter(Boolean) as string[];
      const k = KAISHAN[nf.gz];
      const ke = shansOf(k[0]).includes(shan);
      const kd = k[1] ? shansOf(k[1]).includes(shan) : false;
      if (ke) kai.unshift('年克山家');
      if (kai.length) extra.push({ grade: 'zhi', say: '房子背后那一边今年有凶神，屋后动工要避开', text: `坐山${shan}今年逢${kai.join('、')}：屋后修造算「修山」，书上说要避开管坐山的凶神` });
      if (!ke && kd) extra.push({ grade: 'zhi', say: '冬至到立春前，房子背后那一边有忌', text: `坐山${shan}冬至起换用新山运，冬至到立春前逢年克山家` });
      if (n.破败五鬼 && shansOf(n.破败五鬼).includes(shan)) extra.push({ grade: 'zhi', say: '房子背后那一边今年有凶神，屋后动工要避开', text: `坐山逢破败五鬼：《协纪辨方书》引《选择宗镜》说修山兼方论，忌大将军、大月建、小儿煞、破败五鬼、金神` });
    }
    if (where === '前') {
      // 修向：忌立向凶神兼修方凶神；坐山只论岁破、三煞（33-34:299）
      if (n.岁破 === shan || sha.includes(shan)) extra.push({ grade: 'bu', say: '房子背后那一边今年最忌动，屋前动工也跟着不利', text: `坐山${shan}逢${n.岁破 === shan ? '岁破' : '三煞'}：书上说坐山大不利，屋前修造也跟着不利` });
      const li = [n.巡山罗睺 === xiang && '巡山罗睺', n.病符 === xiang && '病符'].filter(Boolean) as string[];
      if (li.length) extra.push({ grade: 'zhi', say: '大门那一边今年有凶神，屋前动工要避开', text: `大门这一边（${xiang}）逢${li.join('、')}：屋前修造算「修向」，书上说要避开管朝向的凶神` });
    }
    if (isZhong) {
      // 中宫（33-34:324–332）
      const yearBad = [n.太岁 === xiang && `太岁在向（${xiang}）`, ...[shan, xiang].filter((s) => shansOf(n.戊己煞).includes(s)).map((s) => `戊己煞占${s === shan ? '山' : '向'}`), ...[shan, xiang].filter((s) => sha.includes(s)).map((s) => `三煞占${s === shan ? '山' : '向'}`)].filter(Boolean) as string[];
      if (yearBad.length) extra.push({ grade: 'bu', say: `今年最碰不得的凶神正在${[/向/, /山/].flatMap((re, i) => (yearBad.some((t) => re.test(t)) ? [['大门那一边', '房子背后'][i]] : [])).join('和')}，屋子正中也跟着别动`, text: `${yearBad.join('，')}：书上说今年房子正中不能修` });
    }
  }
  if (isZhong) {
    const bad = zhong.filter((i) => ['大月建', '小月建（小儿煞）', '飞大煞（月打头火）'].includes(i.name));
    if (bad.length) extra.push({ grade: 'bu', say: '这个月最凶的神正落在屋子正中，这个月别动', text: `${bad.map((i) => i.name).join('、')}入中宫：书上说这个月房子正中不能修` });
    const fu = zhong.filter((i) => /官符/.test(i.name));
    const bai = zhong.some((i) => i.kind === 'ji');
    if (fu.length) extra.push({ grade: bai ? 'kong' : 'zhi', say: bai ? '屋子正中有凶神，也有吉神，书上说可以修' : '屋子正中有凶神，书上说要等吉神也到了才好修', text: `${fu.map((i) => i.name).join('、')}入中宫${bai ? '，有紫白一起到，书上说可以修' : '：书上说要有年月紫白、三奇或本命禄马贵人到中宫，才能修'}` });
    const wuji = m && [3, 6, 9, 12].includes(m);
    extra.push({ grade: 'kong', say: '', text: `修中宫忌戊日、己日${wuji ? '；这个月是辰戌丑未月，书上说尤其要忌' : '，辰戌丑未月（三、六、九、十二月）尤忌'}` });
    zhongGrade = extra.some((e) => e.grade === 'bu') ? 'bu' : extra.some((e) => e.grade === 'zhi') ? 'zhi' : bai ? 'ji' : 'kong';
  }
  // 他书异说：同名神这一年所在与《协纪》推法不同的才列
  const theirs = new Set(shans);
  const other: Xiufang['other'] = [];
  const ours = (k: string) => (k in n ? (n as Record<string, string>)[k] : '');
  for (const [book, name, xj, by] of OTHER) {
    const v = by[nf.gz[1]] ?? by[nf.gz[0]];
    if (v === undefined) continue;
    const a = norm(v, xj);
    const b = norm(ours(xj), xj);
    if (a.join('') !== b.join('')) other.push({ book, name, theirs: a.join(''), ours: b.join(''), hit: a.some((s) => theirs.has(s)) !== b.some((s) => theirs.has(s)) });
  }
  if (m && yf) {
    for (const [book, name, xj, by] of OTHER_M) {
      const v = by[nf.gz[1]] ?? by[nf.gz[0]];
      if (!v) continue;
      const a = v[m - 1];
      const b = (yf.u as Record<string, string>)[xj];
      if (a && a !== b) other.push({ book, name, theirs: a, ours: b, yue: true, hit: [a, b].some((g) => (g === '中' ? isZhong : gongShans(g).some((s) => theirs.has(s)))) });
    }
  }
  const k = KAISHAN[nf.gz];
  return {
    y, gz: nf.gz, m, yue: yf?.u, yuan: yuanOf(y), zibai: nf.zibai, rows, zhong, picks, extra, zhongGrade, other,
    nianKe: shan ? { shan, ke: shansOf(k[0]).includes(shan), dongzhi: !!k[1] && shansOf(k[1]).includes(shan) } : undefined,
  };
}
/** 他书写法归一：只留山（戊己、天金神只看地支）。 */
function norm(v: string, xj: string) {
  const t = ['戊己煞', '天金神', '金神'].includes(xj) ? [...v].filter((c) => ZHI.includes(c)).join('') : xj === '浮天空亡' ? v.slice(-1) : v;
  return shansOf(t).sort();
}

/** 太岁以下神煞出游日（卷三 03:308–321）：五子日起各游五日，第六日还位；出游之方仍忌，其余三方可并工修造。 */
export const CHUYOU: [string, string[]][] = [
  ['东', ['甲子', '乙丑', '丙寅', '丁卯', '戊辰']],
  ['南', ['丙子', '丁丑', '戊寅', '己卯', '庚辰']],
  ['中', ['戊子', '己丑', '庚寅', '辛卯', '壬辰']],
  ['西', ['庚子', '辛丑', '壬寅', '癸卯', '甲辰']],
  ['北', ['壬子', '癸丑', '甲寅', '乙卯', '丙辰']],
];
export const chuyouOf = (dayGz: string) => CHUYOU.find(([, d]) => d.includes(dayGz))?.[0];
