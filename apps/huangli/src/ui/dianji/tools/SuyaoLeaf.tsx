/** 宿曜结果里「黄历怎么说」那一句：等级和今日页同一份，说法和古书论日的大字同一句（plain.ts bigHead）；出了结果才下。 */
import { useEffect } from 'react';
import type { AlmanacLeafData as Leaf, EventId } from '../../../domain/almanacShared';
import { nice } from '../../../domain/digest';
import { homeYi, type Home } from '../../../domain/homeSay';
import { bigHead, bigOk } from '../../../domain/plain';
import { useMyLeaf } from '../../common';

export { homeNow } from '../../../services/digest';
export type MyLeaf = NonNullable<ReturnType<typeof useMyLeaf>>;
/** 只说大事能不能办：来看星宿的，不夹今日页那句「给你的一句」。按家里的情况不劝的（签过、搬过、怀孕）不举；晚上 8 点起不叫人今天办，和首页一致（N11f-4）。 */
export function huangliSay(l: Pick<Leaf, 'date' | 'tiers'>, home?: Home, h = 0): string {
  const ok = nice(homeYi(home, l.date, bigOk(l.tiers)));
  return `办事以黄历为准：${ok.length && h >= 20 ? '今天的好钟点过了，大事另挑日子' : bigHead(l.tiers, ok)}。`;
}

/** 取这天按我家算的宜忌，取到了告诉外面。 */
export function SuyaoLeaf({ date, more, onLeaf }: { date: string; more: EventId[]; onLeaf: (l: MyLeaf | null) => void }) {
  const leaf = useMyLeaf(date, more);
  useEffect(() => { onLeaf(leaf); return () => onLeaf(null); }, [JSON.stringify(leaf)]); // eslint-disable-line react-hooks/exhaustive-deps -- 每次画都是新对象，按内容认
  return null;
}
