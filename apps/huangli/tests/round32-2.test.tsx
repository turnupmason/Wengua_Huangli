// @vitest-environment jsdom
/**
 * 第二十九批二组：同一天、同一份资料，首句只有一个，不看前几天开没开过（N11g-1、N11g-7、N34g-7、N01g-4、N17g-10、N37g-5、N23g-4）。
 * 准的那一句＝那天早上 8 点、从没开过的手机打开看到的。天天开的、隔好多天才开的、前一晚看「明天」那行的，
 * 第一天就排好的提醒、存进手机日历的那一份、小组件里往后几天，逐日都得是它。资料全是虚构的。
 */
process.env.TZ = 'Asia/Shanghai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { feedAnswer } from '../server/ical';
import { cleanup, render, waitFor } from '@testing-library/react';
import { plus } from '../src/domain/familyDays';
import { EVENT_LIST, showLabel } from '../src/domain/almanacShared';
import { nice } from '../src/domain/digest';
import { avoidLeft } from '../src/domain/drive';
import type { Talk } from '../src/domain/talk';
import type { Jia } from '../src/services/jia';
import { dailyIcs } from '../src/services/pickedIcs';
import { syncRemind } from '../src/services/remind';
import { shareSay } from '../src/services/talk';
import { useMyLeaf } from '../src/ui/common';
import { LeadSay } from '../src/ui/LeadSay';
import { rungSame } from './lead-help';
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
const DAYS = 34, NICE = nice(EVENT_LIST.map((e) => showLabel(e.label)));
const fill = (who: string) => {
  localStorage.clear();
  const p = WHO[who];
  if (p.jia) localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我', ...p.jia }] }));
  for (const [k, v] of Object.entries(p.ls ?? {})) localStorage.setItem(k, JSON.stringify(v));
  localStorage.setItem('huangli.remind.v1', JSON.stringify({ daily: '08:00', picked: true }));
};
/** 分享写「这天」，别的地方写「今天」；吉利的日子他自己要缓三件以上的，首句不说「日子吉利」：去掉这几个字再比。 */
const bare = (s: string) => s.replace(/今天|这天|日子吉利，|是个好日子，|日子好，|平常事吉利，|平常事好办，|平常小事好，|这天办平常的事不错，|办平常的事不错，/g, '');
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
    const cal = new Map((await dailyIcs(false)).filter((x) => !/^出车|到今天为止/.test(x.title) /* 出车那天说出车，末一条叫人再放 */).map((x) => [x.date, `${x.title}。${x.note}`]));
    // 大家通用的那份订阅：没填生日的人首页看到哪句，它就写哪句
    const feed = new Map(who !== '没填生日' ? [] : [...feedAnswer('/api/almanac/cal.ics', new URLSearchParams({ k: 'day' }), new Date(`${FROM}T02:00:00Z`))!.body.replace(/\r?\n[ \t]/g, '').matchAll(/DTSTART[^:]*:(\d{4})(\d\d)(\d\d)[\s\S]*?DESCRIPTION:(.*)/g)].map(([, y, m, d, s]): [string, string] => [`${y}-${m}-${d}`, s.replace(/\\([,;])/g, '$1')]));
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
      // 提醒、日历一条四十五个字（r35h-1）：头一句照原样，或只说到冒号
      const rung = (where: string, body: string | undefined) => { if (body !== undefined) { n++; if (!rungSame(avoidLeft(body, 8), { brief: avoidLeft(t.brief, 8) }, '今天')) bad.push(`${d} ${where}\n  新开 ${t.brief}\n  ${where} ${body}`); } };
      rung('提醒', rang.get(d)); rung('日历', cal.get(d)?.replace(/^(?!今天)/, '今天'));
      if (feed.size) { expect(feed.has(d), d).toBe(true); has('订阅', feed.get(d), want); }
      if (wid.has(d) && !/^胎神在/.test(wid.get(d)!)) { n++; if (wid.get(d) !== t.t) bad.push(`${d} 小组件\n  新开 ${t.t}\n  小组件 ${wid.get(d)}`); }
      // 分享出去的不带他自己的四格和家里的事（怀孕、开店、忌日），别的人宜的、那件小事照样是首句这几件
      const yi = NICE.filter((v) => t.share.includes(v) && !t.share.includes('：')), hit = /冲(你|丈夫|妻子)/.test(want);
      if (!/怀着|有店|白事|忌日|在外面/.test(who) && !t.own && !hit && !t.mute && (yi.length ? yi.every((v) => t.good(v)) /* 发给别人的照通用的，按他自己算不宜的首句不说 */ && !bare(want).includes(bare(t.share).split(/，也|。/)[0]) : !t.share.includes(t.tip!.t))) bad.push(`${d} 分享\n  新开 ${want}\n  分享 ${t.share}`);
      // 二十天里没有一模一样的一句（胎神在哪、家里的事是当天的数，不算）
      const xs = want.split('。').filter(Boolean).map((v) => v.replace(/^今天/, ''));
      for (const v of xs) { const again = said.find((y) => y.d > plus(d, -20) && y.xs.includes(v)); if (again && !t.own && !/^胎神在|跑长途/.test(v) /* 当天的数 */) bad.push(`${d} 重了 ${again.d}：${v}`); }
      said.push({ d, xs });
      // 没定过、没常看理发的，「理发改天」五天里最多一次（N13g-4）；叠字（N25g-4）；敏感的事一个字不写（N23g-1）
      if (/理发改天/.test(want) && said.slice(-5, -1).some((y) => /理发改天/.test(y.xs.join()))) bad.push(`${d} 五天里又说理发改天`);
      if (/凶日凶日|求子|求嗣|备孕/.test(`${want}${rang.get(d)}${cal.get(d)}${wid.get(d)}${t.share}`)) bad.push(`${d} ${want}｜${rang.get(d)}｜${wid.get(d)}`);
    }
    expect(bad, bad.join('\n')).toEqual([]);
    expect(n).toBeGreaterThan(40);
    if (process.env.OUT) (await import('node:fs')).appendFileSync(process.env.OUT, `\n==== ${who}\n${said.map((x) => `${x.d} ${x.xs.join('。')}`).join('\n')}\n`);
  }, 300_000);
});

describe('提醒和小组件，逐行照原样排一遍', () => {
  const J = (birth: string, x: Record<string, unknown> = {}) => ({ 'huangli.jia.v2': { cur: 0, sets: [{ name: '我', single: true, birth, ...x }] } });
  const run = async (at: string, daily: string, ls: Record<string, unknown>) => {
    localStorage.clear(); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, JSON.stringify(v));
    localStorage.setItem('huangli.remind.v1', JSON.stringify({ daily, picked: true }));
    vi.setSystemTime(new Date(at)); phone.notices = []; phone.widget = '';
    await syncRemind();
    return { all: phone.notices.map((x) => ({ at: new Date(x.schedule.at.getTime() + 8 * 36e5).toISOString().slice(0, 16), title: String((x as { title?: string }).title ?? ''), body: x.body })), days: (JSON.parse(phone.widget) as { days: { d: string; t: string; yi: string[] }[] }).days };
  };
  it('睡前那条先说照常过，再问老黄历那一句（N23g-3）；前面说过照常的不再说一遍', async () => {
    const { all } = await run('2027-01-20T07:00', '21:00', J('1997-08-12'));
    // 01-25 明天宜理发，两段好钟点一定要写，四十五个字放不下那一问就让它（D-0047 第 159 条）
    const at = (d: string) => all.find((x) => x.at === `${d}T21:00`)!.body, asked = all.filter((x) => /老黄历里叫(杨公忌|月忌|破日)/.test(x.body)); // 立春前一天那句自己成话
    expect(at('2027-01-25')).toMatch(/理发.*\d+–\d+.*点/); expect(at('2027-01-25').length + '老黄历里叫杨公忌，靠得住吗？点开看。'.length).toBeGreaterThan(45);
    // 问得下的那几晚：真有宜的先说那一句（r35h-1）；只有小事可说的才说「明天照常过」，都和那一问连着
    expect(asked.length).toBeGreaterThan(0);
    for (const x of asked) expect(x.body, x.at).toMatch(/(^明天(照常过|平常事照做|平常日子照过)，(大事改天，)?(?:是[^，。]*前一天，)?|^[^。]*(?:明天|小年)[^。]*。|^[^。]*。明天)老黄历里叫[^。]*？点开看。$/); // 三种都带「明天」（D-0047 第 116 条）
    for (const x of all) { expect(x.body, x.at).not.toMatch(/^明天[是逢](杨公忌|月忌|破日)|忌：/); expect((x.body.match(/照常过/g) ?? []).length, x.at).toBeLessThan(2); }
    const dec = (await run('2026-12-27T07:00', '23:00', J('1991-06-20'))).all.find((x) => x.at === '2026-12-28T23:00')!.body;
    expect(dec).toMatch(/明天冲你/); expect(dec).not.toMatch(/明天照常过/); // 冲他的那句放前面，不再说「照常过」；「平常事照常」四十五个字放不下就不带
  }, 60_000);
  it('23 点那条带上这会儿好不好（N10）；请客说过了，不再补一句约人吃饭', async () => {
    const { all } = await run('2026-12-27T07:00', '23:00', J('1991-06-20')), b = (d: string) => all.find((x) => x.at === `${d}T23:00`)!.body;
    expect(b('2026-12-29')).toMatch(/这会儿子时大吉/);
    // 12-30 那晚有「平日」那一问，只留两句（r35h-1），换没有问题的晚上看
    expect(all.filter((x) => /夜里忙着的，[\d–、]+ 点也行/.test(x.body) && !/点开看/.test(x.body)).length, all.map((x) => `${x.at} ${x.body}`).join('\n')).toBeGreaterThan(1);
    expect(b('2026-12-29')).toMatch(/请客吃饭/); expect(b('2026-12-29')).not.toMatch(/约人吃饭/);
  }, 60_000);
  it('手术、辞职那几天，锁屏和桌面都不写名字、不叫拍照（10g-E）；前一天桌面写清是哪天', async () => {
    for (const [e, n] of [['qiuyi', '近视手术'], ['shangren', '辞职'], ['qiusi', '求子']]) {
      const { all, days } = await run('2027-01-15T07:00', '08:00', { ...J('1996-08-12'), 'huangli.picked.v1': { [e]: ['2027-01-18'] }, 'huangli.picked.info.v1': { [`${e}|2027-01-18`]: { n } } });
      const txt = JSON.stringify([all, days]);
      expect(txt, n).not.toMatch(/手术|近视|辞职|离职|求子|求嗣/);
      expect(days.find((x) => x.d === '2027-01-17')!.t, n).toBe('1月18日你记下的事');
      expect(JSON.stringify(days.find((x) => x.d === '2027-01-18')), n).not.toMatch(/拍|照片|理发/);
    }
  }, 90_000);
});
