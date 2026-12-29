/** 这天的好时辰按「我家」去掉相冲的。今日页、「这一周」、出行推算、约人钟点同一处算。 */
import type { Zhu, ZiliaoHour } from '../domain/almanacShared';
import { zhuFor, type Jia } from './jia';

/**
 * 按「我家」去掉和主事的人（选日子推荐时辰看的那一两位，zhuFor 的 gz、nv）生肖相冲的时辰（第七轮 J6：今日「好时辰」推荐了冲本人的申时，
 * 选日子同一人写「避开申时」）。去掉的另说一句；时辰盘仍是通用的。
 */
export function hoursFor<T extends Pick<ZiliaoHour, 'zhi'>>(hours: T[], jia: Jia): { hours: T[]; off: { zhi: string; who: string }[] } {
  const z: Zhu = zhuFor(jia) ?? {};
  const ZHI = '子丑寅卯辰巳午未申酉戌亥';
  const ppl = ([[z.gz, z.who?.[0]], [z.nv, z.who?.[1]]] as const).filter((p): p is readonly [string, string] => !!p[0] && !!p[1]);
  // 一个人时 gz、nv 是同一个人，名字只说一次
  const clash = (zhi: string) => [...new Set(ppl.filter(([gz]) => ZHI[(ZHI.indexOf(gz[1]) + 6) % 12] === zhi).map(([, who]) => who))];
  const off = hours.filter((h) => clash(h.zhi).length).map((h) => ({ zhi: h.zhi, who: clash(h.zhi).join('、') }));
  return { hours: hours.filter((h) => !clash(h.zhi).length), off };
}
