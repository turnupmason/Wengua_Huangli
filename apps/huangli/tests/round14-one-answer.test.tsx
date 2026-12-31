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
import { digestOf } from '../server/digest';
import { todayZiliao } from '../server/today-extra';
import { EVENT_LIST, showLabel, type AlmanacLeafData, type EventId } from '../src/domain/almanacShared';
import { avoidSay } from '../src/domain/drive';
import { plus } from '../src/domain/familyDays';
import { shortSay, weekday } from '../src/domain/forMe';
import { duoSay } from '../src/domain/duo';
import { goodHours, leftSay } from '../src/domain/goodHours';
import { holidayOf } from '../src/domain/holidays';
import { CHONG } from '../src/domain/ganzhi';
import { dueOn, homeSay, homeTip, type Home } from '../src/domain/homeSay';
import { goodYi, jiShown, leafTags } from '../src/domain/plain';
import type { Talk } from '../src/domain/talk';
import { leadLine } from '../src/domain/todayLead';
import { homeNow, mineDay, mineHours } from '../src/services/digest';
import { forMeDays } from '../src/services/forMe';
import { hourSay } from '../src/services/homePlan';
import { lineItems, lineOf } from '../src/services/homeLine';
import { hoursFor } from '../src/services/hours';
import { meBirth, yearGz, type Jia } from '../src/services/jia';
import { syncRemind } from '../src/services/remind';
import { HOURS_SAID } from '../src/domain/remind';
import { dayFacts } from '../src/services/shun';
import { meetOf } from '../src/services/meet';
import { cellCode } from '../src/domain/shun';
import { weekOfDays } from '../src/services/week';
import { useMyLeaf } from '../src/ui/common';
import { huangliSay } from '../src/ui/dianji/tools/SuyaoLeaf';
import { LeadSay } from '../src/ui/LeadSay';
import { TodayView } from '../src/ui/TodayView';
import { rungSame } from './lead-help';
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
  司机: { jia: { single: true, birth: '1988-11-05' }, ls: { 'huangli.drive.v1': { on: true, far: true } } }, // r03h-2：常跑车没选周几的，头一句不变；天天说的是开了「带上避开几点」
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
/** 小号小组件两行放十八个字，放不下的只留冒号前那半（N37g-5）。 */
const wide = (s: string) => (s.length > 18 ? s.split('：')[0] : s);
/** 小组件那行钟点：天天开车的写跑长途避开几点（r03 要什么），别人写平常办事几点好；过年、坐月子的都不写。 */
const deskHour = (who: string, d: string, mute: boolean | undefined, h: string) => (mute ? '' : who === '司机' ? avoidSay(mineHours(digestOf(d, 1)[0]).go?.out ?? '').slice(5) : h);
const flat = (s: string) => s.replace(/[\s\u2060\u200b\u00a0]/g, '');
const T = (c: Element, s: string) => [...c.querySelectorAll(s)].map((x) => flat(x.textContent ?? '')).join('|');
const until = (f: () => void) => waitFor(f, { timeout: 25_000, interval: 5 });
/** 四格里有这一格的话：首句已经引了它的，格子里是备的那一句（N03f-3）。 */
const cellOn = (c: Element, x: { say: string; alt?: string }) => [x.say, x.alt ?? x.say].some((s) => T(c, '.leaf-foryou').includes(flat(shortSay(s))));
type Mine = NonNullable<ReturnType<typeof useMyLeaf>>;
/** 页面上那句：等级按我家合看好了，交给 LeadSay 挑（撕页、「明天」那行、宿曜页都是这么用的）。 */
function Say({ d, on }: { d: string; on: (t: Talk, l: Mine) => void }) {
  const l = useMyLeaf(d);
  return l && <LeadSay leaf={{ ...l, tiers: l.all }} tiers={l.tiers} gone={l.gone} onSay={(t) => on(t, l)} />;
}
const sayOf = async (d: string) => {
  let got: { t: Talk; l: Mine } | undefined;
  const r = render(<Say d={d} on={(t, l) => { got = { t, l }; }} />);
  await until(() => expect(got).toBeTruthy());
  r.unmount();
  return got!;
};
const goodOf = (who: string, d: string, h?: number) => { const hs = todayZiliao(d).hours; return goodHours(hs, new Set(hoursFor(hs, jiaOf(who)).off.map((o) => o.zhi)), h); };
/** 好钟点还没过时那一句（响的时候）：拨到当天零点半再问一次。 */
const sayEarly = async (d: string) => { const now = Date.now(); vi.setSystemTime(new Date(`${d}T00:30`)); const x = await sayOf(d); vi.setSystemTime(now); return x; };
/** 不走 App 那份：本人生年地支对过去的那个时辰。 */
const clashHour = (who: string) => { const b = meBirth(jiaOf(who)); return b ? CHONG(yearGz(b)![1]) : ''; /* 立春前生的算上一年 */ };

/** 第十五轮 A1：句子里点了名的事，按本人算的等级对得上：叫他办的不是凶，叫他另挑的是凶。理发另有「白天没有能用的时辰」一条，只查不和「宜理发」撞。 */
const NAME = new Map(EVENT_LIST.map((e) => [showLabel(e.label), e.id]));
const named = (say: string, tiers: AlmanacLeafData['tiers'], at: string) => {
  for (const [, xs] of flat(say).matchAll(/宜([^。；，：]+)/g)) for (const x of xs.split('、')) { const e = NAME.get(x); if (e) expect(tiers?.[e] ?? '', `${at}\n点名宜 ${x}`).not.toMatch(/凶/); }
  for (const [, xs] of flat(say).matchAll(/([^。；，：]+)另挑日子/g)) for (const x of xs.split('、')) { const e = NAME.get(x); if (e && x !== '理发') expect(tiers?.[e] ?? '凶', `${at}\n点名另挑 ${x}`).toMatch(/凶/); }
};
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
      named(huangliSay(l, homeNow(d)).replace(/等?能办/, '').replace('办事以黄历为准：', '宜'), l.tiers, at); // 宿曜页只说大事能不能办，等级还是这一份（第四十五批）
      named(line, l.tiers, at); if (rang) named(rang, l.tiers, at);
      const g = goodOf(who, d), h = t.mute ? '' : g.h;
      if (bad) expect(g.good.map((x) => x.zhi), at).not.toContain(bad);
      if (rang && i) {
        bodies++;
        // 十七轮 N36-A：理发的好钟点过了，首页不再叫人今天去；提醒响的时候还没过，和那时的首页比
        // 30 天重走第十一批 r35h-1：一条四十五个字，头一句可以只说到冒号；有那个问题的晚上只说两句
        expect(rungSame(rang, (l.gone.length ? await sayEarly(d) : { t }).t, night ? '明天' : '今天'), at).toBe(true);
        const said = HOURS_SAID.exec(rang)?.[1] ?? '';
        if (said) { hours++; expect(said, at).toBe(night ? h : goodOf(who, d, 8).h); }
      }
      await syncRemind();
      const w = (JSON.parse(phone.widget) as { days: { d: string; t: string; h: string }[] }).days;
      expect(w[0].d).toBe(d);
      if (!/^胎神在/.test(w[0].t)) expect(w[0].t, at).toBe(wide(t.t));
      expect(w[0].h, at).toBe(deskHour(who, d, t.mute || (t.hold && who !== '司机') /* 办事要缓的那天，桌面不给钟点（14h-2） */, h));
      // 「明天」那行：和小组件明天那格、今晚要响的那条同一句
      const tm = await sayOf(plus(d, 1));
      if (!/^胎神在/.test(w[1].t)) expect(w[1].t, `${at}\n明天 ${tm.t.say}`).toBe(wide(tm.t.t));
      expect(w[1].h, at).toBe(deskHour(who, plus(d, 1), tm.t.mute || (tm.t.hold && who !== '司机'), goodOf(who, plus(d, 1)).h));
    }
    expect(bodies).toBeGreaterThan(40);
    expect(hours).toBeGreaterThan(5); // 原来 15：一条只说四十五个字（r35h-1），放不下的、带那个问题的晚上不说钟点；坐月子的、开车要说避开几点的最少（8–11 回）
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
      // 今天不宜理发，首句或忌栏看得到（A3）；一件事都没问过的（这里都是）平日不念叨，周末才说（N13g-4）
      if (!t.mute && new Date(`${d}T00:00:00Z`).getUTCDay() % 6 === 0 && (/理发(不宜|大?凶)/.test(T(c, 'button.is-often')) || (!jiaOf(who).birth && /凶/.test(tiers.titou ?? '')))) { seen++; expect(T(c, '.leaf-sum') + T(c, '.leaf-yiji > .is-ji'), at).toContain('理发'); }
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

// 第十五轮 C1、C3：定好的日子到了当天，整个首页跟着那件事走，不劝改日子
const DUE: [string, string, Record<string, unknown>, string][] = [
  ['考试', '2027-01-21', { 'huangli.picked.v1': { kaoshi: ['2027-01-21'] } }, '考试的日子'],
  ['考试正冲本人', '2027-01-11', { 'huangli.picked.v1': { kaoshi: ['2027-01-11'] }, 'huangli.jia.v2': { cur: 0, sets: [{ name: '我', single: true, birth: '2004-08-16' }] } }, '考试的日子'],
  ['面试逢杨公忌', '2026-12-29', { 'huangli.picked.v1': { kaoshi: ['2026-12-29'] }, 'huangli.picked.info.v1': { 'kaoshi|2026-12-29': { n: '面试', a: '2026-12-23' } } }, '面试的日子'],
  ['签合同', '2026-12-29', { 'huangli.picked.v1': { qiyue: ['2026-12-29'] }, 'huangli.picked.info.v1': { 'qiyue|2026-12-29': { n: '签合同', a: '2026-12-23' } } }, '签合同的日子'],
  ['入职', '2027-01-21', { 'huangli.picked.v1': { shangren: ['2027-01-21'] }, 'huangli.picked.info.v1': { 'shangren|2027-01-21': { n: '入职', a: '2026-12-23' } } }, '入职的日子'],
  ['婚礼', '2027-01-16', { 'huangli.picked.v1': { jiaqu: ['2027-01-16'] }, 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', engaged: true, self: '女', birth: '1998-06-12', nvBirth: '1997-09-18' }] } }, '的日子'],
  ['忌日', '2027-01-05', { 'huangli.family.v1': [{ kind: 'ji', name: '爸爸', m: 11, d: 28, from: '2024-01-09', id: 'a' }] }, '爸爸的忌日'],
  ['七七碰上除夕', '2027-02-05', { 'huangli.family.v1': [{ kind: 'ji', name: '外婆', m: 11, d: 11, from: '2026-12-19', id: 'a' }] }, '外婆七七'],
];
it.each(DUE)('当天不泼冷水：%s', async (_n, d, ls, say) => {
  localStorage.clear(); phone.notices = [];
  for (const [k, v] of Object.entries({ ...ls, 'huangli.remind.v1': { daily: '08:00', picked: true, birth: true } })) localStorage.setItem(k, JSON.stringify(v));
  vi.setSystemTime(new Date(`${d}T07:10`));
  const c = render(<TodayView date={d} onDate={() => {}} onPick={() => {}} />).container;
  await until(() => { expect(T(c, '.leaf-sum')).toContain(say); expect(T(c, '.leaf-hours')).not.toBe(''); expect(T(c, '.zl-sum') || T(c, '.today-hours .zl-lead')).toMatch(/平常办事|最好|出远门|照定好的时间去，不用看时辰/); /* 考试、看病、入职当天时辰盘先收着（30 天复测） */ });
  await syncRemind();
  const rang = phone.notices.filter((x) => new Date(x.schedule.at).toDateString() === new Date().toDateString()).map((x) => x.title + x.body).join('');
  const seen = ['.leaf-tags', '.leaf-sum', '.leaf-chong-top', '.leaf-hours', '.leaf-ji-lead', '.leaf-yiji .is-ji', '.today-often-head', '.zl-cap'].map((s) => T(c, s)).join('\n') + rang;
  expect(seen).not.toMatch(/另挑|换一天|改天|正冲|非办不可|都不合适|不赶巧/);
  expect(flat(T(c, '.leaf-sum')).startsWith('今天是')).toBe(true);
  expect(T(c, '.shun-card')).toBe('');
}, 60_000);
it('外婆做七那段日子：不拿理发打头、不叫人扔东西、不问顺不顺（N26）', async () => {
  localStorage.clear();
  localStorage.setItem('huangli.family.v1', JSON.stringify([{ kind: 'ji', name: '外婆', m: 11, d: 11, from: '2026-12-19', id: 'a' }]));
  localStorage.setItem('huangli.shun.from', JSON.stringify('2026-12-19'));
  for (let i = 0; i < 50; i += 3) {
    const d = plus('2026-12-23', i);
    vi.setSystemTime(new Date(`${d}T18:10`));
    const { t, l } = await sayOf(d);
    if (d <= '2027-02-05') expect(`${d} ${leadLine(t, l, goodYi(l.yi, l.tiers), l.tiers, '今天', { home: homeNow(d) })}`).not.toMatch(/理发|扔|旧|请客|结婚|搬家|拜年/);
  }
  // 原来到七七（第 49 天）为止，现在满一百天为止（D-0047 第 155 条）：12-19 起第 100 天是 3-28
  expect([homeNow('2027-02-06').sad!('2027-02-06'), homeNow('2027-03-28').sad!('2027-03-28'), homeNow('2027-03-29').sad!('2027-03-28'), homeNow('2027-03-29').sad!('2027-03-29')]).toEqual([true, true, true, false]);
}, 60_000);
it.each([12, 15, 20])('「今天还有没有好钟点」%s 点：首页、时辰盘、这一周同一句（N17-2）', async (h) => {
  let over = 0;
  set('没填', '21:00');
  for (let i = 0; i < 21; i++) {
    const d = plus(FROM, i), g = goodOf('没填', d, h), say = leftSay(g);
    if (!say || g.jie || homeNow(d).days.length) continue;
    over++;
    if (i % 4) continue;
    vi.setSystemTime(new Date(`${d}T${h}:20`));
    const c = render(<TodayView date={d} onDate={() => {}} onPick={() => {}} />).container;
    await until(() => { expect(T(c, '.leaf-hours')).not.toBe(''); expect(T(c, '.zl-sum')).not.toBe(''); });
    expect(T(c, '.leaf-hours'), d).toContain(flat(say));
    expect(T(c, '.zl-sum'), d).toContain(flat(say));
    const w = (await weekOfDays(d, {} as Jia)).rows.find((x) => x.date === d);
    if (w) expect(flat(w.say), d).toBe(flat(say));
    cleanup();
  }
  expect(over).toBeGreaterThan(0);
}, 120_000);
it('理发当天的钟点存下就不改口，傍晚六点后问「剪了吗」（N16-8、r02-P）', async () => {
  localStorage.clear(); vi.setSystemTime(new Date('2026-12-26T10:00'));
  const x = { event: 'titou' as const, name: '理发', date: '2026-12-27' }, first = await hourSay(x);
  expect(first).toMatch(/\d+–\d+/);
  vi.setSystemTime(new Date('2026-12-27T08:30'));
  expect(await hourSay(x)).toBe(first);
  vi.setSystemTime(new Date('2026-12-27T23:30'));
  expect(await hourSay(x)).toBe(''); // r35e-2：钟点都过了就不说，不叫人夜里再去
  // 第 14 组：过了钟点换哪句，改由 homeSay 当场看钟点（原来 leadLine 事后替换）；「别忘了去」换成对得上理发的
  expect([17, 18].map((h) => { vi.setSystemTime(new Date(`2026-12-27T${h}:05`)); return homeSay({ days: [{ name: '理发', date: '2026-12-27', event: 'titou' }] } as Home, '2026-12-27', '今天')!.s; })).toEqual(['今天定好了理发，照约的点去，别晚了', '今天定好了理发，剪了吗？']);
  expect([17, 18].map((h) => { vi.setSystemTime(new Date(`2026-12-27T${h}:05`)); return homeSay({ days: [{ name: '考试面试', date: '2026-12-27', event: 'kaoshi' }] } as Home, '2026-12-27', '今天')!.s; })[1]).toMatch(/辛苦了|考/); // L01-U
});
it('没说是哪一方的，先问一句，不拿新郎当本人；选了新娘就都是她（N25-4、5）', async () => {
  localStorage.clear(); vi.setSystemTime(new Date('2027-01-08T08:30'));
  localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', engaged: true, birth: '1998-06-12', nvBirth: '2000-09-18' }] }));
  const c = render(<TodayView date="2027-01-08" onDate={() => {}} onPick={() => {}} />).container;
  await until(() => expect(T(c, '.leaf-foryou')).toContain('你是新郎还是新娘？'));
  expect(T(c, '.fm-ahead')).toBe('');
  [...c.querySelectorAll<HTMLButtonElement>('.leaf-foryou button')].find((x) => /新娘/.test(x.textContent!))!.click();
  const [her] = await forMeDays('2000-09-18', '2027-01-08', 1);
  await until(() => expect(cellOn(c, her.items[0])).toBe(true));
  expect(T(c, '.leaf-foryou')).toContain('今天对你');
}, 60_000);
it('求子这类，首页倒数不写是什么（N23-2）', () => {
  localStorage.clear();
  localStorage.setItem('huangli.picked.v1', JSON.stringify({ qiusi: ['2026-12-26'], titou: ['2026-12-26'] }));
  expect(lineOf(lineItems('2026-12-23', []), '2026-12-23')!.say).toBe('你记下的事还有 3 天');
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
      await until(() => { expect(T(c, '.leaf-foryou')).toContain(flat(her[0].items[0].word)); expect(T(c, '.ta-line')).toContain(flat(duo).replace(/^今天/, '')); /* 打头的「今天」写在行头；在句中间的照留，页面就是这样拼的 */ });
      for (const x of her[0].items) expect(cellOn(c, x), `${d} ${x.say}`).toBe(true);
      expect((await dayFacts(d)).f, d).toBe(cellCode(her[0].items));
      const w = await weekOfDays(d, jia), meet = w.things.find((x) => x.event === 'yanke')!;
      const from = w.from, want = (await meetOf(her)).days.filter((x) => x >= from && x < plus(d, 7));
      // 只列三天，更好的那天一定在（N06g-5）
      const got = meet.days.map((x) => x.date);
      expect(want, d).toEqual(expect.arrayContaining(got)); expect(got.length, d).toBe(Math.min(3, want.length));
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
    expect(xs.slice(0, 2).map((x) => x.event)).toEqual(['jiaqu', 'anchuang']); // 惦记的是婚礼，给它安的床跟在后面，临到前三天才提上来（N04-14）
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
    await until(() => expect(T(c, '.leaf-ahead')).toMatch(/接着看搬家，按装修两个月算：(?:2027年)?3月\d+日/));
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
    expect(homeSay(h, '2027-01-12', '今天')!.s).toBe('今天有件你记下的事，好好说，慢慢来');
    expect(homeSay(h, '2027-01-11', '今天')!.s).toBe('明天有件你记下的事，先想好怎么说，别熬夜');
  });
  it('N15-5：选过廿三送灶的，廿四不再说小年；没选的两天写清南北', () => {
    const say = (d: string, zao?: '23' | '24') => mineDay(leafAnswer(d) as AlmanacLeafData, undefined, home({ zao })).e ?? '';
    expect([say('2027-01-30'), say('2027-01-31')]).toEqual([expect.stringContaining('北方小年'), expect.stringContaining('南方小年')]);
    expect([say('2027-01-30', '23'), say('2027-01-31', '23')]).toEqual([expect.stringContaining('小年'), '']);
    expect([say('2027-01-30', '24'), say('2027-01-31', '24')]).toEqual(['', expect.stringContaining('小年')]);
  });
});
it('出成绩、发工资只是记一下，不算当天要办的那件（H2）', () => {
  const h = (name: string, event?: EventId) => ({ days: [{ name, date: '2027-01-20', event }] }) as Home;
  expect([dueOn(h('考试成绩'), '2027-01-20'), dueOn(h('发工资'), '2027-01-20'), dueOn(h('理发', 'titou'), '2027-01-20')]).toEqual([undefined, undefined, undefined]);
  expect(dueOn(h('考试', 'kaoshi'), '2027-01-20')?.name).toBe('考试');
});
