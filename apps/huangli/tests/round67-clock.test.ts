// @vitest-environment jsdom
/** 同一件事同一天，今日、选日子、这一周、过年安排、提醒、手机日历给的钟点都一样，我家每个人都算进去。资料全是虚构的。 */
process.env.TZ = 'Asia/Shanghai';
import { createElement } from 'react';
import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { handleAlmanacRequest } from '../server/almanac';
import { feedAnswer } from '../server/ical';
import type { EventId } from '../src/domain/almanacShared';
import { fixedDay } from '../src/domain/calendarShare';
import { hourPlan, hourUse } from '../src/domain/decisive';
import { calTimes } from '../src/domain/calTimes';
import { plus } from '../src/domain/familyDays';
import { goodHours } from '../src/domain/goodHours';
import { hoursFor } from '../src/services/hours';
import { fetchBasis, fetchHour, fetchZiliao } from '../src/services/api';
import { digest } from '../src/services/digest';
import { dayHours, hourSay, pickedPlan } from '../src/services/homePlan';
import type { Jia } from '../src/services/jia';
import { pickDefaults } from '../src/services/pickArgs';
import { pickedIcs } from '../src/services/pickedIcs';
import { weekOfDays } from '../src/services/week';
import { zhiRange } from '../src/domain/hourSay';
import SearchMore from '../src/ui/SearchMore';

const NOW = '2026-12-24', JIA: Record<string, Jia> = {
  丈夫为主: { birth: '1994-06-15', nvBirth: '1996-03-03', shan: '子', head: '丈夫' },
  立春前生: { birth: '1990-02-04', nvBirth: '1992-02-29', shan: '子', head: '丈夫', kids: [{ name: '大宝', birth: '2020-06-01', sex: '男' }] },
  妻子为主: { birth: '1988-11-05', nvBirth: '1991-05-06', shan: '午', head: '妻子' },
  一个人: { birth: '1997-06-18', single: true },
} as Record<string, Jia>;
afterEach(cleanup);
beforeEach(() => {
  localStorage.clear(); vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${NOW}T06:00:00+08:00`));
  vi.stubGlobal('fetch', async (u: string, init?: RequestInit) => {
    const url = new URL(u, 'http://test'), res = feedAnswer(url.pathname, url.searchParams, new Date()) ?? await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
    return new Response(typeof res.body === 'string' ? res.body : JSON.stringify(res.body), { status: res.status });
  });
});
const home = (j: Jia) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', ...j }] }));
const span = (s = '') => /\d+–\d+/.exec(s)?.[0] ?? '';

it.each(Object.entries(JIA))('平常办事：%s，今日、提醒、过年安排、这一周同一个钟点', async (_, j) => {
  home(j);
  const days = Array.from({ length: 34 }, (_, i) => plus(NOW, i)), notes = new Map((await digest()).map((x) => [x.d, x.h ?? ''])), nian = await dayHours(days), bad: string[] = [];
  for (const d of days) {
    const z = (await fetchZiliao(d)).hours, off = new Set(hoursFor(z, j).off.map((o) => o.zhi)), h = goodHours(z, off).h;
    if (notes.get(d) !== h || (nian[d] ?? '') !== h) bad.push(`${d} 今日 ${h}｜提醒 ${notes.get(d)}｜过年 ${nian[d]}`);
  }
  for (const r of (await weekOfDays(NOW, j)).rows) if (r.hour && r.hour !== notes.get(r.date)) bad.push(`${r.date} 这一周 ${r.hour}｜${notes.get(r.date)}`);
  // 远的（除夕、初五）也是同一份
  for (const d of ['2027-02-05', '2027-02-10']) { const z = (await fetchZiliao(d)).hours, h = goodHours(z, new Set(hoursFor(z, j).off.map((o) => o.zhi))).h; if ((await dayHours([d]))[d] !== h) bad.push(d); }
  expect(bad).toEqual([]);
}, 120_000);

it.each(Object.entries(JIA))('定好的事：%s，选日子、今日、这一周、提醒、手机日历同一个钟点', async (_, j) => {
  home(j);
  const bad: string[] = [];
  for (const event of ['banjia', 'titou', 'qiyue', 'kaiye', 'chuxing', 'zhuangxiu', 'jisi'] as EventId[]) for (let i = 1; i < 40; i += 3) {
    const date = plus(NOW, i), a = pickDefaults(event, j, NOW), b = await fetchBasis(date, event, a.couple, a.zhu), name = event;
    localStorage.setItem('huangli.picked.v1', JSON.stringify({ [event]: [date] }));
    const pick = hourUse(event, b.judged, b.hours!, a.couple), srv = await fetchHour(date, { e: event, couple: a.couple, zhu: a.zhu }), mine = await hourSay({ event, name, date });
    const { ban, win } = hourPlan(event, b.judged?.cautions, b.hours, a.couple), cal = calTimes(date, b.hours, ban, win, event, !!fixedDay(b.judged!.cautions)), [ics] = await pickedIcs([{ name, date, event, hash: '' } as never], j);
    const plan = (await pickedPlan(NOW)).find((x) => x.date === date)?.hour ?? '';
    if (!pick.t) { if (ics.at) bad.push(`${event} ${date} 选日子没推钟点，日历记在 ${ics.at}`); continue; }
    const fix = fixedDay(b.judged!.cautions); // 照习俗定的日子：几段都说，从早到晚
    const said = [fix ? srv : pick.say, srv, mine, plan].map(span), at = ics.at ? `${ics.at[0]}–${ics.at[1]}` : '';
    if (new Set(said).size > 1 || (at && at !== said[0]) || cal.hours !== ics.hours) bad.push(`${event} ${date} 选日子 ${said[0]}｜服务器 ${said[1]}｜今日 ${said[2]}｜提醒 ${said[3]}｜日历 ${at}（${ics.hours}）`);
  }
  expect(bad).toEqual([]);
}, 120_000);

it('搜「明天洗车几点好」这种小事，给的钟点也去掉冲家里人的', async () => {
  const j = JIA.丈夫为主; home(j);
  for (let i = 1; i < 14; i++) {
    const d = plus(NOW, i), g = goodHours((await fetchZiliao(d)).hours, new Set(hoursFor((await fetchZiliao(d)).hours, j).off.map((o) => o.zhi))).good.map((x) => zhiRange(x.zhi));
    const { container, unmount } = render(createElement(SearchMore, { days: [d], say: '那天', hour: true }));
    await waitFor(() => expect(container.textContent).toContain('点'));
    expect(container.textContent!.replace(/\s/g, '')).toContain(g.length ? `钟点挑${g.join('、')}。`.replace(/\s/g, '') : '看你方便');
    unmount();
  }
}, 60_000);
