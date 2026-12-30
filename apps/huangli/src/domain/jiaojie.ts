/**
 * 交节时刻（D-0019 第 11 条「标出时刻，口径不变」）：交节当天写明几时几分交节；日子的宜忌按新月（1.1.0 起的口径，server/yuxiaji.ts dayFacts），
 * 交节以前的时辰按上个月（1.23.0 O-01）。
 * 十二节（立春、惊蛰……小寒）换月；中气（冬至等）不换月，撕页上也写时刻（第三轮 O-07），选日子候选、日课表不写。
 * 时刻为北京时间（lunar-javascript），按秒四舍五入到分（第三轮 O-02：截掉秒数，10 个节早一分钟），并写明「北京时间」（O-03）。
 * 「全天按新月」改说「这天按 X 月算」（O-06：「新月」会读成朔月）。
 */
import { Solar } from 'lunar-javascript';
import './lunarCache';

/** 节 → 这一刻起的节气月、之前的节气月（白话，不出「丑月」这类月建名；第四轮 O-04）。 */
const JIE_MONTH: Record<string, [string, string]> = {
  立春: ['新一年的正月', '上一年的十二月'], 惊蛰: ['二月', '正月'], 清明: ['三月', '二月'], 立夏: ['四月', '三月'], 芒种: ['五月', '四月'], 小暑: ['六月', '五月'],
  立秋: ['七月', '六月'], 白露: ['八月', '七月'], 寒露: ['九月', '八月'], 立冬: ['十月', '九月'], 大雪: ['十一月', '十月'], 小寒: ['十二月', '十一月'],
};

type S = { getHour(): number; getMinute(): number; getSecond(): number };
/** 交节时刻：北京时间，秒数四舍五入到分（全站同一个钟点：服务器 server/yuxiaji.ts、出日课 pro.ts 都用这个；第四轮 O-01）。23:59:30 以后不进到次日。 */
export function jieHm(s: S): [number, number] {
  const t = s.getHour() * 60 + s.getMinute() + (s.getSecond() >= 30 ? 1 : 0);
  return t >= 1440 ? [23, 59] : [Math.floor(t / 60), t % 60];
}
// D-0037 追加（创始人 2026-12-20）：交节时刻一律「22:10」这种写法（原「22时10分」）
export const jieClock = (s: S) => { const [h, m] = jieHm(s); return `北京时间 ${h}:${String(m).padStart(2, '0')}`; };

/**
 * 交节当天：「北京时间 22:10 交小寒：交节以后才按节气算十二月，交节以前的时辰仍属十一月」；withQi 时中气日写「北京时间…交冬至」；其余返回空。
 * 第四轮 O-03、A-28：不再说「这天整天按某月」——交节以前的时辰按上个月看（时辰盘、候选卡同一口径）。
 */
export function jiaojieOf(date: string, withQi = false): string {
  const [y, m, d] = date.split('-').map(Number);
  const lunar = Solar.fromYmd(y, m, d).getLunar();
  const jie = lunar.getCurrentJie();
  if (jie) {
    const name: string = jie.getName();
    const [now, before] = JIE_MONTH[name];
    if (/^北京时间 ?23:\d\d$/.test(jieClock(jie.getSolar()))) return `${jieClock(jie.getSolar())} 交${name}：已经是夜里 23 点以后，这天的宜忌和时辰都按${name}以后看`;
    return `${jieClock(jie.getSolar())} 交${name}：交节以后才按节气算${now}，交节以前的时辰仍属${before}`; // 第五轮 O-01：「这天起」读着像整天
  }
  const qi = withQi ? lunar.getCurrentQi() : null;
  return qi ? `${jieClock(qi.getSolar())} 交${qi.getName()}` : '';
}
