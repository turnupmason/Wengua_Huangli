/**
 * App Store 首版不含小六壬、眼跳耳鸣占、解梦三项（D-0038 第 12 条）：构建时 VITE_CALENDAR_ONLY=1（.env.app），打包时连代码一起去掉。
 * 要写成 `CALENDAR_ONLY ? … : …` 直接判断，打包工具才删得掉另一边；查名单用 HIDDEN_TOOLS。查有没有删干净：scripts/check-calendar-only.ts。
 */
export const CALENDAR_ONLY = import.meta.env?.VITE_CALENDAR_ONLY === '1';
export const HIDDEN_TOOLS: readonly string[] = CALENDAR_ONLY ? ['xiaoliuren', 'zhanyan', 'jiemeng'] : [];
/** 首版也不列四部梦书（《周公解梦》《梦林玄解》《解梦大全》《解梦灵书》）：书目、检索、书名链接都照这一份滤，部数跟着变。 */
export const HIDDEN_BOOKS: readonly string[] = CALENDAR_ONLY ? ['B097', 'B102', 'B086', 'B101'] : [];
