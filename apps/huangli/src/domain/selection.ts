import { MIN_DAY } from './almanacShared';

/**
 * 月历、候选列表、详情与分享指向同一个明确选中的日期（修旧版「跨月详情错位」，见 docs/HANDOFF.md 第四节）。
 *
 * 旧版（Wengua_Meihua@1549c7c AlmanacSheet.tsx）切月只改 month，selected 仍是上个月的日子，
 * 所以候选列表换成新月，详情还停在旧日。规则：
 * - 选了事项且新月有候选：选中新月第一个候选日；
 * - 选了事项但新月没有候选：和只看黄历一样选今天或第一天，右栏不空着（复审 g2-48，创始人 2026-12-21；以前清空选中）；
 * - 只看黄历：新月含今天则选今天，否则选新月范围内第一天。
 * 用户在日历或列表上点选的日子，只在它属于当前显示的月份时保留。
 */
export function selectionForMonth(month: string, opts: { marking: boolean; candidates: string[]; today: string }): string | null {
  const hit = opts.marking && opts.candidates.find((d) => d.startsWith(month) && d >= MIN_DAY);
  if (hit) return hit;
  if (MIN_DAY.startsWith(month) && (!opts.today.startsWith(month) || opts.today < MIN_DAY)) return MIN_DAY;
  return opts.today.startsWith(month) ? opts.today : `${month}-01`;
}

/** 当前选中日是否仍可保留（属于当前显示的月份）。 */
export const keepsSelection = (selected: string | null, month: string) => !!selected && selected.startsWith(month);

const pad = (n: number) => String(n).padStart(2, '0');
/** 「2026-12-25」→「周五」。 */
export const weekOf = (d: string) => `周${'日一二三四五六'[new Date(`${d}T00:00:00Z`).getUTCDay()]}`;

/** 月份加减（跨年）。 */
export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}

/** 日历方向键（第三轮 L-10）：左右一天、上下一周；别的键不动。 */
export const calStep = (key: string): number => ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 })[key] ?? 0;

/**
 * 年份下拉只列显示年份前后 10 年，外加最早、最晚两年可一步跳到头（第三轮 L-10：1901–2099 共 199 项，读屏读太久）。
 * 选了靠边的年份，列表跟着往前后挪，照样能到任何一年。
 */
export function yearWindow(y: number, min: number, max: number, span = 10): number[] {
  const lo = Math.max(min, y - span);
  const hi = Math.min(max, y + span);
  const out = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  return [...(lo > min ? [min] : []), ...out, ...(hi < max ? [max] : [])];
}
