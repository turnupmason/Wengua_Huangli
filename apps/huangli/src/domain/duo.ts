/**
 * 今天和 TA（D-0043 第七节）：两人各自「今天对你」里和人、出门两件的词合成一句，不另造说法，不打分，不说谁克谁。
 */
import { dayNo } from './dayTip';
import type { ForMe, Kind } from './forMe';

const word = (f: ForMe, k: Kind) => f.items.find((x) => x.kind === k)!.word;
const slow = (f: ForMe) => word(f, 'ren') === '缓一缓';
/** ta：怎么叫 TA。me：自己写「你」。day：今天、明天。 */
export function duoSay(me: ForMe, ta: ForMe, name: string, day = '今天'): string {
  const a = word(me, 'ren'), b = word(ta, 'ren');
  // 五句轮着说，隔七天、十四天都不是同一句（N09-5）
  const say = (xs: string[]) => xs[dayNo(me.date) % xs.length];
  if (slow(me) && slow(ta)) return say([`${day}都慢半拍，各忙各的，要紧话隔天说`, `${day}都不爱应酬，报个平安就好`, `${day}各过各的也自在，想聊的先记着`, `见面不急在${day}，往后挪一挪`, `${day}话少一点，早点各自休息`]);
  if (slow(ta)) return say([`${name}${day}想静一静，发个消息就好，要紧话隔天说`, `${name}${day}不爱热闹，问候一句就够了`, `${day}让${name}自己待会儿，回得慢别催`, `${name}${day}话不多，电话改成留言`, `${day}别拉${name}出门，送份点心就好`]);
  if (slow(me)) return say([`你${day}先歇歇，${name}约你也不用赶，要紧话隔天说`, `你${day}不爱应酬，跟${name}说一声改天`, `${day}先顾好自己，${name}那边回个消息就好`, `你${day}话少，提前告诉${name}别多想`, `${day}不见面也行，和${name}通个电话就好`]);
  const go = word(me, 'men'), to = word(ta, 'men');
  const where = go === '缓一缓' || to === '缓一缓' ? '，就近见，不跑远' : go === '顺' && to === '顺' ? '，走远点也行' : '';
  if (a === '顺' && b === '顺') return `两人${day}都合适见面${where}`;
  if (a === '顺' || b === '顺') return `${day}合适约${name}见个面${where}`;
  return `${day}照平常来往${where}`;
}
/** 往后几天里约 TA 挑哪天：两人都不缓、至少一人顺；两人都顺的优先。没有给空。 */
export function duoPick(me: ForMe[], ta: ForMe[]): string {
  const xs = me.flatMap((m, i) => (ta[i]?.date === m.date && !slow(m) && !slow(ta[i]) ? [{ d: m.date, n: Number(word(m, 'ren') === '顺') + Number(word(ta[i], 'ren') === '顺') }] : [])).filter((x) => x.n);
  return (xs.find((x) => x.n === 2) ?? xs[0])?.d ?? '';
}
