/**
 * 九宫吊替与消灭日（《地理正义铅弹子砂水要诀》卷二九宫吊替、卷七消灭日），供 server/xiangzhu.ts 用。
 * 原「房子坐向配日子」工具的吊宫打分（relOf、diaoOf、bestDays）已不用：D-0019 第 8 条改用选日子同一套。
 */
import { JIAZI, jiaziIndex, type Xing } from './ganzhi';

/** 二十四山所在之宫。 */
export const GONG: Record<string, string> = { 壬: '坎', 子: '坎', 癸: '坎', 丑: '艮', 艮: '艮', 寅: '艮', 甲: '震', 卯: '震', 乙: '震', 辰: '巽', 巽: '巽', 巳: '巽', 丙: '离', 午: '离', 丁: '离', 未: '坤', 坤: '坤', 申: '坤', 庚: '兑', 酉: '兑', 辛: '兑', 戌: '乾', 乾: '乾', 亥: '乾' };
/** 洛书顺飞次序。 */
export const FEI = ['中', '乾', '兑', '艮', '离', '坎', '坤', '震', '巽'];
export const GONG_WX: Record<string, Xing> = { 乾: '金', 兑: '金', 艮: '土', 坤: '土', 离: '火', 坎: '水', 震: '木', 巽: '木' };

/** 九宫吊替：某柱干支入中宫，飞到坐山所在宫的干支（书页 375 第 43 局：戊申入中，乾己酉……巽丙辰）。 */
export function daoShan(pillar: string, shan: string): string {
  return JIAZI[(jiaziIndex(pillar) + FEI.indexOf(GONG[shan])) % 60];
}
/** 九宫全图：中宫与八宫各是什么干支。 */
export const flight = (pillar: string): Record<string, string> => Object.fromEntries(FEI.map((g, i) => [g, JIAZI[(jiaziIndex(pillar) + i) % 60]]));

/** 消灭日（卷二书页 85、卷七 402–413）：农历日段内、忌日干之日，被消灭卦纳甲之山忌造葬。 */
export const XIAOMIE: [number, number, string, string][] = [[3, 7, '庚', '坤'], [8, 12, '丁', '震'], [13, 17, '甲', '兑'], [18, 22, '辛', '乾'], [23, 27, '丙', '巽'], [28, 2, '乙', '艮']];
export const NAJIA: Record<string, string> = { 乾: '乾甲', 坤: '坤乙', 艮: '艮丙', 巽: '巽辛', 坎: '子癸申辰', 离: '午壬寅戌', 震: '卯庚亥未', 兑: '酉丁巳丑' };
