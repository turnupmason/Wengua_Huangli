/**
 * 今天和 TA（D-0043 第七节）：两人各自「今天对你」里和人、出门两件的词合成一句，不另造说法，不打分，不说谁克谁。
 */
import type { ForMe, Kind } from './forMe';

const word = (f: ForMe, k: Kind) => f.items.find((x) => x.kind === k)!.word;
const slow = (f: ForMe) => word(f, 'ren') === '缓一缓';
/** ta：怎么叫 TA。me：自己写「你」。day：今天、明天。 */
export function duoSay(me: ForMe, ta: ForMe, name: string, day = '今天'): string {
  const a = word(me, 'ren'), b = word(ta, 'ren');
  if (slow(me) && slow(ta)) return `${day}都慢半拍，各忙各的，要紧话隔天说`;
  if (slow(ta)) return `${name}${day}想静一静，发个消息就好，要紧话隔天说`;
  if (slow(me)) return `你${day}先歇歇，${name}约你也不用赶，要紧话隔天说`;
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
