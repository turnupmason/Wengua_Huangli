// @vitest-environment jsdom
/** 同一天的首句、提醒、小组件说同一格、同一件小事（D-0044、N09-新2）：五种人各走 60 天，每天早上响过以后看首句。资料全是虚构的。 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { leafAnswer } from '../server/almanac';
import { digestOf } from '../server/digest';
import type { AlmanacLeafData } from '../src/domain/almanacShared';
import { plus } from '../src/domain/familyDays';
import { REST } from '../src/domain/homeSay';
import { todayLead } from '../src/domain/todayLead';
import { homeNow } from '../src/services/digest';
import { forMeDays } from '../src/services/forMe';
import { loadStore, meBirth } from '../src/services/jia';
import { clashOf, leadOn, readTalks } from '../src/services/talk';
import { DAYS, FROM, PEOPLE, phone, server } from './round13-M-walk';
import { syncRemind } from '../src/services/remind';
vi.mock('../src/services/platform', async (o) => ({ ...(await o<object>()), hasNativeBridge: () => true }));
vi.mock('../src/services/holidayRegion', async (o) => ({ ...(await o<object>()), holidayDefault: () => 'cn' }));
vi.mock('@capacitor/core', async (o) => ({ ...(await o<object>()), registerPlugin: () => ({ set: async (x: { json: string }) => { phone.widget = x.json; } }) }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }), getPending: async () => ({ notifications: phone.notices }), cancel: async () => { phone.notices = []; }, schedule: async (x: { notifications: typeof phone.notices }) => { phone.notices = [...x.notifications]; } } }));
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); server(); });

const HEAD = /(见面|办事|花钱|出门)(顺|缓一缓)：[^；。]*/;
describe.each(['没填生日', '上班的', '骑手', '坐月子', '开店的'])('%s', (who) => {
  it('60 天', async () => {
    localStorage.clear(); phone.notices = [];
    const p = who === '开店的' ? { jia: { single: true, birth: '1993-08-20' }, ls: { 'huangli.picked.v1': { kaiye: ['2026-12-01'] }, 'huangli.after.v1': { '开业|2026-12-01': 'ok' } } } : PEOPLE[who];
    if (p.jia) localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', ...p.jia }] }));
    for (const [k, v] of Object.entries(p.ls ?? {})) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
    localStorage.setItem('huangli.remind.v1', JSON.stringify({ daily: '08:00' }));
    let cells = 0, tips = 0, shop = 0;
    for (let i = 0; i < DAYS; i++) {
      const d = plus(FROM, i);
      vi.setSystemTime(new Date(`${d}T08:30`));
      const body = phone.notices.filter((x) => new Date(x.schedule.at).toISOString().slice(0, 10) === new Date(`${d}T08:00`).toISOString().slice(0, 10)).map((x) => x.body).join('');
      await syncRemind();
      const w = (JSON.parse(phone.widget) as { days: { d: string; t: string }[] }).days[0];
      const birth = meBirth(loadStore().sets[0] ?? {}), f = birth ? (await forMeDays(birth, d, 1))[0] : undefined;
      const leaf = leafAnswer(d) as AlmanacLeafData;
      if (leaf.festival === '除夕' || /^正月初[一二三]$/.test(leaf.lunarLabel)) continue;
      const talk = { lead: f && leadOn(f), tip: readTalks().find((x) => x.d === d)?.tip };
      const s = todayLead(leaf, leaf.yi, '今天', leaf.tiers, { home: homeNow(d), talk, me: who === '没填生日' ? undefined : clashOf(loadStore().sets[0] ?? {}, d)(digestOf(d, 1)[0]) || undefined }) ?? '';
      if (/^今天冲/.test(s)) { if (i) expect(body, `${d} ${s} ${body}`).toContain(/^今天冲[^，]+/.exec(s)![0]); continue; }
      const at = `${d}\n首句 ${s}\n提醒 ${body}\n小组件 ${w.t}`;
      const a = HEAD.exec(s)?.[0], b = HEAD.exec(body)?.[0];
      if (a || (b && !f?.chong)) { cells++; /* 一年一次「看看过年安排」并进来的那条，四格省了，宜的事还得是同一件 */ if (i && !b && /看过年安排/.test(body)) expect(s, at).toContain(/今天适合([^。；]+)/.exec(body)![1]); else if (i) expect(a, at).toBe(b); expect(w.t, at).toContain(a!.split('：')[0]); }
      if (who !== '坐月子') expect(s, at).not.toMatch(REST);
      const tip = /^今天(适合[^：；。]+)：/.exec(s)?.[1];
      if (tip && i && !/看过年安排/.test(body)) { tips++; expect(body, at).toContain(tip); }
      if (/店|货|账|客|招牌|排班|进价|帮手|评价|活动/.test(s)) shop++;
    }
    if (who === '没填生日' || who === '坐月子') expect(tips + cells).toBeGreaterThan(20); else expect(cells).toBeGreaterThan(20);
    if (who === '开店的') expect(shop).toBeGreaterThan(DAYS / 3);
  }, 120_000);
});
