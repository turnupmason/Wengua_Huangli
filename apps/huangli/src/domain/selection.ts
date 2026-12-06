/**
 * 月历、候选列表、详情与分享指向同一个明确选中的日期（修旧版「跨月详情错位」，见 docs/HANDOFF.md 第四节）。
 *
 * 旧版（Wengua_Meihua@1549c7c AlmanacSheet.tsx）切月只改 month，selected 仍是上个月的日子，
 * 所以候选列表换成新月，详情还停在旧日。规则：
 * - 选了事项且新月有候选：选中新月第一个候选日；
 * - 选了事项但新月没有候选：清空选中（详情显示「本月没有候选，可点日历上任意一天查看」）；
 * - 只看黄历：新月含今天则选今天，否则选新月一日。
 * 用户在日历或列表上点选的日子，只在它属于当前显示的月份时保留。
 */
export function selectionForMonth(month: string, opts: { marking: boolean; candidates: string[]; today: string }): string | null {
  if (opts.marking) return opts.candidates.find((d) => d.startsWith(month)) ?? null;
  return opts.today.startsWith(month) ? opts.today : `${month}-01`;
}

/** 当前选中日是否仍可保留（属于当前显示的月份）。 */
export const keepsSelection = (selected: string | null, month: string) => !!selected && selected.startsWith(month);

const pad = (n: number) => String(n).padStart(2, '0');
/** 月份加减（跨年）。 */
export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}
