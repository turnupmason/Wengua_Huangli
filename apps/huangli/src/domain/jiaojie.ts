/**
 * 交节时刻（D-0019 第 11 条「标出时刻，口径不变」）：交节当天写明几时几分交节，仍全天按新月算（1.1.0 起的口径，server/yuxiaji.ts dayFacts）。
 * 只看十二节（立春、惊蛰……小寒），中气（冬至等）不换月，不标。时刻为北京时间（lunar-javascript）。
 */
import { Solar } from 'lunar-javascript';

/** 交节当天：「13时05分交大雪，全天按新月算」；不是交节日返回空。 */
export function jiaojieOf(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const jie = Solar.fromYmd(y, m, d).getLunar().getCurrentJie();
  if (!jie) return '';
  const s = jie.getSolar();
  const name: string = jie.getName();
  return `${s.getHour()}时${String(s.getMinute()).padStart(2, '0')}分交${name}，全天按${name === '立春' ? '新年、新月' : '新月'}算`;
}
