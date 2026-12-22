/** 「我的」页「这个月」一句（D-0040 第六节）：只数这台设备上记着的事，不打分、不排名。没有什么可说的给空。 */
import type { Ask } from './asks';
import type { MyDream } from './myDreams';

export function monthRecap(today: string, x: { done: string[]; asks: Ask[]; dreams: MyDream[] }): string {
  const ym = today.slice(0, 7);
  const asks = x.asks.filter((a) => (a.at ?? a.date).startsWith(ym));
  const marked = asks.filter((a) => typeof a.hit === 'boolean');
  const dreams = x.dreams.filter((d) => d.date.startsWith(ym)).length;
  const says = [
    x.done.length ? `办了${x.done.length > 3 ? `${x.done.slice(0, 3).join('、')}等 ${x.done.length} 件事` : x.done.join('、')}` : '',
    asks.length ? `问过 ${asks.length} 件事${marked.length ? `，标过的 ${marked.length} 次里准了 ${marked.filter((a) => a.hit).length} 次` : ''}` : '',
    dreams ? `解过 ${dreams} 个梦` : '',
  ].filter(Boolean);
  return says.length ? `${says.join('；')}。` : '';
}
