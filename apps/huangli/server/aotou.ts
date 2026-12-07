/**
 * 《鳌头通书大全》（B013）吉日表读取（1.12.0 新入口用，ZHENGLI 11.3）。
 * 数据是 docs/sources/data/B013-v3/v4/v5-jiri.json 的副本（tests/rule-1120.test.ts 校验一致）；AI 录入整理，创始人 2026-12-06 授权默认审定。
 */
import V3 from './data/B013-v3-jiri.json';
import V4 from './data/B013-v4-jiri.json';
import V5 from './data/B013-v5-jiri.json';

type Month = { 主: string[]; 外?: string[]; 无吉日?: boolean };
const MONTH_NO: Record<string, number> = { 正: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 十一: 11, 十二: 12 };
const v4tong = V4.通用吉日 as unknown as Record<string, { 页: number; 日: string[] }>;
const v4month = V4.逐月吉日 as unknown as Record<string, { 页: number[]; 月: Record<string, Month> }>;
const v3 = V3.用事 as unknown as Record<string, unknown>[];
const v5 = V5.表 as unknown as Record<string, unknown>[];

/** 通用吉日表（卷四）。 */
export const aoList = (name: string) => {
  const t = v4tong[name];
  if (!t) throw new Error(`鳌头通书无「${name}」`);
  return new Set(t.日);
};

/** 逐月吉日：主、外两栏合并为表内，外栏另记（提示「外日次吉」）。 */
export function aoMonths(months: Record<string, Month>) {
  const byMonth: Record<number, Set<string>> = {};
  const outer: Record<number, Set<string>> = {};
  for (const [k, v] of Object.entries(months)) {
    byMonth[MONTH_NO[k]] = new Set([...(v.主 ?? []), ...(v.外 ?? [])]);
    outer[MONTH_NO[k]] = new Set(v.外 ?? []);
  }
  return { byMonth, outer };
}
export const aoMonth = (name: string) => {
  const t = v4month[name];
  if (!t) throw new Error(`鳌头通书无「${name}」`);
  return aoMonths(t.月);
};
/** 卷三用事（宜忌、逐月表）。 */
export const aoUse = (prefix: string) => {
  const t = v3.find((x) => String(x.用事).startsWith(prefix));
  if (!t) throw new Error(`鳌头通书卷三无「${prefix}」`);
  return t;
};
/** 卷五丧葬表。 */
export const aoTable = (name: string) => {
  const t = v5.find((x) => x.篇名 === name);
  if (!t) throw new Error(`鳌头通书卷五无「${name}」`);
  return t;
};
