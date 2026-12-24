// @vitest-environment jsdom
/**
 * 第二十九批二组：同一天、同一份资料，首句只有一个，不看前几天开没开过（N11g-1、N11g-7、N34g-7、N01g-4、N17g-10、N37g-5、N23g-4）。
 * 准的那一句＝那天早上 8 点、从没开过的手机打开看到的。天天开的、隔好多天才开的、前一晚看「明天」那行的，
 * 第一天就排好的提醒、存进手机日历的那一份、小组件里往后几天，逐日都得是它。资料全是虚构的。
 */
process.env.TZ = 'Asia/Shanghai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, waitFor } from '@testing-library/react';
import { plus } from '../src/domain/familyDays';
import { EVENT_LIST, showLabel } from '../src/domain/almanacShared';
import { nice, onDay } from '../src/domain/digest';
import { avoidLeft } from '../src/domain/drive';
import type { Talk } from '../src/domain/talk';
import type { Jia } from '../src/services/jia';
import { dailyIcs } from '../src/services/pickedIcs';
import { syncRemind } from '../src/services/remind';
import { shareSay } from '../src/services/talk';
import { useMyLeaf } from '../src/ui/common';
import { LeadSay } from '../src/ui/LeadSay';
import { FROM, phone, server } from './round13-M-walk';
vi.mock('../src/services/platform', async (o) => ({ ...(await o<object>()), hasNativeBridge: () => true }));
vi.mock('../src/services/holidayRegion', async (o) => ({ ...(await o<object>()), holidayDefault: () => 'cn' }));
vi.mock('@capacitor/core', async (o) => ({ ...(await o<object>()), registerPlugin: () => ({ set: async (x: { json: string }) => { phone.widget = x.json; } }) }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }), getPending: async () => ({ notifications: phone.notices }), cancel: async () => { phone.notices = []; }, schedule: async (o: { notifications: typeof phone.notices }) => { phone.notices = o.notifications; } } }));

type Who = { jia?: Partial<Jia>; ls?: Record<string, unknown> };
const ME = (birth: string): Partial<Jia> => ({ single: true, birth });
const WHO: Record<string, Who> = {
  只填过生日: { jia: ME('1991-05-06') },
  没填生日: {},
  有对象: { jia: ME('2005-11-08'), ls: { 'huangli.ta.v1': { name: '小桃', birth: '2005-03-12' } } },
  约小雅: { jia: ME('2001-08-14'), ls: { 'huangli.ta.v1': { name: '小雅', birth: '2002-11-05' }, 'huangli.picked.v1': { qiyue: ['2027-01-22'] } } },
  备孕的: { jia: ME('1997-08-12'), ls: { 'huangli.ta.v1': { name: '老公', birth: '1995-03-21' }, 'huangli.last.v1': { e: 'qiusi', d: '2026-12-23' } } },
  怀着的: { jia: { birth: '1993-03-02', nvBirth: '1995-05-21', self: '女', pregnant: true, kids: [{ name: '', birth: '2027-04-18' }] } },
  跑车的: { jia: ME('1988-11-05'), ls: { 'huangli.drive.v1': { on: true, far: true, wd: '25' } } },
  只带上跑长途的: { jia: ME('1992-08-12'), ls: { 'huangli.drive.v1': { far: true } } }, // r03g-1
  有店的: { jia: ME('1993-08-20'), ls: { 'huangli.picked.v1': { kaiye: ['2026-12-01'] }, 'huangli.after.v1': { '开业|2026-12-01': 'ok' } } },
  家里刚办过白事: { jia: ME('1996-08-17'), ls: { 'huangli.family.v1': [{ id: 'a', kind: 'ji', name: '外婆', m: 11, d: 11, from: '2026-12-19' }] } },
  在外面半个月: { jia: ME('1992-08-12'), ls: { 'huangli.picked.v1': { chuxing: ['2026-12-26', '2027-01-12'] }, 'huangli.picked.info.v1': { 'chuxing|2026-12-26': { n: '回老家' }, 'chuxing|2027-01-12': { n: '返程' } } } },
  没填生日又有忌日: { ls: { 'huangli.family.v1': [{ id: 'a', kind: 'ji', name: '外婆', m: 11, d: 11, from: '2026-12-19' }, { id: 'b', kind: 'birth', name: '妈妈', m: 12, d: 12 }] } },
};
const DAYS = 34;
const fill = (who: string) => {
  localStorage.clear();
  const p = WHO[who];
  if (p.jia) localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我', ...p.jia }] }));
  for (const [k, v] of Object.entries(p.ls ?? {})) localStorage.setItem(k, JSON.stringify(v));
  localStorage.setItem('huangli.remind.v1', JSON.stringify({ daily: '08:00', picked: true }));
};
/** 换一部手机：各留各的本机资料。 */
const keep = () => JSON.stringify(Object.entries(localStorage));
const swap = (s: string) => { localStorage.clear(); for (const [k, v] of JSON.parse(s) as [string, string][]) localStorage.setItem(k, v); };
/** 页面上那句：和撕页、「明天」那行、宿曜页同一个取法。share：这时点分享，开头那句。 */
type Mine = NonNullable<ReturnType<typeof useMyLeaf>>;
function Say({ d, on }: { d: string; on: (t: Talk, l: Mine) => void }) { const l = useMyLeaf(d); return l && <LeadSay leaf={{ ...l, tiers: l.all }} tiers={l.tiers} gone={l.gone} onSay={(t) => on(t, l)} />; }
const sayOf = async (d: string, at: string) => {
  vi.setSystemTime(new Date(at));
  let got: Talk & { share: string; good: (name: string) => boolean } | undefined;
  const r = render(<Say d={d} on={(t, l) => { got = { ...t, good: (name) => EVENT_LIST.some((e) => nice([showLabel(e.label)])[0] === name && /吉/.test(l.tiers?.[e.id] ?? '')), share: ((tiers) => shareSay({ ...l, tiers }, tiers))({ ...l.all, ...Object.fromEntries(l.gone.map((e) => [e, '平'])) } as Mine['tiers']) /* 和今日页「分享」同一份料 */, say: t.say.replace(/，挑 [\d–、]+ 点/, '') /* 当天理发几点去，是跟在后面补的 */ }; }} />);
  await waitFor(() => expect(got).toBeTruthy(), { timeout: 25_000, interval: 5 });
  r.unmount();
  return got!;
};
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); server(); location.hash = '#/today'; });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });

describe.each(Object.keys(WHO))('同一天只有一句：%s', (who) => {
  it(`${DAYS} 天：天天开、隔好多天才开、提醒、日历、小组件、前一晚的「明天」，逐日同一句`, async () => {
    fill(who); vi.setSystemTime(new Date(`${FROM}T07:30`)); phone.notices = []; phone.widget = '';
    await syncRemind();
    const rang = new Map(phone.notices.filter((x) => x.extra?.daily !== undefined).map((x) => [new Date(x.schedule.at.getTime() + 8 * 36e5).toISOString().slice(0, 10), x.body]));
    const cal = new Map((await dailyIcs(false)).map((x) => [x.date, `${x.title}。${x.note}`]));
    const wid = new Map((JSON.parse(phone.widget) as { days: { d: string; t: string }[] }).days.map((x) => [x.d, x.t]));
    fill(who); let daily = keep(), rare = keep();
    const bad: string[] = [], said: { d: string; xs: string[] }[] = [];
    let n = 0;
    for (let i = 0; i < DAYS; i++) {
      const d = plus(FROM, i), at = `${d}T08:00`;
      fill(who); const t = await sayOf(d, at), want = t.say;
      const not = (where: string, got: string) => { if (got !== want) bad.push(`${d} ${where}\n  新开 ${want}\n  ${where} ${got}`); };
      swap(daily); not('天天开', (await sayOf(d, at)).say);
      if (i) { not('前一晚', avoidLeft((await sayOf(d, `${plus(d, -1)}T21:30`)).say, 8) /* 早上 8 点看，过了的钟点不写 */); }
      daily = keep();
      if (i % 9 === 8) { swap(rare); not('隔 9 天开', (await sayOf(d, at)).say); rare = keep(); }
      const has = (where: string, body: string | undefined, head: string) => { if (body !== undefined) { n++; if (!avoidLeft(body, 8).includes(avoidLeft(head, 8))) bad.push(`${d} ${where}\n  新开 ${head}\n  ${where} ${body}`); } };
      has('提醒', rang.get(d), onDay(t.brief, '今天')); has('日历', cal.get(d)?.replace(/^/, '今天'), onDay(t.brief, '今天').replace(/^今天/, ''));
      if (wid.has(d) && !/^胎神在/.test(wid.get(d)!)) { n++; if (wid.get(d) !== t.t) bad.push(`${d} 小组件\n  新开 ${t.t}\n  小组件 ${wid.get(d)}`); }
      // 分享出去的不带他自己的四格和家里的事（怀孕、开店、忌日），别的人宜的、那件小事照样是首句这几件
      const yi = /^今天宜(.+)。$/.exec(t.share)?.[1]?.split('、') ?? [], hit = /冲(你|丈夫|妻子)/.test(want);
      if (!/怀着|有店|白事|忌日|在外面/.test(who) && !t.own && !hit && !t.mute && (yi.length ? !yi.every((v) => want.includes(v) || !t.good(v) /* 发给别人的照通用的，按他自己算不宜的首句不说 */) : !t.share.includes(t.tip!.t))) bad.push(`${d} 分享\n  新开 ${want}\n  分享 ${t.share}`);
      // 二十天里没有一模一样的一句（胎神在哪、家里的事是当天的数，不算）
      const xs = want.split('。').filter(Boolean).map((v) => v.replace(/^今天/, ''));
      for (const v of xs) { const again = said.find((y) => y.d > plus(d, -20) && y.xs.includes(v)); if (again && !t.own && !/^胎神在|跑长途/.test(v) /* 当天的数 */) bad.push(`${d} 重了 ${again.d}：${v}`); }
      said.push({ d, xs });
    }
    expect(bad, bad.join('\n')).toEqual([]);
    expect(n).toBeGreaterThan(40);
    if (process.env.OUT) (await import('node:fs')).appendFileSync(process.env.OUT, `\n==== ${who}\n${said.map((x) => `${x.d} ${x.xs.join('。')}`).join('\n')}\n`);
  }, 300_000);
});
