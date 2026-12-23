/**
 * 每天一句（D-0038 第四节）：小组件、每日提醒、日历订阅共用这一份，三处说法一样；结论全部取自今日页同一处（todayShare → leafSummary），这里只缩短，不另判。
 * 没有大事可办的日子说一件当天做得了的小事（dayTip.ts）；相邻两天不同句（第十一轮）。
 */
import { leafAnswer, type Tz } from './almanac';
import { todayZiliao } from './today-extra';
import { goodHours, packHours, type PackedHours } from '../src/domain/goodHours';
import { leafDay } from '../src/domain/leafDay';
import type { AlmanacLeafData } from '../src/domain/almanacShared';
import type { DigestDay } from '../src/domain/digest';

const add = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

/** leafFor：先用构建时算好的撕页（worker/index.ts，scripts/build-daily.ts），没有才现算——一天约 50 毫秒，35 天现算太费。 */
export type LeafFor = (d: string) => AlmanacLeafData;
/** 只问某一天的钟点（「我们家的一年」），和每天一句同一处算；z 给手机按我家再去掉冲自己的。 */
export const hoursOn = (d: string, tz?: Tz): PackedHours & { h: string } => { const hours = todayZiliao(d, tz?.(d) ?? 0).hours; return { h: goodHours(hours).h, ...packHours(hours) }; };
export function digestOf(from: string, n: number, tz?: Tz, leafFor: LeafFor = leafAnswer): DigestDay[] {
  return Array.from({ length: n }, (_, i) => {
    const d = add(from, i);
    const hours = todayZiliao(d, tz?.(d) ?? 0).hours, { h, v } = goodHours(hours);
    return { ...leafDay(leafFor(d)), ...(h ? { h } : {}), ...(v ? { v } : {}), ...packHours(hours) };
  });
}
