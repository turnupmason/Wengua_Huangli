/** 宿曜结果里「黄历怎么说」那一句：和今日页同一处算，出了结果才下。 */
import { useEffect } from 'react';
import type { AlmanacLeafData as Leaf, EventId } from '../../../domain/almanacShared';
import type { Home } from '../../../domain/homeSay';
import { bigOkLabels, goodYi, laoJi } from '../../../domain/plain';
import type { Talk } from '../../../domain/talk';
import { leadLine } from '../../../domain/todayLead';
import { LeadSay } from '../../LeadSay';
import { useMyLeaf } from '../../common';

export { homeNow } from '../../../services/digest';
export type MyLeaf = NonNullable<ReturnType<typeof useMyLeaf>>;
/** 和今日页首句同一句（LeadSay 挑，D-0042、D-0044），后面大事那半句也同一份。 */
export function huangliSay(t: Pick<Talk, 'say'>, l: Leaf, when: string, night: EventId[] = [], home?: Home, h = 0): string {
  const yi = [...goodYi(l.yi, l.tiers), ...(l.ji.includes('诸事不宜') || laoJi(l.ji) ? bigOkLabels(l.tiers).filter((x) => !l.yi.includes(x)) : [])];
  return `办事以黄历为准：${leadLine(t, l, yi, l.tiers, when, { night, home, h, gone: (l as { gone?: EventId[] }).gone })}`;
}

/** 取这天按我家算的宜忌，取到了告诉外面，顺带挑好今日页那一句。 */
export function SuyaoLeaf({ date, more, onLeaf, onSay }: { date: string; more: EventId[]; onLeaf: (l: MyLeaf | null) => void; onSay: (t: Talk) => void }) {
  const leaf = useMyLeaf(date, more);
  useEffect(() => { onLeaf(leaf); return () => onLeaf(null); }, [JSON.stringify(leaf)]); // eslint-disable-line react-hooks/exhaustive-deps -- 每次画都是新对象，按内容认
  return leaf && <LeadSay leaf={{ ...leaf, tiers: leaf.all }} tiers={leaf.tiers} gone={leaf.gone} onSay={onSay} />;
}
