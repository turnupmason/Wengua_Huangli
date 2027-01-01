/**
 * 推算「出行看日子」（2026-12-15）：某一天出门，各书怎么说——诸葛武侯三元出行图、出行诀法、逐月出行黄黑道、四顺四逆、
 * 《董公》黄沙、《碧玉经》忌方、出行十二时吉凶方向、鹤神、太白、日游神、日家八门。只列书上的说法，不进选日子判定。
 * 依据（详见 docs/sources/tools/chuxing.md）：
 * - 出行图、诀法、黄黑道、十二时、碧玉经：《玉匣记》docs/sources/data/B018-huikan-wen.txt:1746–1830（刻本），
 *   对照 sources/text/yuxiaji.wikisource-r2637999.wiki:1700–1781；四顺四逆 wiki:1775–1777，「七」「八」按《造命宗镜集》作初七、初八
 *   （docs/knowledge/zeri/B089/07-¶9891-10767-卷十一杂用类.md:203）。
 * - 鹤神：《玉匣记》wiki:1574–1593、B018-huikan-wen.txt:1584–1594；《协纪辨方书》卷三 docs/knowledge/zeri/B007/03-卷三-义例一-年神.md:333–353；
 *   《鳌头通书》docs/knowledge/zeri/B013/part1-天文历法与斗首禽星.md:310–325（在天再分天上北、南、东）。
 * - 日游神：《协纪辨方书》卷三 03-卷三:323–331（只说十六日在房内某方，其余四十四日「出游」，不说方位）。
 * - 太白：《协纪辨方书》卷三十五 docs/knowledge/zeri/B007/35-卷三十五-附录.md:58–60、《诹吉便览》B066-baojing.txt:750–761、
 *   《宿曜经》B056-tables.txt:176（九日中央、十日在天）；《星历考原》docs/knowledge/zeri/B008-星历考原.md:283（九日在天、十日在地，「未详孰是」）。
 * - 日家八门：《永宁通书》天集 docs/sources/data/B012-bamen.tsv（docs/knowledge/zeri/B012-永宁通书-天集.md:657），
 *   按《鳌头通书》「三日一局」（docs/sources/data/B013-v10-qimen-ju.json「日家八門」）排；永宁表己丑、癸卯两日归组与此不合，见文档。
 * - 黄沙：《董公选择日要览》docs/knowledge/zeri/B015-董公选择日要览.md:353（孟月午、仲月寅、季月子；按节气月）。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import { Solar } from 'lunar-javascript';
import { ZHI, jiaziIndex } from './ganzhi';
import { FANG8, type Fang } from './compass';

export { FANG8, type Fang };

/** 诸葛武侯三元出行图：[名, 吉, 白话]。孟月（正四七十）六日一轮，仲月、季月八日一轮，按农历日从初一起数（B018-huikan-wen.txt:1752–1816）。 */
type KM = [string, boolean, string];
const SHANG: KM[] = [
  ['堂房', true, '求财称心，能遇到贵人'],
  ['金库', false, '书上说这天出门车马不顺，求财反倒破费，宜改日'],
  ['金堂', true, '能遇贵人，财路通达，办事说理顺利'],
  ['顺阳', true, '去哪儿都走得通，能遇到好人，求财如意，和人争执占理'],
  ['贼盗', false, '书上说这天出门诸事不顺，宜避开'],
  ['宝仓', true, '宜见尊长，求财顺心，百事如意'],
];
// 第五格刻本作「天離[?]」，断语作「天侯」：八格对八名，只此一格与一条断语互不相配，定作「天侯」（见文档）
const ZHONG: KM[] = [
  ['天盗', false, '书上说求财难成，容易有损失，宜改日'],
  ['天门', true, '凡事顺心，求什么都顺，去哪儿都走得通'],
  ['天堂', true, '所求顺遂，有贵人接引，买卖亨通'],
  ['天财', true, '最宜求财，遇到好人，百事和顺'],
  ['天侯', false, '书上说吉少凶多，容易有口角是非，宜改日'],
  ['天阳', true, '求财得财，求婚得婚，百事和合'],
  ['天贼', false, '书上说求财难成，容易有损失，宜改日'],
  ['天仓', true, '见官顺当，钱粮丰足，凡事顺利'],
];
const XIA: KM[] = [
  ['朱雀', false, '书上说求财不得，反易破费，宜改日'],
  ['白虎头', true, '宜出远门，求财能得，去哪儿都走得通'],
  ['白虎胁', true, '求财如意，东西南北都好走，遇到好人'],
  ['白虎足', false, '书上说不宜远行，办事难成，宜改日'],
  ['玄武', false, '书上说容易招口舌，诸事不顺，宜改日'],
  ['青龙头', true, '宜天亮前鸡叫时或早上 5–7 点出门，求财通达，百事吉'],
  ['青龙胁', true, '求财顺心，凡事满意，四方都好走'],
  ['青龙足', false, '书上说求财不得，办事不顺，不宜用'],
];
export function kongming(lunarMonth: number, lunarDay: number): { yuan: '上元' | '中元' | '下元'; name: string; good: boolean; say: string } {
  const m = Math.abs(lunarMonth) % 3; // 闰月按同数的月
  const [yuan, t] = m === 1 ? (['上元', SHANG] as const) : m === 2 ? (['中元', ZHONG] as const) : (['下元', XIA] as const);
  const [name, good, say] = t[(lunarDay - 1) % t.length];
  return { yuan, name, good, say };
}

/** 出行诀法（节气月 → 宜出行的日支；巳日各月俱忌）。三月刻本「寅申」（写本作「寅卯」），十一月刻本「子寅」下一字不清，都与《鳌头》台司出行同，取两书相同的字。 */
export const JUE = ['子午', '申丑未辰', '寅申', '子卯', '寅申午', '未', '午申', '未申酉亥', '子午', '子亥酉', '子寅', '亥'];
/** 逐月出行吉凶日（按建除）。 */
const HUANGHEI: Record<string, string> = { 建: '黑道', 满: '黑道', 平: '黑道', 收: '黑道', 除: '黄道', 危: '黄道', 定: '黄道', 执: '黄道', 成: '可用', 开: '可用', 闭: '不当', 破: '不当' };

/** 出行十二时吉凶方向（B018-huikan-wen.txt:1824–1827）：[吉方, 凶方, 其余]。 */
const SHI: Record<string, [Fang[], Fang[], '吉' | '凶' | null]> = {
  子: [['西南'], ['东北'], null], 丑: [['西北'], ['东南'], null], 寅: [[], [], '吉'], 卯: [['正南'], [], '凶'],
  辰: [['正北'], [], '凶'], 巳: [['西南'], ['东北'], null], 午: [['正北'], [], '凶'], 未: [['西北'], ['东南'], null],
  申: [[], ['正北'], '吉'], 酉: [[], [], '吉'], 戌: [['西北'], ['东南'], null], 亥: [[], [], '吉'],
};
export function shiFang(zhi: string, f: Fang): '吉' | '凶' | null {
  const [ji, xiong, rest] = SHI[zhi];
  return ji.includes(f) ? '吉' : xiong.includes(f) ? '凶' : rest;
}
/** 一句白话：子时「西南吉，东北不宜」。 */
export function shiSay(zhi: string): string {
  const [ji, xiong, rest] = SHI[zhi];
  if (!ji.length && !xiong.length) return '四方都吉';
  const p = [ji.length && `${ji.join('、')}吉`, xiong.length && `${xiong.join('、')}不宜`, rest && `其余${rest === '吉' ? '都吉' : '不宜'}`].filter(Boolean);
  return p.join('，');
}

/** 鹤神（以六十甲子序号）：己酉起东北 6、正东 5、东南 6、正南 5、西南 6、正西 5、西北 6、正北 5，癸巳至戊申在天 16 日。 */
const HE_RUN: [Fang, number][] = [['东北', 6], ['正东', 5], ['东南', 6], ['正南', 5], ['西南', 6], ['正西', 5], ['西北', 6], ['正北', 5]];
export function hexian(gz: string): { fang: Fang | null; tian?: '北' | '南' | '东' } {
  const i = jiaziIndex(gz);
  if (i >= 29 && i <= 44) return { fang: null, tian: i <= 33 ? '北' : i <= 39 ? '南' : '东' }; // 《鳌头》：癸巳天上北 5、戊戌天上南 6、甲辰天上东 5
  let k = (i - 45 + 60) % 60;
  for (const [f, n] of HE_RUN) {
    if (k < n) return { fang: f };
    k -= n;
  }
  throw new Error(gz);
}

/** 日游神：癸巳至戊申 16 日在房内某处，其余出游（《协纪》卷三，不说出游方位）。 */
export function riyou(gz: string): '北' | '中' | '南' | '西' | '东' | null {
  const i = jiaziIndex(gz);
  if (i < 29 || i > 44) return null;
  if (i <= 33) return '北';
  if (i <= 35 || i === 44) return '中';
  if (i <= 38) return '南';
  return i === 39 ? '西' : '东';
}

/** 太白逐日游方（农历日尾数）。a：《协纪》《诹吉》《宿曜经》（九日中央、十日在天）；b：《星历考原》引《历例》（九日在天、十日在地）。 */
const TB: Fang[] = ['正东', '东南', '正南', '西南', '正西', '西北', '正北', '东北'];
export function taibai(lunarDay: number): { a: Fang | '中央' | '在天'; b: Fang | '在天' | '在地' } {
  const r = lunarDay % 10;
  if (r === 9) return { a: '中央', b: '在天' };
  if (r === 0) return { a: '在天', b: '在地' };
  return { a: TB[r - 1], b: TB[r - 1] };
}

/** 喜神方（按日干）：《诹吉便览》喜神图（B066-baojing.txt:13–22），《董公》同；迎亲方位用。 */
export const XISHEN: Record<string, Fang> = { 甲: '东北', 己: '东北', 乙: '西北', 庚: '西北', 丙: '西南', 辛: '西南', 丁: '正南', 壬: '正南', 戊: '东南', 癸: '东南' };

/** 日家八门：甲子起每三日一局，八局一轮，六十日不足一轮、逢甲子重起；休门依局在坎坤震巽乾兑艮离，其余七门从休门起按坎艮震巽离坤兑乾顺排。 */
const GUA_FANG: Record<string, Fang> = { 坎: '正北', 艮: '东北', 震: '正东', 巽: '东南', 离: '正南', 坤: '西南', 兑: '正西', 乾: '西北' };
const RING = '坎艮震巽离坤兑乾';
const XIU = '坎坤震巽乾兑艮离';
export const MEN = ['休', '生', '伤', '杜', '景', '死', '惊', '开'] as const;
/** 《永宁通书》：休、生、景、开为吉门，伤、杜、惊、死为凶门。 */
export const MEN_JI = new Set(['休', '生', '景', '开']);
export function bamen(gz: string): { gua: string; fang: Fang; men: (typeof MEN)[number] }[] {
  const g = Math.floor(jiaziIndex(gz) / 3) % 8;
  const s = RING.indexOf(XIU[g]);
  return MEN.map((men, k) => {
    const gua = RING[(s + k) % 8];
    return { gua, fang: GUA_FANG[gua], men };
  });
}

const JIANCHU = '建除满平定执破危成收开闭';
export interface Chuxing {
  date: string;
  dayGz: string;
  lunarText: string;
  lunarMonth: number;
  lunarDay: number;
  /** 节气月 1–12（寅月为 1）与月建 */
  monthNo: number;
  monthZhi: string;
  jianchu: string;
  kongming: ReturnType<typeof kongming>;
  jue: { zhis: string; hit: boolean; si: boolean };
  huanghei: string;
  shun: string[];
  ni: string[];
  huangsha: boolean;
  biyu: Fang | null;
  hexian: ReturnType<typeof hexian>;
  taibai: ReturnType<typeof taibai>;
  riyou: ReturnType<typeof riyou>;
  bamen: ReturnType<typeof bamen>;
  /** 填了时刻、或荐了钟点的：那个时辰的地支（可以两个：「天没亮的，晚上也行」） */
  hour?: string;
}

const MON = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '腊'];
export function chuxing(date: string, hour?: string): Chuxing {
  const [y, m, d] = date.split('-').map(Number);
  const solar = Solar.fromYmd(y, m, d);
  const lunar = solar.getLunar();
  const dayGz: string = lunar.getDayInGanZhi();
  const zhi = dayGz[1];
  const monthZhi: string = lunar.getMonthZhi(); // 按节交月，交节当天按新月
  const monthNo = ((ZHI.indexOf(monthZhi) - 2 + 12) % 12) + 1;
  const jianchu = JIANCHU[(ZHI.indexOf(zhi) - ZHI.indexOf(monthZhi) + 12) % 12];
  const lm: number = lunar.getMonth();
  const ld: number = lunar.getDay();
  const last = solar.next(1).getLunar().getDay() === 1;
  const shun = [jianchu === '建' && '建日宜行', jianchu === '成' && '成日宜离', zhi === '寅' && '寅日宜往', zhi === '卯' && '卯日宜归'].filter((x): x is string => !!x);
  const ni = [zhi === '申' && '申日不行', zhi === '酉' && '酉日不离', ld === 7 && '初七不往', ld === 8 && '初八不归'].filter((x): x is string => !!x);
  return {
    date, dayGz, monthNo, monthZhi, jianchu, lunarMonth: lm, lunarDay: ld,
    lunarText: `${lm < 0 ? '闰' : ''}${MON[Math.abs(lm) - 1]}月${lunar.getDayInChinese()}`,
    kongming: kongming(lm, ld),
    jue: { zhis: JUE[monthNo - 1], hit: JUE[monthNo - 1].includes(zhi), si: zhi === '巳' },
    huanghei: HUANGHEI[jianchu],
    shun, ni,
    huangsha: '午寅子'[(monthNo - 1) % 3] === zhi,
    biyu: ld === 1 ? '正西' : ld === 8 ? '正南' : ld === 15 ? '正东' : last ? '正北' : null,
    hexian: hexian(dayGz),
    taibai: taibai(ld),
    riyou: riyou(dayGz),
    bamen: bamen(dayGz),
    hour,
  };
}

/** 选了要去的方向：这一天在这个方向上的几样，一条一句（吉的、不宜的都说）。 */
export function facing(r: Chuxing, f: Fang): string[] {
  const out: string[] = [];
  if (r.hexian.fang === f) out.push(`鹤神今天在${f}，书上说出行不宜迎着它走`);
  if (r.taibai.a === f) out.push(`太白今天在${f}，书上说不宜迎着它出行、迎亲`);
  if (r.biyu === f) out.push(`《碧玉经》说今天忌往${f}去`);
  // 2026-12-18：卡片上已写「休门，老书算顺」，这里不再说一遍（原有「这一方今天是X门，《永宁通书》算吉门」）
  if (r.hour) {
    for (const z of r.hour) { const v = shiFang(z, f); if (v) out.push(`${z}时往${f}去，书上说${v === '吉' ? '吉' : '不宜'}`); }
  } else {
    const good = ZHI.split('').filter((z) => shiFang(z, f) === '吉');
    if (good.length) out.push(`往${f}去，书上说${good.map((z) => `${z}时`).join('、')}出门吉`);
  }
  return out;
}

/**
 * 出行专书这一天的说法（2026-12-16 改版）：各书说好、说不好的各几条；好的比不好的多两条以上算宜，少两条以上算不宜，中间算平。
 * 第八轮 D-0035 F32：页面大字照选日子出行的等级，这里只作「出行专书另一说」；黄沙日是《董公》一说，算一条不好，不再一票否决。
 */
export function dayVerdict(r: Chuxing): { v: '宜' | '平' | '不宜'; good: string[]; bad: string[] } {
  const good = [r.kongming.good && `诸葛出行图是「${r.kongming.name}」吉日`, r.jue.hit && '出行诀说这天宜出门', r.huanghei === '黄道' && '出行歌里算黄道日', ...r.shun.map((s) => `四顺日「${s}」`)].filter((x): x is string => !!x);
  const bad = [!r.kongming.good && `诸葛出行图是「${r.kongming.name}」日，不宜出门`, r.jue.si && '哪个月的巳日都不宜出门', (r.huanghei === '黑道' || r.huanghei === '不当') && '出行歌里说不宜出行', ...r.ni.map((s) => `四逆日「${s}」`), r.huangsha && '《董公选择日要览》说是黄沙日，最忌出行'].filter((x): x is string => !!x);
  const d = good.length - bad.length;
  return { v: d <= -2 ? '不宜' : d >= 2 ? '宜' : '平', good, bad };
}

/** 一个方向这天宜不宜：鹤神、太白、《碧玉经》忌方、凶门、填了时辰而那个时辰忌这一方，任一样就不宜；景门两说，算平；其余吉门算宜。 */
export function fangTag(r: Chuxing, f: Fang): { v: '宜' | '平' | '不宜'; why: string[] } {
  const men = r.bamen.find((x) => x.fang === f)!.men;
  const bad = [r.hexian.fang === f && '鹤神在这边', r.taibai.a === f && '太白在这边', r.biyu === f && '这天忌往这边', !MEN_JI.has(men) && `${men}门`, ...[...(r.hour ?? '')].map((z) => shiFang(z, f) === '凶' && `${z}时忌这边`)].filter((x): x is string => !!x);
  if (bad.length) return { v: '不宜', why: bad };
  return men === '景' ? { v: '平', why: ['景门，两说'] } : { v: '宜', why: [`${men}门`] };
}

/** 这天往哪边走最顺：开门（《诹吉便览》说远行最好）、生门、休门，挑第一个宜的方向；都不宜就没有。 */
export function bestFang(r: Chuxing): Fang | null {
  for (const m of ['开', '生', '休']) {
    const f = r.bamen.find((x) => x.men === m)!.fang;
    if (fangTag(r, f).v === '宜') return f;
  }
  return null;
}
/**
 * 出门头几步朝哪边（D-0040「一处一个说法」，r27-3：「今日」叫人朝喜神方走，这里同一天标那一方「不宜」）。
 * 喜神方这天宜往（fangTag 不是「不宜」）就朝喜神；不宜往的换财神方；两边都不宜就不说（null）。「今日」与各页都取服务器「方位」那一节的 step，不另算。
 */
export function stepFang(date: string): { to: Fang; by: '喜神' | '财神' } | null {
  const r = chuxing(date);
  const [y, m, d] = date.split('-').map(Number);
  const cai = Solar.fromYmd(y, m, d).getLunar().getDayPositionCaiDesc() as Fang;
  const ok = (f: Fang) => fangTag(r, f).v !== '不宜';
  return ok(XISHEN[r.dayGz[0]]) ? { to: XISHEN[r.dayGz[0]], by: '喜神' } : ok(cai) ? { to: cai, by: '财神' } : null;
}
/** 往这一方去，书上说吉的时辰。 */
export const goodHours = (f: Fang) => [...ZHI].filter((z) => shiFang(z, f) === '吉');
