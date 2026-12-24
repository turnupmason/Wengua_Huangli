/**
 * 推算「文昌位与考试」（2026-12-15）：按学生生年干列文昌方位、文昌日时、科名山；按年、月列土曲星、官国星；
 * 填了考试日子再说这天是不是文昌日、哪几个时辰是文昌时。只列书上的说法，不进选日子判定。
 * 依据（详见 docs/sources/tools/wenchang.md）：
 * - 《永宁通书》天集卷三 docs/knowledge/zeri/B012-永宁通书-天集.md:584–598（文昌按生人年干、科名山、土曲星＝平位、官国星＝开位）。
 * - 同一张文昌表他书异文：《协纪辨方书》卷三十五（食神之禄，docs/sources/data/B007-j35.json「年干神」，35-卷三十五-附录.md:235）、
 *   《鳌头通书》B013-v6a-shanxiang.json「文昌貴人」、《永吉通书》B078-j01-03.txt:281–297（辛年三处作戌）、
 *   《选择求真》docs/knowledge/zeri/B014-选择求真-j67-神煞义例.md:101（「禄前四位」）。
 * 各书的表各按自己的排法用，不互相借（D-0047 第 3 条；逐部原文见 docs/sources/tools/wenchang.md「各书的排法」）：
 * - 按生年：《永宁》「按生人年干…甲乙生人修屋用巳午方向，或用巳午日时」（方向、日、时都说了，只有这一部说到日子）；
 *   《选择求真》「假如甲子年生命，以巳为文昌」（再把修造那年的太岁放进九宫飞到山向，是修方的办法，这里不排）。
 * - 按当年：《协纪》「以上年神皆从岁干起例…余皆不用」、《鳌头》「年家吉星」、《永吉》「年干吉方」、
 *   《选择求真》「若寻年之鸾喜昌曲…乙丑太岁文昌在午」。都是修造选方位用的，书上没说拿来挑日子，所以不说「文昌日」。
 * - 魁星要七政四余值日（永宁 p40），需星历，不做。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import { Solar } from 'lunar-javascript';
import { GAN, ZHI, zhiAt, zi } from './ganzhi';

/** 各书文昌（按年干甲…癸）。 */
export const WENCHANG: [string, string[]][] = [
  ['《永宁通书》', ['巳午', '巳午', '申', '酉', '申', '酉', '亥', '子', '寅', '卯']],
  ['《协纪辨方书》', ['巳', '午', '巳', '午', '申', '酉', '亥', '子', '寅', '卯']],
  ['《鳌头通书》', ['巳', '午', '申', '酉', '申', '酉', '亥', '戌', '寅', '卯']],
  ['《永吉通书》', ['巳', '午', '申', '酉', '申', '酉', '亥', '戌', '寅', '卯']],
  ['《选择求真》', ['巳', '午', '申', '酉', '申', '酉', '亥', '子', '寅', '卯']],
];
/** 按出生那年排的书；按当年（太岁）天干排的书。《选择求真》两样都说。 */
export const BY_BIRTH = ['《永宁通书》', '《选择求真》'];
export const BY_YEAR = ['《协纪辨方书》', '《鳌头通书》', '《永吉通书》', '《选择求真》'];
const KEMING = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];

/** 年干 → 各书文昌支，按说法相同的书合并：[支, 书名…]。only：只看这几部（按生年的、按当年的分开查，不混）。 */
export function wenchangOf(gan: string, only?: string[]): { zhis: string; books: string[] }[] {
  const g = GAN.indexOf(gan);
  if (g < 0) throw new Error(`年干不对：${gan}`);
  const out: { zhis: string; books: string[] }[] = [];
  for (const [book, t] of WENCHANG) {
    if (only && !only.includes(book)) continue;
    const hit = out.find((x) => x.zhis === t[g]);
    if (hit) hit.books.push(book);
    else out.push({ zhis: t[g], books: [book] });
  }
  return out;
}

/** 土曲星（建除「平」位，建起太岁或月建顺数第四位）、官国星（「开」位，第十一位）。 */
export const tuqu = (jian: string) => zhiAt(zi(jian) + 3);
export const guanguo = (jian: string) => zhiAt(zi(jian) + 10);

export interface Wenchang {
  gan: string;
  /** 按出生那年排的两部书 */
  wenchang: ReturnType<typeof wenchangOf>;
  /** 按当年天干排的四部书：考试那天（没填用今天）所在的年（立春换年）的文昌方 */
  year: { gz: string; wenchang: ReturnType<typeof wenchangOf> };
  keming: string;
  /** 考试那天（没填用今天）所在的年、月 */
  yearZhi: string;
  monthZhi: string;
  tuqu: { year: string; month: string };
  guanguo: { year: string; month: string };
  /** books：说这一天是文昌日的书——只有《永宁》说到日子，按生年 */
  exam?: { date: string; dayGz: string; books: string[] };
}

/** yearGz：学生生年干支；date：考试日子（可空，空就按 today 说今年、本月）。 */
export function wenchang(yearGz: string, today: string, exam?: string): Wenchang {
  const gan = yearGz[0];
  const wc = wenchangOf(gan, BY_BIRTH);
  const [y, m, d] = (exam || today).split('-').map(Number);
  const lunar = Solar.fromYmd(y, m, d).getLunar();
  const yearZhi: string = lunar.getYearZhiByLiChun();
  const yearGan: string = lunar.getYearGanByLiChun();
  const monthZhi: string = lunar.getMonthZhi();
  const dayGz: string = lunar.getDayInGanZhi();
  return {
    gan, wenchang: wc, year: { gz: yearGan + yearZhi, wenchang: wenchangOf(yearGan, BY_YEAR) }, keming: KEMING[GAN.indexOf(gan)], yearZhi, monthZhi,
    tuqu: { year: tuqu(yearZhi), month: tuqu(monthZhi) },
    guanguo: { year: guanguo(yearZhi), month: guanguo(monthZhi) },
    exam: exam ? { date: exam, dayGz, books: WENCHANG[0][1][GAN.indexOf(gan)].includes(dayGz[1]) ? [WENCHANG[0][0]] : [] } : undefined,
  };
}
/** 全部书提到的文昌支（去重，按子丑寅…排）。 */
export const allZhis = (w: Wenchang) => ZHI.split('').filter((z) => w.wenchang.some((x) => x.zhis.includes(z)));

/** 各书说法里，支持人数最多的文昌支（同票取前一个）。给小白的结论用；其余说法在「各书怎么说」里并列。 */
export function mainZhi(w: Wenchang): { zhi: string; books: string[]; others: { zhi: string; books: string[] }[] } {
  const tally = allZhis(w).map((z) => ({ zhi: z, books: w.wenchang.filter((x) => x.zhis.includes(z)).flatMap((x) => x.books) }));
  tally.sort((a, b) => b.books.length - a.books.length);
  return { ...tally[0], others: tally.slice(1) };
}

/** from 起（含当天）往后，日支为 zhi 的 n 个日子（YYYY-MM-DD）。 */
export function nextZhiDays(zhi: string, from: string, n = 3): string[] {
  const [y, m, d] = from.split('-').map(Number);
  let s = Solar.fromYmd(y, m, d);
  const out: string[] = [];
  for (let i = 0; i < 12 * n + 12 && out.length < n; i++, s = s.next(1)) if (s.getLunar().getDayZhi() === zhi) out.push(s.toYmd());
  return out;
}
