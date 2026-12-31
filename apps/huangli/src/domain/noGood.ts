/**
 * 这个月没有好日子时说一句为什么、哪天相对好一点（D-0039 第 6、7 条：坏消息的原因免费）。只数服务器已定好的等级和理由，不另判。
 */
import { chongWang, compareZonghe, isGood, tierOf, tuiYiBu, type AlmanacJudgedData } from './almanacShared';
import { jiaMove, mildHun, MONTH_OFF, plainZonghe } from './plain';

const bads = (d: Pick<AlmanacJudgedData, 'zonghe'>) => (d.zonghe ? plainZonghe(d.zonghe).bad.map(mildHun).filter((x) => !x.startsWith('排序参考') && !/黑道日/.test(x)) : []);
/** 几天里最多见的两条不利，多的在前，只写名目。 */
export function badNames(ds: Pick<AlmanacJudgedData, 'zonghe'>[]): string[] {
  const m = new Map<string, number>();
  for (const d of ds) {
    const k = (bads(d)[0] ?? '').replace(/（[^）]*）/g, '').replace(/，.*$/, '').replace(/^这天的?(是|逢)?/, '').replace(/^老通书说这天逢/, '');
    if (k) m.set(k, (m.get(k) ?? 0) + 1);
  }
  return [...m].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => k);
}
/** 「余下的 10 天里，4 天古书写明「诸事不宜」，2 天和填的生日、朝向不合，其余的也各有不利」。ds 只放不算好日子的那几天；filled：他填了哪样，只说那样（盲审四 v09m-6）。 */
export function noneWhy(ds: AlmanacJudgedData[], filled = '生日、朝向'): string {
  if (!ds.length) return '';
  const years = [...new Set(ds.map((d) => Number(d.date.slice(0, 4)) - (d.date.slice(5) < '02-04' ? 1 : 0)))].join('年、'); // 写明哪一年：12 月里看明年三月，说「今年」就错了（盲审七 y53f-M）
  // 第十一轮 r19-1：坐向整年犯的忌，天天都有，先说这条
  const shan = ds.map((d) => (d.zonghe?.xz?.veto ?? []).flatMap((v) => /^房子坐向（\S+山）今年(?:逢|犯)?坐?([^（；，]+)/.exec(v)?.[1] ?? []));
  if (shan.every((x) => x.length)) return `${ds[0].zonghe?.xz?.cls === '葬事' ? '坟' : '房子'}的坐向${years}年犯了整年的忌，叫${[...new Set(shan.flat())].map((x) => `「${x}」`).join('')}，每天都算不好`;
  // 做寿材、修生基按那位的出生年整年不宜的：头一句说整年，不叫人一个月一个月往后翻（盲审五 w11m-9）
  if (ds.every((d) => (d.zonghe?.xz?.veto ?? []).some((v) => /^(寿命建破魁罡|上马杀)年（/.test(v)))) return `按填的出生年，老书说${years}年整年不宜做这件事，所以每天都算不好`;
  const none = ds.filter((d) => bads(d).some((x) => x.includes('诸事不宜')));
  const jia = ds.filter((d) => !none.includes(d) && jiaMove(d) < 0);
  // 婚嫁按新娘生肖查的行嫁月：整月一样的那一条最该先说
  const month = badNames(ds).includes(MONTH_OFF);
  const rest = ds.length - none.length - jia.length;
  const parts = [none.length ? `${none.length} 天古书写明「诸事不宜」` : '', jia.length ? `${jia.length} 天和填的${filled}不合` : ''].filter(Boolean);
  return `${month ? `${MONTH_OFF}；` : ''}${parts.length && ds.length === 1 ? parts[0] /* 不写「1 天里，1 天……」（盲审六 x24m-20） */ : parts.length ? `${ds.length} 天里，${parts.join('，')}${rest ? (rest === 1 ? '，另 1 天也不利' : '，其余的也各有不利') : ''}` : ds.length === 1 ? '只剩一天了，也不宜' : '每天都各有不利'}`;
}
/** 冲本人生肖的那天：同样不好的里头，别拿它当「比别的好些」（N18-J）。 */
const chongMe = (d: Pick<AlmanacJudgedData, 'zonghe'>) => [...(d.zonghe?.xz?.minor ?? []), ...(d.zonghe?.xz?.veto ?? [])].some((x) => /^日支\S冲(事主|女主人)本命|日冲本命/.test(x));
/** 都不宜的几天里相对好一点的一天；丧事先看退一步能用的（同会员页）。 */
export const leastDay = <T extends AlmanacJudgedData>(ds: T[]): T | undefined =>
  (ds.some((d) => d.zonghe?.xz?.cls === '葬事') ? tuiYiBu(ds, true)[0] : undefined) ?? ds.filter((d) => !isGood(d)).sort((a, b) => Number(chongWang(a)) - Number(chongWang(b)) || Number(tierOf(a) === '大凶') - Number(tierOf(b) === '大凶') || Number(chongMe(a)) - Number(chongMe(b)) || compareZonghe(a, b))[0];
