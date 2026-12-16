/**
 * 推算「文昌位与考试」（2026-12-15）：按学生生年干列文昌方位、文昌日时、科名山；按年、月列土曲星、官国星；
 * 填了考试日子再说这天是不是文昌日、哪几个时辰是文昌时。只列书上的说法，不进选日子判定。
 * 依据（详见 docs/sources/tools/wenchang.md）：
 * - 《永宁通书》天集卷三 docs/knowledge/zeri/B012-永宁通书-天集.md:584–598（文昌按生人年干、科名山、土曲星＝平位、官国星＝开位）。
 * - 同一张文昌表他书异文：《协纪辨方书》卷三十五（食神之禄，docs/sources/data/B007-j35.json「年干神」，35-卷三十五-附录.md:235）、
 *   《鳌头通书》B013-v6a-shanxiang.json「文昌貴人」、《永吉通书》B078-j01-03.txt:281–297（辛年三处作戌）、
 *   《选择求真》docs/knowledge/zeri/B014-选择求真-j67-神煞义例.md:101（「禄前四位」）。后四书按当年年干排（年神），用法与永宁按生年不同，表可对照。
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
const KEMING = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];

/** 年干 → 各书文昌支，按说法相同的书合并：[支, 书名…]。 */
export function wenchangOf(gan: string): { zhis: string; books: string[] }[] {
  const g = GAN.indexOf(gan);
  if (g < 0) throw new Error(`年干不对：${gan}`);
  const out: { zhis: string; books: string[] }[] = [];
  for (const [book, t] of WENCHANG) {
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
  wenchang: ReturnType<typeof wenchangOf>;
  keming: string;
  /** 考试那天（没填用今天）所在的年、月 */
  yearZhi: string;
  monthZhi: string;
  tuqu: { year: string; month: string };
  guanguo: { year: string; month: string };
  exam?: { date: string; dayGz: string; books: string[] };
}

/** yearGz：学生生年干支；date：考试日子（可空，空就按 today 说今年、本月）。 */
export function wenchang(yearGz: string, today: string, exam?: string): Wenchang {
  const gan = yearGz[0];
  const wc = wenchangOf(gan);
  const [y, m, d] = (exam || today).split('-').map(Number);
  const lunar = Solar.fromYmd(y, m, d).getLunar();
  const yearZhi: string = lunar.getYearZhiByLiChun();
  const monthZhi: string = lunar.getMonthZhi();
  const dayGz: string = lunar.getDayInGanZhi();
  return {
    gan, wenchang: wc, keming: KEMING[GAN.indexOf(gan)], yearZhi, monthZhi,
    tuqu: { year: tuqu(yearZhi), month: tuqu(monthZhi) },
    guanguo: { year: guanguo(yearZhi), month: guanguo(monthZhi) },
    exam: exam ? { date: exam, dayGz, books: wc.filter((x) => x.zhis.includes(dayGz[1])).flatMap((x) => x.books) } : undefined,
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
