/**
 * 交节时刻（D-0019 第 11 条「标出时刻，口径不变」）：交节当天写明几时几分交节，仍全天按新月算（1.1.0 起的口径，server/yuxiaji.ts dayFacts）。
 * 十二节（立春、惊蛰……小寒）换月；中气（冬至等）不换月，撕页上也写时刻（第三轮 O-07），选日子候选、日课表不写。
 * 时刻为北京时间（lunar-javascript），按秒四舍五入到分（第三轮 O-02：截掉秒数，10 个节早一分钟），并写明「北京时间」（O-03）。
 * 「全天按新月」改说「这天按 X 月算」（O-06：「新月」会读成朔月）。
 */
import { Solar } from 'lunar-javascript';

/** 节 → 节气月（以月支称，括号注农历月序）。 */
const JIE_MONTH: Record<string, string> = {
  立春: '寅月（正月）', 惊蛰: '卯月（二月）', 清明: '辰月（三月）', 立夏: '巳月（四月）', 芒种: '午月（五月）', 小暑: '未月（六月）',
  立秋: '申月（七月）', 白露: '酉月（八月）', 寒露: '戌月（九月）', 立冬: '亥月（十月）', 大雪: '子月（十一月）', 小寒: '丑月（十二月）',
};

/** 北京时间钟点，秒数四舍五入到分。 */
function clock(s: { getYear(): number; getMonth(): number; getDay(): number; getHour(): number; getMinute(): number; getSecond(): number }): string {
  const t = new Date(Date.UTC(s.getYear(), s.getMonth() - 1, s.getDay(), s.getHour(), s.getMinute() + (s.getSecond() >= 30 ? 1 : 0)));
  return `北京时间${t.getUTCHours()}时${String(t.getUTCMinutes()).padStart(2, '0')}分`;
}

/** 交节当天：「北京时间10时53分交大雪，这天按子月（十一月）算」；withQi 时中气日写「北京时间…交冬至」；其余返回空。 */
export function jiaojieOf(date: string, withQi = false): string {
  const [y, m, d] = date.split('-').map(Number);
  const lunar = Solar.fromYmd(y, m, d).getLunar();
  const jie = lunar.getCurrentJie();
  if (jie) {
    const name: string = jie.getName();
    return `${clock(jie.getSolar())}交${name}，这天按${name === '立春' ? '新一年的' : ''}${JIE_MONTH[name]}算`;
  }
  const qi = withQi ? lunar.getCurrentQi() : null;
  return qi ? `${clock(qi.getSolar())}交${qi.getName()}` : '';
}
