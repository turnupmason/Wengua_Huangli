/** 往后 35 天每天一句（server/digest.ts）：今日页「明天」一行、手机提醒、小组件共用。单独一份，网页不必带上 App 的插件代码。 */
import { nowClock, RULESET_TAG } from '../domain/almanacShared';
import type { DigestDay } from '../domain/digest';
import { apiBase, tzName } from './api';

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
