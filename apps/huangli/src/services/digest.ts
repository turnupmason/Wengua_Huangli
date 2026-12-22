/** 往后 35 天每天一句（server/digest.ts）：今日页「明天」一行、手机提醒、小组件共用。单独一份，网页不必带上 App 的插件代码。 */
import { EVENT_LIST, nowClock, RULESET_TAG, showLabel, type EventId } from '../domain/almanacShared';
import { mineDays, type DigestDay } from '../domain/digest';
import { apiBase, fetchOften, tzName } from './api';
import { loadStore, zhuFor } from './jia';
import { pickDefaults } from './pickArgs';

const DIGEST = 'huangli.digest.v1';
/** 往后 35 天每天一句；还够 28 天就用手机里存的，约一周取一次。 */
export async function digest(): Promise<DigestDay[]> {
  const today = nowClock().day;
  const tzn = tzName(today) ?? '';
  let left: DigestDay[] = [];
  try {
    const x = JSON.parse(localStorage.getItem(DIGEST) ?? 'null') as { tzn: string; rules: string; days: DigestDay[] } | null;
    left = x && x.tzn === tzn && x.rules === RULESET_TAG ? x.days.filter((d) => d.d >= today) : [];
    if (left[0]?.d === today && left.length >= 28) return left;
  } catch { /* 坏了就重取 */ }
  try {
    const r = await fetch(`${apiBase()}/api/almanac/digest?d=${today}${tzn ? `&tzn=${encodeURIComponent(tzn)}` : ''}`);
    if (!r.ok) throw new Error(`digest ${r.status}`);
    const { days } = (await r.json()) as { days: DigestDay[] };
    try { localStorage.setItem(DIGEST, JSON.stringify({ tzn, rules: RULESET_TAG, days })); } catch { /* 存不了下次再取 */ }
    return days;
  } catch (e) {
    if (left[0]?.d === today) return left; // 断网：手机里剩下的照用
    throw e;
  }
}

/** 提醒、小组件用的每天一句：填了「我家」的，宜的事按我家再筛一遍（和今日页常看同一个接口）；取不到就照通用的。 */
export async function myDigest(): Promise<DigestDay[]> {
  const days = await digest();
  const s = loadStore();
  const jia = s.sets[s.cur] ?? {};
  if (!zhuFor(jia)) return days;
  const today = nowClock().day;
  const ID = new Map(EVENT_LIST.map((e) => [showLabel(e.label), e.id]));
  const tier = new Map<string, string>();
  try {
    for (let i = 0; i < days.length; i += 8) {
      const part = days.slice(i, i + 8);
      // 接口一次最多 8 天 16 件；没选新人生肖的婚嫁没有结论，不问
      const items = [...new Set(part.flatMap((x) => x.yi))].flatMap((l) => { const e = ID.get(l); if (!e) return []; const a = pickDefaults(e, jia, today); return e === 'jiaqu' && !a.couple ? [] : [{ l, e: e as EventId, couple: a.couple, zhu: a.zhu }]; });
      for (let k0 = 0; k0 < items.length; k0 += 16) {
        const some = items.slice(k0, k0 + 16);
        const r = await fetchOften(part[0].d, part.length, some.map(({ e, couple, zhu }) => ({ e, couple, zhu })));
        for (const d of r.days) d.tiers.forEach((t, k) => tier.set(`${d.date}|${some[k].l}`, t.tier));
      }
    }
  } catch { return days; }
  return mineDays(days, (d, l) => { const t = tier.get(`${d}|${l}`); return t === undefined ? undefined : /吉/.test(t); });
}
