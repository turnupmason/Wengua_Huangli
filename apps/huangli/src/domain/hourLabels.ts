/**
 * 时段词（D-0037 追加，创始人 2026-12-20「时辰一律带时段词」）：全站只用这一张表，十二个时辰都注，「巳时（9–11 点，上午）」「子时（23–1 点，半夜）」。
 * 原第四轮 C-03 的「辰到申不注、亥子丑寅都叫夜间」与第九轮 X4 的 PERIOD 两套并成这一套。
 */
export const NOON: Record<string, string> = { 子: '半夜', 丑: '凌晨', 寅: '凌晨', 卯: '清早', 辰: '早上', 巳: '上午', 午: '中午', 未: '下午', 申: '下午', 酉: '傍晚', 戌: '晚上', 亥: '夜里' };
export const hourTag = (zhi: string) => NOON[zhi] ?? '';
/**
 * 交节当天在交节前的时辰（D-0021 第 6 点，C-12）：标「交节前，按上月」，不进推荐。服务器在这样的时辰注「交节注意」（server/shichen.ts）；
 * 一部分在交节前、一部分在后的写「跨交节，前段按上月」。
 */
export const jieTag = (h: { notes?: string[] }) => {
  const n = h.notes?.find((x) => x.startsWith('交节注意'));
  return !n ? '' : n.includes('有一部分') ? '跨交节，前段按上月' : '交节前，按上月';
};
/** 「巳时（9–11 点，上午）」「戌时（19–21 点，晚上）」「卯时（5–7 点，清早，交节前，按上月）」：钟点照服务器 range（server/shichen.ts rangeOf），全站一种写法「7–9 点」；时段词每个时辰都注（D-0037 追加）。 */
// 第五轮 C-31：交节当天的子时是前一天 23 点起，写明，免得读成当天夜里 23 点（那时已交节）
export const hourLabel = (h: { zhi: string; range: string; notes?: string[] }) => `${h.zhi}时（${[jieTag(h) && h.zhi === '子' ? '前一天 23 点到 1 点' : h.range, hourTag(h.zhi), jieTag(h)].filter(Boolean).join('，')}）`;

/**
 * 推荐时段按事定（D-0021 第 16、19 点；C-07、C-11、C-17）：只此一表。
 * 婚嫁 5–21 点（卯到戌）；白天办的事 7–19 点（辰到酉），签约 9–19 点（巳到酉）；其余 7–21 点（辰到戌）。
 */
const WINDOW: [string, string[]][] = [
  // 1.26.0（D-0022 第 19 点）：出行放宽到 5–21 点（赶早班车、夜里开车回家）
  ['卯辰巳午未申酉戌', ['jiaqu', 'chuxing']],
  // 开业、签约、考试、安门、祈福（裁决点名），及同是白天外出办的上任入职、入学拜师、扫墓
  // 第五轮 F-80：室内装修，装修队晚上不开工；1.27.0（D-0023 第 24 点，C-17）：理发放到 7–21 点（下班理发常见）
  ['辰巳午未申酉', ['kaiye', 'kaoshi', 'anmen', 'qifu', 'shangren', 'ruxue', 'saomu', 'zhuangxiu', 'titai']],
  // fix16 B3-07（m3）：剃胎头给婴儿剃，推荐 7–19 点（戌时夜里不推荐）；「能不能用」仍按 7–21 点看（usableWindow），等级不变
  // 第六、七轮 C-13（x2，问题清单「可直接改」）：签约按上班时间推荐 9–19 点（巳到酉）；「能不能用」仍按 7–19 点看（usableWindow），等级不变
  ['巳午未申酉', ['qiyue']],
  // D-0042（r02-5、L03-6）：理发只推店里开门的钟点（原 7–21 点，早上 7 点店没开）；「能不能用」仍按 7–21 点看（usableWindow），等级不变
  ['巳午未申酉戌', ['titou']],
  // 1.26.0（D-0022 第 12 点）：出殡下葬、破土先挑上午（北方「出殡下葬不过午」），午后能用的另列
  // 1.28.0：出殡（移柩）同安葬，先挑上午
  ['卯辰巳', ['anzang', 'pochou', 'chubin']],
];
export const DEFAULT_WINDOW = '辰巳午未申酉戌';
/** 这件事推荐哪几个时辰里挑。shop：在店铺、公司、厂房办（搬厂按白天办的事算，第 19 点）。 */
export const hourWindow = (ev?: string, shop = false) => (shop && ev === 'banjia' ? WINDOW[1][0] : WINDOW.find(([, ids]) => ids.includes(ev ?? ''))?.[0] ?? DEFAULT_WINDOW);
