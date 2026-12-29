/**
 * 解梦页取《梦林玄解》：一份一份来（第十一轮：整份 1.6 MB，慢网上点了「解梦」要等十秒上下）。
 * 先取标题和检索词（出结论只要它），另两本书也到了再取头两句白话，再取化解法、甘德图、梦徵的标题；
 * 原文只取对得上的那几份（need）。拆法见 server/menglinPack.ts。
 */
import { useEffect, useState } from 'react';
import { fetchMenglin } from '../../../services/knowledge';
import type { MenglinCheck, MenglinEntry, MenglinZheng, MlIdx, MlMore, MlPart } from '../../../domain/menglin';
import { late } from '../toolBase';

/** 对梦的算法：和书一起到（ml 有了它就有了），表单不等它。 */
export const menglin = late(() => import('../../../domain/menglin'));

export interface Ml { entries: MenglinEntry[]; check: MenglinCheck[]; /** 头两句白话到了没有 */ soft?: true; more?: Omit<MlMore, 'zheng'> & { zheng: MenglinZheng[] } }

/** v：结论要的几份重取第几次；othersIn：另两本书到了没有。 */
export function useMenglin(v: number, othersIn: boolean) {
  const [ml, setMl] = useState<Ml | 'net' | null>(null);
  /** 后补的（白话、原文）没取到；again 加一就重取。 */
  const [lateNet, setLateNet] = useState(false);
  const [again, setAgain] = useState(0);
  const [full, setFull] = useState<Record<string, MlPart>>({});
  const [need, setNeed] = useState('');
  useEffect(() => {
    let live = true;
    setMl(null);
    Promise.all([fetchMenglin<MlIdx>('idx'), menglin.get()]).then(([x, m]) => ({ entries: m.mlEntries(x), check: x.check })).then((x) => { if (live) setMl(x); }, () => { if (live) setMl('net'); });
    return () => { live = false; };
  }, [v]);
  const idxIn = !!ml && ml !== 'net';
  useEffect(() => {
    if (!idxIn || !othersIn) return;
    let live = true;
    const put = (f: (m: Ml) => Ml) => { if (live) setMl((m) => (m && m !== 'net' ? f(m) : m)); };
    setLateNet(false);
    fetchMenglin<string[]>('soft')
      .then((s) => put((m) => ({ ...m, soft: true, entries: m.entries.map((e, i) => ({ ...e, soft: s[i] })) })))
      .then(() => fetchMenglin<MlMore>('more'))
      .then((x) => put((m) => ({ ...m, more: { ...x, zheng: menglin.now!.mlZheng(x.zheng) } })))
      .catch(() => { if (live) setLateNet(true); });
    return () => { live = false; };
  }, [idxIn, othersIn, again, v]);
  useEffect(() => {
    let live = true;
    for (const n of need.split(',').filter(Boolean)) fetchMenglin<MlPart[]>(n).then((l) => { if (live) setFull((f) => (menglin.now!.mlPartIds(n, l)[0][0] in f ? f : { ...f, ...Object.fromEntries(menglin.now!.mlPartIds(n, l)) })); }, () => { if (live) setLateNet(true); });
    return () => { live = false; };
  }, [need, again]);
  return {
    ml,
    /** 要看原文的那几条 → 去取它们所在的份。 */
    want: (ids: string[]) => setNeed([...new Set(ids.map(menglin.now!.mlPartOf))].sort().join()),
    /** 原文到了就补上；没到的 at 是空的。 */
    fill: <T extends MenglinEntry | MenglinZheng>(e: T): T => (full[e.id] ? { ...e, ...full[e.id] } : e),
    late: { net: lateNet, busy: idxIn && !lateNet && !(ml as Ml).more, retry: () => { setLateNet(false); setAgain((n) => n + 1); } },
  };
}
