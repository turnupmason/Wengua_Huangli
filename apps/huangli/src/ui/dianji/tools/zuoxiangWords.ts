/** 坐向配日子出结果时要用的说法：和选日子同一套。 */
import type { AlmanacJudgedData } from '../../../domain/almanacShared';
import { plainXz, tierTrace, xingPoHai, xphLine, xzOwners } from '../../../domain/plain';

export { plainXz, tierTrace, xingPoHai, xphLine, xzOwners };
export { leadReason } from '../../../domain/decisive';
export { dayTags } from '../../../domain/rank';
export { hoursLine, xzShort } from '../../../domain/share';
export { aheadDay } from '../../../services/ahead';
export { levelText, verdictOf } from '../../common';

type Xz = NonNullable<NonNullable<AlmanacJudgedData['zonghe']>['xz']>;
/** 「和你家的配合」各条按年、月、当天分行（年：今年、太岁、五黄、年克、阴府；月：月建；其余是当天）。 */
export function zxRows(xz: Xz | undefined, single?: boolean, owners?: Record<string, string>): Record<'年' | '月' | '日', { mark: string; text: string }[]> {
  const out: Record<'年' | '月' | '日', { mark: string; text: string }[]> = { 年: [], 月: [], 日: [] };
  const put = (list: string[] | undefined, mark: string) => {
    for (const x of list ?? []) out[/今年|太岁|五黄|年克|阴府/.test(x) ? '年' : /月建/.test(x) ? '月' : '日'].push({ mark, text: plainXz(x, single, false, owners) });
  };
  put(xz?.veto, '✕');
  put(xz?.minor, '△');
  put(xz?.good, '✓');
  put(xz?.notes, '·');
  return out;
}
// 第五轮 I-60：已婚夫妻安床看到「主孤单」不舒服，只说《剋择讲义》说不宜、避开即可
// 第五轮 C-01：按店铺测时，「房子朝向」说成店门
export const mineOf = (l: string[], single?: boolean, owners?: Record<string, string>, shop?: string) => l.filter((w) => w.startsWith('你家：')).map((w) => plainXz(w.slice(3), single, false, owners).replace(/（老书说主孤单；(《剋择讲义》六十女「孤辰寡宿」)）/, '（$1），避开即可')).map((x) => (shop ? x.replace(/房子(这个)?朝向/g, `「${shop}」大门朝向`) : x));
