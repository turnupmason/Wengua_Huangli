/**
 * 每天那条提醒的 60 天走法（D-0044）：真的接口、真的排法，手机那两个插件记在内存里。六种人、早上和晚上，中间隔几天重开一次 App。
 * 只有响过的才算说过；这里收的就是用户真会收到的那 60 条。资料全是虚构的。
 */
import { vi } from 'vitest';
import { handleAlmanacRequest, leafAnswer } from '../server/almanac';
import { feedAnswer } from '../server/ical';
import { plus } from '../src/domain/familyDays';
import { syncRemind } from '../src/services/remind';

export const FROM = '2026-12-23', DAYS = 60;
/** 第几天开 App：头几天常开，后来隔一两周。 */
const OPENS = [0, 1, 2, 4, 9, 13, 20, 27, 29, 41, 52, DAYS];
export interface Rung { at: string; title: string; body: string; hash: string }
export const phone = { notices: [] as { id: number; title: string; body: string; schedule: { at: Date }; extra: Record<string, unknown> }[], widget: '' };
export const PEOPLE: Record<string, { jia?: object; ls?: Record<string, unknown> }> = {
  没填生日: {},
  上班的: { jia: { single: true, birth: '1994-07-09' } },
  骑手: { jia: { single: true, birth: '1996-08-14' }, ls: { 'huangli.last.v1': 'chuxing' } },
  怀着的: { jia: { birth: '1993-03-02', nvBirth: '1995-05-21', self: '女', pregnant: true, kids: [{ name: '', birth: '2027-04-18' }] } },
  坐月子: { jia: { birth: '1993-03-02', nvBirth: '1995-05-21', self: '女', kids: [{ name: '小宝', birth: '2026-12-20' }] } },
  司机: { jia: { single: true, birth: '1988-11-05' }, ls: { 'huangli.picked.v1': { chuxing: ['2026-12-28', '2027-01-16', '2027-02-03'] }, 'huangli.picked.info.v1': { 'chuxing|2026-12-28': { n: '回老家' }, 'chuxing|2027-01-16': { n: '回老家' }, 'chuxing|2027-02-03': { n: '回老家' } } } },
};
const leaves = new Map<string, ReturnType<typeof leafAnswer>>();
const leafFor = (d: string) => { const x = leaves.get(d) ?? leafAnswer(d); leaves.set(d, x); return x; };
const kept = new Map<string, string>();
export function server() {
  vi.stubGlobal('fetch', async (u: string, init?: RequestInit) => {
    const url = new URL(String(u), 'http://x'), now = new Date(), key = `${url.href}|${String(init?.body ?? '')}`;
    if (!kept.has(key)) {
      const f = feedAnswer(url.pathname, url.searchParams, now, leafFor);
      const a = f ?? await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')), now }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => false, shareKey: 'k' });
      kept.set(key, typeof a.body === 'string' ? a.body : JSON.stringify(a.body));
    }
    return new Response(kept.get(key));
  });
}
const local = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
/** 走 60 天，收响过的。each：每次开完 App 看一眼（小组件、存下的）。 */
export async function walk(who: string, set: object, each?: (day: string) => void | Promise<void>): Promise<Rung[]> {
  localStorage.clear();
  phone.notices = [];
  const p = PEOPLE[who];
  if (p.jia) localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', ...p.jia }] }));
  for (const [k, v] of Object.entries(p.ls ?? {})) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  localStorage.setItem('huangli.remind.v1', JSON.stringify(set));
  const rang: Rung[] = [];
  let was = '';
  for (const n of OPENS) {
    const day = plus(FROM, n), now = `${day}T12:30`;
    rang.push(...phone.notices.map((x) => ({ at: local(x.schedule.at), title: x.title, body: x.body, hash: String(x.extra?.hash ?? '') })).filter((x) => x.at > was && x.at <= now).sort((a, b) => a.at.localeCompare(b.at)));
    was = now;
    vi.setSystemTime(new Date(now));
    await syncRemind();
    await each?.(day);
  }
  return rang;
}
