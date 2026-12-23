// @vitest-environment jsdom
/**
 * 第十四轮甲组总测试：同一个问题只有一个答案（D-0044）。十一种人各走 60 天，资料全是虚构的。
 * 逐天：首页今天那句（LeadSay）＝早上的提醒＝宿曜页＝小组件；首页「明天」那行＝昨晚的提醒；钟点＝时辰盘那一份去掉冲他的。
 * 抽几天把今日页真的画出来，对屏上的字：钟点、忌里没有考试看病、有吉的事就不写「诸事不宜」、推的哪天和「这一周」同一天。
 */
process.env.TZ = 'Asia/Shanghai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, waitFor } from '@testing-library/react';
import { leafAnswer } from '../server/almanac';
import { todayZiliao } from '../server/today-extra';
import type { AlmanacLeafData, EventId } from '../src/domain/almanacShared';
import { onDay } from '../src/domain/digest';
import { plus } from '../src/domain/familyDays';
import { shortSay, weekday } from '../src/domain/forMe';
import { duoSay } from '../src/domain/duo';
import { goodHours } from '../src/domain/goodHours';
import { holidayOf } from '../src/domain/holidays';
import { CHONG } from '../src/domain/ganzhi';
import { homeSay, homeTip, type Home } from '../src/domain/homeSay';
import { goodYi, jiShown, leafTags } from '../src/domain/plain';
import type { Talk } from '../src/domain/talk';
import { leadLine } from '../src/domain/todayLead';
import { homeNow, mineDay } from '../src/services/digest';
import { forMeDays } from '../src/services/forMe';
import { lineItems } from '../src/services/homeLine';
import { hoursFor } from '../src/services/hours';
import { meBirth, yearGz, type Jia } from '../src/services/jia';
import { syncRemind } from '../src/services/remind';
import { dayFacts } from '../src/services/shun';
import { meetOf } from '../src/services/meet';
import { cellCode } from '../src/domain/shun';
import { weekOfDays } from '../src/services/week';
import { useMyLeaf } from '../src/ui/common';
import { huangliSay } from '../src/ui/dianji/tools/SuyaoTool';
import { LeadSay } from '../src/ui/LeadSay';
import { TodayView } from '../src/ui/TodayView';
import { FROM, phone, server } from './round13-M-walk';
vi.mock('../src/services/platform', async (o) => ({ ...(await o<object>()), hasNativeBridge: () => true }));
vi.mock('../src/services/holidayRegion', async (o) => ({ ...(await o<object>()), holidayDefault: () => 'cn' }));
vi.mock('@capacitor/core', async (o) => ({ ...(await o<object>()), registerPlugin: () => ({ set: async (x: { json: string }) => { phone.widget = x.json; } }) }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }), getPending: async () => ({ notifications: phone.notices }), cancel: async () => { phone.notices = []; }, schedule: async (o: { notifications: typeof phone.notices }) => { phone.notices = o.notifications; } } }));

type Who = { jia?: Partial<Jia>; ls?: Record<string, unknown> };
const WHO: Record<string, Who> = {
  没填: {},
  属羊: { jia: { single: true, birth: '1991-05-06' } },
  属猴: { jia: { single: true, birth: '1992-09-10' } },
  属虎: { jia: { single: true, birth: '1998-04-12' } },
  属牛: { jia: { single: true, birth: '1997-06-18' } },
  孕妇: { jia: { birth: '1993-03-02', nvBirth: '1995-05-21', self: '女', pregnant: true, kids: [{ name: '', birth: '2027-04-18' }] } },
  坐月子: { jia: { birth: '1994-06-07', nvBirth: '1996-01-20', self: '女', kids: [{ name: '', birth: '2026-12-15' }] } },
  司机: { jia: { single: true, birth: '1988-11-05' }, ls: { 'huangli.drive.v1': { on: true } } },
  有对象: { jia: { single: true, birth: '1999-10-02' }, ls: { 'huangli.ta.v1': { name: '小雅', birth: '2000-03-15' } } },
  有店: { jia: { single: true, birth: '1993-08-20' }, ls: { 'huangli.picked.v1': { kaiye: ['2026-12-01'] }, 'huangli.after.v1': { '开业|2026-12-01': 'ok' } } },
  定了请客: { jia: { single: true, birth: '1996-08-14' }, ls: { 'huangli.picked.v1': { yanke: ['2027-01-02'] } } },
};
const DAYS = 60;
const set = (who: string, daily: string) => {
  localStorage.clear(); phone.notices = []; phone.widget = '';
  const p = WHO[who];
  if (p.jia) localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', ...p.jia }] }));
  for (const [k, v] of Object.entries(p.ls ?? {})) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  localStorage.setItem('huangli.remind.v1', JSON.stringify({ daily }));
};
const jiaOf = (who: string) => (WHO[who].jia ?? {}) as Jia;
const flat = (s: string) => s.replace(/[\s\u2060\u200b\u00a0]/g, '');
const T = (c: Element, s: string) => [...c.querySelectorAll(s)].map((x) => flat(x.textContent ?? '')).join('|');
const until = (f: () => void) => waitFor(f, { timeout: 25_000, interval: 5 });
/** 页面上那句：等级按我家合看好了，交给 LeadSay 挑（撕页、「明天」那行、宿曜页都是这么用的）。 */
function Say({ d, on }: { d: string; on: (t: Talk, l: AlmanacLeafData) => void }) {
  const l = useMyLeaf(d);
  return l && <LeadSay leaf={{ ...l, tiers: l.all }} tiers={l.tiers} onSay={(t) => on(t, l)} />;
}
const sayOf = async (d: string) => {
  let got: { t: Talk; l: AlmanacLeafData } | undefined;
  const r = render(<Say d={d} on={(t, l) => { got = { t, l }; }} />);
  await until(() => expect(got).toBeTruthy());
  r.unmount();
  return got!;
};
const goodOf = (who: string, d: string, h?: number) => { const hs = todayZiliao(d).hours; return goodHours(hs, new Set(hoursFor(hs, jiaOf(who)).off.map((o) => o.zhi)), h); };
/** 不走 App 那份：本人生年地支对过去的那个时辰。 */
const clashHour = (who: string) => { const b = meBirth(jiaOf(who)); return b ? CHONG(yearGz(b)![1]) : ''; /* 立春前生的算上一年 */ };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] }); server();
  location.hash = '#/today';
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });

describe.each(Object.keys(WHO).flatMap((w, i) => (i % 3 ? [[w, '21:00']] : [[w, '21:00'], [w, '08:00']])))('%s，每天 %s 说一声', (who, daily) => {
  it('60 天：首页、提醒、小组件、宿曜页同一句，钟点同一份', async () => {
    set(who, daily);
    const night = daily > '18:00', bad = clashHour(who);
    let bodies = 0, hours = 0;
    for (let i = 0; i < DAYS; i++) {
      const d = plus(FROM, i);
      vi.setSystemTime(new Date(`${d}T09:30`));
      const rang = phone.notices.filter((x) => x.schedule.at.getTime() <= Date.now() && x.schedule.at.getTime() > Date.now() - 864e5 && x.extra?.daily !== undefined || /农历|小雅/.test(flat(x.title)) && x.schedule.at.getTime() <= Date.now() && x.schedule.at.getTime() > Date.now() - 864e5).map((x) => x.body).join('');
      const { t, l } = await sayOf(d);
      const line = leadLine(t, l, goodYi(l.yi, l.tiers), l.tiers, '今天', { home: homeNow(d) });
      const at = `${d} ${who}\n首页 ${line}\n提醒 ${rang}`;
      expect(line, at).toContain(t.say);
      expect(line, at).not.toMatch(/诸事不宜|undefined/);
      expect(huangliSay(t, l, '今天', [], homeNow(d)), at).toContain(t.say);
      const g = goodOf(who, d), h = t.mute ? '' : g.h;
      if (bad) expect(g.good.map((x) => x.zhi), at).not.toContain(bad);
      if (rang && i) {
        bodies++;
        expect(rang, at).toContain(onDay(t.brief, night ? '明天' : '今天'));
        const said = /平常办事好时辰 ([^。]+)。/.exec(rang)?.[1] ?? '';
        if (said) { hours++; expect(said, at).toBe(night ? h : goodOf(who, d, 8).h); }
      }
      await syncRemind();
      const w = (JSON.parse(phone.widget) as { days: { d: string; t: string; h: string }[] }).days;
      expect(w[0].d).toBe(d);
      if (!/^胎神在/.test(w[0].t)) expect(w[0].t, at).toBe(t.t);
      expect(w[0].h, at).toBe(h);
      // 「明天」那行：和小组件明天那格、今晚要响的那条同一句
      const tm = await sayOf(plus(d, 1));
      if (!/^胎神在/.test(w[1].t)) expect(w[1].t, `${at}\n明天 ${tm.t.say}`).toBe(tm.t.t);
      expect(w[1].h, at).toBe(tm.t.mute ? '' : goodOf(who, plus(d, 1)).h);
    }
    expect(bodies).toBeGreaterThan(40);
    expect(hours).toBeGreaterThan(15);
  }, 400_000);
});

describe.each(Object.keys(WHO).map((w, i) => [w, i] as const))('今日页画出来：%s', (who, n) => {
  it('钟点、忌栏、推的哪天和提醒、时辰盘、这一周对得上', async () => {
    set(who, '21:00');
    let seen = 0;
    localStorage.setItem('huangli.often', JSON.stringify(['titou', 'yanke', 'chuxing', 'qiyue', 'banjia']));
    for (let i = n; i < DAYS; i += 10) {
      const d = plus(FROM, i);
      vi.setSystemTime(new Date(`${d}T09:30`));
      const { t } = await sayOf(d);
      const r = render(<TodayView date={d} onDate={() => {}} onPick={() => {}} />), c = r.container;
      const last = flat(t.say).split('。').filter(Boolean).pop()!;
      await until(() => { expect(T(c, '.leaf-sum')).toContain(last); expect(T(c, '.leaf-hours')).not.toBe(''); expect(T(c, '.zl-sum')).not.toBe(''); });
      const at = `${d} ${who} ${T(c, '.leaf-sum')} ${T(c, '.leaf-hours')}`;
      const g = goodOf(who, d, 9);
      const own = /挑钟点|别忘了去|的日子/.test(T(c, '.leaf-hours') + t.t);
      if (!t.mute && !own && g.h && !g.jh) expect(T(c, '.leaf-hours'), at).toContain(flat(g.h).replace('点', ''));
      for (const x of g.good) expect(T(c, '.zl-sum'), at).toContain(x.zhi);
      expect(T(c, '.leaf-yiji .is-ji li'), at).not.toMatch(/考试|看病|求医/);
      const tiers = leafAnswer(d).tiers ?? {};
      if ((['titou', 'yanke', 'chuxing', 'qiyue', 'banjia'] as EventId[]).some((e) => /吉/.test(tiers[e] ?? ''))) expect(T(c, '.leaf-tags') + T(c, '.leaf-sum') + T(c, '.leaf-yiji'), at).not.toContain('诸事不宜');
      // 常看那几格推的哪天，「这一周」也列着；约人两页同一天
      const w = await weekOfDays(d, jiaOf(who)), cells = T(c, 'button.is-often'), end = plus(w.from, 7);
      for (const [name, e] of [['理发', 'titou'], ['出远门', 'chuxing'], ['签约', 'qiyue']] as const) {
        const m = new RegExp(`${name}(?:(\\d+)月)?(\\d+)日[上次]吉`).exec(cells), days = w.things.find((x) => x.event === e)?.days.map((x) => x.date);
        const day = m && Array.from({ length: 40 }, (_, k) => plus(d, k)).find((x) => Number(x.slice(8)) === Number(m[2]) && (!m[1] || Number(x.slice(5, 7)) === Number(m[1])));
        if (day && day < end && days) { seen++; expect(days, `${at}\n常看 ${cells}`).toContain(day); }
      }
      expect(w.rows.filter((x) => x.date !== d).map((x) => x.say).join(), at).not.toContain('今天'); // 说别的日子，不写「今天」
      expect(T(c, '.leaf-ahead button:first-child'), at).not.toMatch(/明天.*今天/);
      if (meBirth(jiaOf(who))) await waitFor(() => expect(T(c, '.fm-ahead')).toContain('往后几天'), { timeout: 1500 }).catch(() => {}); // 有的天没有这一行
      const meet = /约(?:人|小雅)[^，]*?挑(明天|下?周.)/.exec(T(c, '.fm-ahead'))?.[1];
      if (meet) { const first = w.things.find((x) => x.event === 'yanke')!.days.map((x) => x.date).find((x) => x > d); if (first && first < end) { seen++; expect(weekday(first, d), at).toBe(meet); } }
      r.unmount();
    }
    expect(seen).toBeGreaterThan(0);
  }, 400_000);
});

describe('甲组各条，一条一句', () => {
  const home = (o: object) => ({ days: [], ...o }) as Home;
  it('夫妻一套、拿手机的是妻子：四格、今天和 TA、顺不顺、约人、这一周都是她', async () => {
    localStorage.clear();
    const jia = { birth: '1991-05-06', nvBirth: '1993-08-20', self: '女' } as Jia, ta = { name: '小雅', birth: '2000-03-15' };
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', ...jia }] }));
    localStorage.setItem('huangli.ta.v1', JSON.stringify(ta));
    // 挑两人四格不一样的四天
    const [w0, h0] = await Promise.all([jia.nvBirth!, jia.birth!].map((b) => forMeDays(b, FROM, 32, jia)));
    const days = w0.filter((x, i) => cellCode(x.items) !== '0000' /* 四件全缓的另有一句 */ && cellCode(x.items) !== cellCode(h0[i].items)).filter((_, i) => i % 5 === 0).map((x) => x.date).slice(0, 4);
    expect(days.length).toBeGreaterThan(2);
    for (const d of days) {
      vi.setSystemTime(new Date(`${d}T09:30`));
      const [her, hers] = [await forMeDays(jia.nvBirth!, d, 8, jia), (await forMeDays(ta.birth, d, 1, {}))[0]];
      const duo = duoSay(her[0], hers, ta.name, '今天');
      const r = render(<TodayView date={d} onDate={() => {}} onPick={() => {}} />), c = r.container;
      await until(() => { expect(T(c, '.leaf-foryou')).toContain(flat(her[0].items[0].word)); expect(T(c, '.ta-line')).toContain(flat(duo)); });
      for (const x of her[0].items) expect(T(c, '.leaf-foryou'), d).toContain(flat(shortSay(x.say)));
      expect((await dayFacts(d)).f, d).toBe(cellCode(her[0].items));
      const w = await weekOfDays(d, jia), meet = w.things.find((x) => x.event === 'yanke')!;
      const from = w.from, want = (await meetOf(her)).days.filter((x) => x >= from && x < plus(d, 7));
      expect(meet.days.map((x) => x.date), d).toEqual(want);
      r.unmount();
    }
  }, 120_000);
  it('甲 4：元旦、春节当天才叫节名，后几天写「假期」', () => {
    expect(['2027-01-01', '2027-01-02', '2027-02-06', '2027-02-08'].map((d) => holidayOf(d, 'cn')?.name)).toEqual(['元旦', '元旦假期', '春节', '春节假期']);
  });
  it('甲 5：手术、婚礼排在过节、快到的小事前面', () => {
    localStorage.clear();
    localStorage.setItem('huangli.picked.v1', JSON.stringify({ jiaqu: ['2027-05-02'], anchuang: ['2027-04-20'] }));
    const xs = lineItems('2027-01-12', [{ name: '腊八', date: '2027-01-15', show: '2027-01-12', hash: '#/today', fest: true }]);
    expect(xs[0].event).toBe('jiaqu');
    expect(xs[xs.length - 1].name).toBe('腊八');
  });
  it('甲 10：首句说大事另挑的，绿牌不写「吉利」「容易办成」', () => {
    expect(leafTags({ huangHei: '黄道', jianchu: '成', yi: ['理发剃头'], ji: [] }, true).map((x) => x.text).join()).toBe('黄道日、成日');
  });
  it('甲 3、11、14：60 天，忌里没有考试、看病、求子；初一十五、尾牙、送灶、除夕没有祭祀拜神', () => {
    let bai = 0;
    for (let i = 0; i < DAYS; i++) {
      const f = leafAnswer(plus(FROM, i)) as AlmanacLeafData, ji = jiShown(f).join();
      expect(ji, f.date).not.toMatch(/考试|求医|求子/);
      if (/(初一|十五)$|^腊月(十六|廿三|廿四)$/.test(f.lunarLabel) || f.festival === '除夕') { bai++; expect(ji, f.date).not.toContain('祭祀拜神'); }
    }
    expect(bai).toBeGreaterThan(5);
  });
  it('甲 16：开工装修的，两个月后才推搬家，和常看那格同一天（N24-7）', async () => {
    localStorage.clear(); vi.setSystemTime(new Date('2026-12-29T10:00'));
    for (const [k, v] of Object.entries({ 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', single: true, birth: '1990-02-10' }] }, 'huangli.last.v1': { e: 'banjia', d: '2026-12-28' }, 'huangli.picked.v1': { zhuangxiu: ['2026-12-28'] }, 'huangli.often': ['banjia', 'titou'] })) localStorage.setItem(k, JSON.stringify(v));
    const c = render(<TodayView date="2026-12-29" onDate={() => {}} onPick={() => {}} />).container;
    await until(() => expect(T(c, '.leaf-ahead')).toMatch(/接着看搬家，按装修两个月算：\D*3月\d+日/));
    const day = /搬家(3月\d+日)/.exec(T(c, 'button.is-often'))?.[1];
    expect(day).toBeTruthy();
    expect(T(c, '.leaf-ahead')).toContain(day);
  }, 60_000);
  it('甲 12：老厂定了年后开工，不叫他想店名、看人流', () => {
    const said = Array.from({ length: 30 }, (_, i) => homeTip(home({ again: '2027-02-15' }), plus('2027-01-05', i), '成', { d: '', t: '', s: '' })).map((x) => x.t + x.s).join();
    expect(said).toMatch(/工人|红包/);
    expect(said).not.toMatch(/店名|人流|招牌/);
  });
  it('辞职那天说辞职的话，不叫人看要带的', () => {
    const h = home({ days: [{ name: '辞职', date: '2027-01-12', event: 'shangren' }] });
    expect(homeSay(h, '2027-01-12', '今天')!.s).toBe('今天是辞职的日子，交接写清楚，好好说');
    expect(homeSay(h, '2027-01-11', '今天')!.s).toBe('明天辞职，想好怎么说，别熬夜');
  });
  it('N15-5：选过廿三送灶的，廿四不再说小年；没选的两天写清南北', () => {
    const say = (d: string, zao?: '23' | '24') => mineDay(leafAnswer(d) as AlmanacLeafData, undefined, home({ zao })).e ?? '';
    expect([say('2027-01-30'), say('2027-01-31')]).toEqual([expect.stringContaining('北方小年'), expect.stringContaining('南方小年')]);
    expect([say('2027-01-30', '23'), say('2027-01-31', '23')]).toEqual([expect.stringContaining('小年'), '']);
    expect([say('2027-01-30', '24'), say('2027-01-31', '24')]).toEqual(['', expect.stringContaining('小年')]);
  });
});
