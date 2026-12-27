/** @vitest-environment jsdom
 * 会员、免费的整屏走一遍：打一句带时间的话，结论卡每一行、默认停的那天，都在他说的时间里；真没有的写明不在里头。 */
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { handleAlmanacRequest } from '../server/almanac';
import { askSpan, inSpan, splitOff } from '../src/domain/askSpan';
import { PickView } from '../src/ui/PickView';

const T = '2026-12-28';
const plain = (e: Element | null) => (e?.textContent ?? '').replace(/[\s\u200b\u2060]/g, '');
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); localStorage.clear(); });
const iso = (s: string) => [...s.matchAll(/(?:(\d{4})年)?(\d+)月(\d+)日/g)].map((m) => `${m[1] ?? (+m[2] === 12 ? 2026 : 2027)}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`);

it.each(['春分以后搬家', '避开春节去旅行', '初六或者十六开业', '尾数是8的日子开业', '双数日子搬家', '只有周二有空 去办提车', '立夏以后动土', '月底前搬家', '过完元宵再装修', '下午搬家 下个月'].flatMap((q) => [[q, true], [q, false]] as const))('%s（会员 %s）', async (q, member) => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${T}T02:00:00Z`)); localStorage.setItem('huangli.holiday', '');
  vi.stubGlobal('fetch', async (u: string, init?: RequestInit) => {
    const url = new URL(u, 'http://test');
    const res = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => member });
    return new Response(JSON.stringify(res.body), { status: res.status });
  });
  let at: { date?: string | null } = {};
  const c = render(<PickView initial={{ event: 'all', month: '2026-12', date: null, bride: '', groom: '' }} entitlement={member ? 'member' : 'free'} onRetryEntitlement={() => {}} onRoute={(r: { date?: string | null }) => { at = r; }} />).container;
  const box = c.querySelector<HTMLInputElement>('input[type=search]')!;
  fireEvent.change(box, { target: { value: q } });
  await waitFor(() => expect(c.querySelector('.alm-hit button')).not.toBeNull(), { timeout: 30000 });
  fireEvent.keyDown(box, { key: 'Enter' });
  await waitFor(() => { expect(c.querySelector('.pick-sum-row')).not.toBeNull(); expect(plain(c)).not.toMatch(/正在(为|找这个月|往后找|看)/); }, { timeout: 30000 });
  const span = askSpan(q, T), off = splitOff(q, T).off, ok = (d: string) => (!span || inSpan(span, d)) && (!off || off.ok(d));
  const rows = [...c.querySelectorAll('.pick-sum-row')].map(plain), days = rows.flatMap((r) => iso(r.replace(/介意的用.*/, '')));
  if (/你[问说]的[^。]*）没有(?:能|适合|特别)|都不在里头/.test([...c.querySelectorAll('.alm-teaser')].map(plain).join(''))) { expect(plain(c)).toMatch(/离得最近能办的是|往后一年也没有/); return; }
  expect(days.length).toBeGreaterThan(0);
  expect(days.filter((d) => !ok(d)), rows.join('\n')).toEqual([]);
  if (at.date && at.date > T) expect(ok(at.date), `停在 ${at.date}`).toBe(true);
}, 60000);
