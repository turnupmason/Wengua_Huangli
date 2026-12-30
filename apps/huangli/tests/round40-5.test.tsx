// @vitest-environment jsdom
/**
 * 第三十三批第 5 组：六份资料各走 60 天，手机会响的每一条都拿来念。
 * 两种走法：每天早上打开一次；开好提醒以后再没打开过。资料全是虚构的。
 * LIST_OUT=<目录> 把每一条原文写成一份一个文本，拿来通读。
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { leafAnswer } from '../server/almanac';
import { digestOf } from '../server/digest';
import { EVENT_LIST, type AlmanacLeafData } from '../src/domain/almanacShared';
import { isDay, leftSay } from '../src/domain/countdown';
import { shown } from '../src/domain/errand';
import { mineDays } from '../src/domain/digest';
import { plus } from '../src/domain/familyDays';
import { icsCalendar } from '../src/domain/ics';
import { priceText } from '../src/domain/products';
import { notices } from '../src/domain/remind';
import { comingDates } from '../src/services/picked';
import { readRemind, ringsOf, syncRemind } from '../src/services/remind';
import { calendarOf } from '../server/ical';
import { askOut, duoWeekends, duoSay } from '../src/domain/duo';
import { seasons } from '../src/domain/season';
import { weekNotes } from '../src/domain/weekNote';
import { exportAll, mineLines, readKeepFile } from '../src/services/keep';
import { priceRows } from '../src/domain/products';
import { leadLine } from '../src/domain/todayLead';
import { dayLead } from './lead-help';
import { phone, server } from './round13-M-walk';

vi.mock('../src/services/platform', async (o) => ({ ...(await o<object>()), hasNativeBridge: () => true }));
vi.mock('../src/services/holidayRegion', async (o) => ({ ...(await o<object>()), holidayDefault: () => 'cn' }));
vi.mock('@capacitor/core', async (o) => ({ ...(await o<object>()), registerPlugin: () => ({ set: async (x: { json: string }) => { phone.widget = x.json; } }) }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }), addListener: async () => ({}), getPending: async () => ({ notifications: phone.notices }), cancel: async (o: { notifications: { id: number }[] }) => { phone.notices = phone.notices.filter((x) => !o.notifications.some((y) => y.id === x.id)); } /* 照真手机：只取消点名的 */, schedule: async (o: { notifications: typeof phone.notices }) => { phone.notices.push(...o.notifications); } } }));

const FROM = '2026-12-24', DAYS = 60;
const ALL = { daily: '08:00', picked: true, moon: true, moonAm: true, ya: true, birth: true, fest: true, week: true, cut: true };
const PEOPLE: Record<string, { set: object; ls: Record<string, unknown> }> = {
  新来的: { set: { daily: '08:00' }, ls: {} },
  一家五口: {
    set: { daily: '08:00', picked: true, birth: true, fest: true, week: true, cut: true, moon: true },
    ls: {
      'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth: '1990-04-12', nvBirth: '1992-09-03', self: '女', lead: '男', kids: [{ name: '果果', birth: '2019-02-10' }], elders: [{ name: '爷爷', year: 1955, lunar: '12-20' }, { name: '奶奶', year: 1957, lunar: '1-8' }] }] },
      'huangli.family.v1': [{ id: 'a', kind: 'ji', name: '外公', m: 12, d: 8, from: '2021-01-20' }, { id: 'b', kind: 'wed', name: '结婚', m: 1, d: 18, solar: true, from: '2018-01-18' }, { id: 'c', kind: 'other', name: '交物业费', m: 1, d: 10, solar: true, lead: 7 }],
      'huangli.picked.v1': { titou: ['2027-01-30'], yanke: ['2027-01-16'], chuxing: ['2027-02-03'] },
      'huangli.picked.info.v1': { 'chuxing|2027-02-03': { n: '回老家', a: '2026-12-20' }, 'yanke|2027-01-16': { a: '2026-12-22' }, 'titou|2027-01-30': { a: '2026-12-22' } },
      'huangli.after.v1': { '理发|2026-12-05': 'done' },
    },
  },
  有店: {
    set: { ...ALL, gods: ['财神', '关公', '土地公'] },
    ls: {
      'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth: '1985-07-22', nvBirth: '1988-11-15', self: '男', lead: '男', places: [{ name: '店面', shop: true, shan: '子' }] }] },
      'huangli.picked.v1': { kaiye: ['2027-02-15'], qiyue: ['2027-01-08'], shoucai: ['2027-01-25'] },
      'huangli.picked.info.v1': { 'kaiye|2027-02-15': { n: '年后开工', a: '2026-12-20' }, 'qiyue|2027-01-08': { n: '续租', a: '2026-12-20' }, 'shoucai|2027-01-25': { a: '2026-12-20' } },
      'huangli.last.v1': 'kaiye',
    },
  },
  备孕: {
    set: { daily: '08:00', picked: true, birth: true, week: true },
    ls: {
      'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth: '1993-05-06', nvBirth: '1995-10-21', self: '女', lead: '女' }] },
      'huangli.picked.v1': { qiuyi: ['2027-01-12'], qiusi: ['2027-01-20'] },
      'huangli.picked.info.v1': { 'qiuyi|2027-01-12': { n: '孕前检查', a: '2026-12-22' }, 'qiusi|2027-01-20': { a: '2026-12-22' } },
      'huangli.family.v1': [{ id: 'a', kind: 'wed', name: '结婚', m: 1, d: 9, solar: true, from: '2025-01-09' }],
    },
  },
  装修中: {
    set: { daily: '08:00', picked: true, birth: true, fest: true, week: true },
    ls: {
      'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth: '1991-08-08', nvBirth: '1993-01-27', self: '男', lead: '男', shan: '子' }] },
      'huangli.picked.v1': { zhuangxiu: ['2026-12-12'], anmen: ['2027-01-23'], banjia: ['2027-03-06'] },
      'huangli.picked.info.v1': { 'zhuangxiu|2026-12-12': { a: '2026-12-01' }, 'anmen|2027-01-23': { a: '2026-12-20' }, 'banjia|2027-03-06': { a: '2026-12-20' } },
    },
  },
  做七: {
    set: { daily: '08:00', picked: true, birth: true, fest: true, week: true, moon: true },
    ls: {
      'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth: '1980-03-15', nvBirth: '1982-12-01', self: '男', lead: '男', kids: [{ name: '小宇', birth: '2010-06-01' }] }] },
      'huangli.family.v1': [{ id: 'a', kind: 'ji', name: '妈妈', m: 11, d: 6, from: '2026-12-14' }],
      'huangli.zuoqi': '2026-12-14',
      'huangli.picked.v1': { anzang: ['2026-12-27'] },
      'huangli.picked.info.v1': { 'anzang|2026-12-27': { a: '2026-12-20' } },
    },
  },
};
interface Rang { at: string; title: string; body: string; hash: string }
const W = '日一二三四五六';
const local = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
async function walk(who: string, opens: number[]): Promise<Rang[]> {
  localStorage.clear(); phone.notices = [];
  const p = PEOPLE[who], rang: Rang[] = [];
  for (const [k, v] of Object.entries(p.ls)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  localStorage.setItem('huangli.remind.v1', JSON.stringify(p.set));
  const ring = (to: string) => { rang.push(...phone.notices.map((x) => ({ at: local(new Date(x.schedule.at)), title: x.title, body: x.body, hash: String(x.extra.hash) })).filter((x) => x.at <= to).sort((a, b) => a.at.localeCompare(b.at))); phone.notices = phone.notices.filter((x) => local(new Date(x.schedule.at)) > to); };
  for (const n of opens) {
    const now = `${plus(FROM, n)}T10:05`;
    ring(now);
    vi.setSystemTime(new Date(now));
    await syncRemind();
  }
  ring(`${plus(FROM, DAYS)}T23:59`);
  return rang;
}
const text = (xs: Rang[]) => xs.map((x) => `${x.at.slice(5, 10)}（${W[new Date(`${x.at.slice(0, 10)}T00:00:00Z`).getUTCDay()]}）${x.at.slice(11)}　${x.title}\n　　${x.body}　→${x.hash}`).join('\n');

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${FROM}T10:05`)); server(); });

describe('5.11 六份资料，60 天里会响的每一条', () => {
  it.each(Object.keys(PEOPLE))('%s', async (who) => {
    const daily = await walk(who, Array.from({ length: DAYS }, (_, i) => i)), once = await walk(who, [0]);
    const out = process.env.LIST_OUT;
    if (out) { mkdirSync(out, { recursive: true }); writeFileSync(`${out}/${who}.txt`, `【${who}】每天早上 10:05 打开一次，60 天里响了 ${daily.length} 条\n${text(daily)}\n\n\n【${who}】开好以后再没打开，响了 ${once.length} 条\n${text(once)}\n`); }
    expect(daily.length).toBeGreaterThan(20);
    for (const n of [...daily, ...once]) {
      const s = `${n.title}｜${n.body}`;
      expect(n.body.length, `太长：${s}`).toBeLessThanOrEqual(100);
      expect(s, s).not.toMatch(/是(交|付|还|收|续|出差|回老家|车险)|也有件|日子好，要办事|undefined|NaN|。。|，。/);
      expect(n.body, s).not.toMatch(/^\d+月\d+日（周.）。$/);
      // 接在别的事后面的「大事换一天」要带「今天」，不像是叫他把忌日换一天；冲他的后面不说「也适合」；「平日」要认得出是黄历的「平」
      expect(s, s).not.toMatch(/(还有 \d+ 天|一样|可以先安排)。大事(换|往后|另)|(事照常|没影响|事照做)。也适合|今天是平日|平常办事顺.*平常办事(挑|，|好)/);
    }
    // 十四天里没有一字不差的两条正文（初一十五、做牙一月一回，不算）
    for (const [i, a] of daily.entries()) for (const b of daily.slice(i + 1)) if (Date.parse(b.at.slice(0, 10)) - Date.parse(a.at.slice(0, 10)) < 14 * 864e5) expect(`${a.title}｜${a.body}`, a.at + b.at).not.toBe(`${b.title}｜${b.body}`);
  }, 300_000);
});

describe('N32-20 锁屏那句和点开的首页第一句，说大事的范围一致', () => {
  /** 没提、大事另挑、哪几件还能办。 */
  const scope = (s: string) => ((can) => (can ? `还能办：${can}` : /大事/.test(s) ? '大事' : ''))(/([^。；，]+)(?:还能办|可以，别的大事)/.exec(s.replace(/不过/g, '，').replace('、理发可以，别的', '可以，别的'))?.[1]);
  it('全年 365 天：前一晚那条、当天早上那条、首页第一句；没查过的事不点名（r03h-3）', () => {
    const leaf = new Map<string, AlmanacLeafData>(), leafFor = (d: string) => leaf.get(d) ?? leaf.set(d, leafAnswer(d)).get(d)!;
    const days = mineDays(digestOf(FROM, 365, undefined, leafFor), () => undefined, { days: [] });
    let big = 0;
    for (const x of days) {
      const home = dayLead(leafFor(x.d));
      for (const daily of ['21:00', '08:00']) {
        const n = notices({ daily }, `${plus(x.d, -2)}T22:00`, { days: [x], picked: [] })[0];
        expect(scope(n.body), `${x.d} ${daily}｜首页：${home}｜通知：${n.body}`).toBe(!x.bad || (daily === '21:00' && !scope(n.body)) ? '' /* 只有月忌、杨公忌、诸事不宜那几天说（D-0047 第 155 条）；晚上没点着他的事也不提（r35h-1） */ : scope(home));
        expect(n.body, x.d).not.toMatch(/别的不受影响|别的不用操心|(开业|签约|搬家|订婚|安床)[^。；]*另挑日子|去年明天/);
      }
      if (scope(home) === '大事') big++;
    }
    expect(big).toBeGreaterThan(200); // 一年里多半的日子首页说「大事另挑日子」：这条要真比到了
  }, 300_000);
  it('查过的才点名：看过开业的，那天说「开业另挑日子」', () => {
    const [x] = digestOf('2027-01-08', 1);
    expect(x.ji).toContain('开业开张');
    const of = (asks?: (l: string) => boolean) => mineDays([x], () => undefined, { days: [], asks })[0].ji;
    expect(of()).toEqual([]);
    expect(of((l) => l === '开业开张')).toEqual(['开业开张']);
  });
});

describe('N04h-1 卡上「到时会提醒你」写的日子，就是手机里真排的那几条', () => {
  const put = (o: Record<string, unknown>) => { localStorage.clear(); phone.notices = []; for (const [k, v] of Object.entries(o)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); };
  const gapOf = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
  /** 手机里排着的，点了这件名字的那几条（标题就是它，或并在别的那条末尾）。 */
  const named = (x: { name: string; date: string; sang?: boolean }) => phone.notices.map((n) => ({ at: local(new Date(n.schedule.at)), says: [n.title, ...n.body.split('。')] }))
    .filter((n) => [x.name, shown(x.name)].some((v) => n.says.includes(leftSay(v, gapOf(x.date, n.at.slice(0, 10)), x.sang)))).map((n) => n.at).sort();
  it('每一件事、从后天到五个月以后，都对得上', async () => {
    const far = [2, 9, 21, 48, 75, 101, 126, 149], ids = EVENT_LIST.map((e) => e.id);
    let rung = 0;
    for (let i = 0; i < ids.length; i += far.length) {
      const some = ids.slice(i, i + far.length), on = (k: number) => plus(FROM, far[(k + i / far.length) % far.length]);
      put({ 'huangli.remind.v1': { picked: true }, 'huangli.picked.v1': Object.fromEntries(some.map((e, k) => [e, [on(k)]])), 'huangli.picked.info.v1': Object.fromEntries(some.map((e, k) => [`${e}|${on(k)}`, { a: '2026-12-21' }])) });
      await syncRemind();
      for (const x of comingDates(FROM)) {
        const real = named(x);
        if (!phone.notices.some((n) => /有件你记下的事/.test(n.title))) expect(await ringsOf(x.name, x.date), `${x.name} ${x.date}`).toEqual(real);
        rung += real.length;
      }
    }
    expect(rung).toBeGreaterThan(200);
  }, 300_000);
  it('婚礼：过年前三天问一回，写明两家见面对名单；勾掉的不再问；除夕前后那几天不响', async () => {
    const W = { name: '婚礼', date: '2027-05-22' }, ls = { 'huangli.remind.v1': { daily: '21:00', picked: true, birth: true, fest: true }, 'huangli.picked.v1': { jiaqu: [W.date] }, 'huangli.picked.info.v1': { [`jiaqu|${W.date}`]: { a: '2026-12-21' } } };
    put(ls);
    await syncRemind();
    // 每晚 9 点那句末尾顺带的倒数，卡上不写；别的一条不多、一条不少
    const card = await ringsOf(W.name, W.date), own = named(W).filter((v) => !v.endsWith('21:00'));
    expect(card).toEqual(own);
    // 除夕（2月5日）前三天；那个早上别的事占了，就往后挪一天
    const at = card.find((v) => v >= '2027-02-02' && v < '2027-02-05')!, before = phone.notices.find((n) => local(new Date(n.schedule.at)) === at)!;
    expect(card.filter((v) => v > '2027-02-04' && v < '2027-02-14')).toEqual([]);
    expect(`${before.title}。${before.body}`).toMatch(/^婚礼还有 10[89] 天。5月22日。还没勾的：.*过年两家见面，把客人名单对一遍。/);
    // 早办的都勾了：过年前不再问，卡上也跟着不写
    const { prepOf } = await import('../src/domain/nextThing');
    put({ ...ls, 'huangli.prep.v1': { [`婚礼|${W.date}`]: prepOf('婚礼', 'jiaqu')!.now } });
    await syncRemind();
    expect(await ringsOf(W.name, W.date)).toEqual(named(W).filter((v) => !v.endsWith('21:00')));
    expect(phone.notices.some((n) => /过年两家见面/.test(n.body))).toBe(false);
  }, 120_000);
});

describe('N32-21 借出去的钱：谁、多少、哪天还', () => {
  const NOW = '2027-01-05';
  const start = () => { vi.setSystemTime(new Date(`${NOW}T12:00:00`)); localStorage.clear(); phone.notices = []; localStorage.setItem('huangli.remind.v1', JSON.stringify({ picked: true })); localStorage.setItem('huangli.picked.v1', JSON.stringify({ jiechu: [NOW] })); };
  const text = () => (document.body.textContent ?? '').replace(/[\u2060\u200b\u00a0]/g, '');
  it('办完就能写，两格都可以空；「我的」列着，过了那天也留着，还了点掉；首页、锁屏不写', async () => {
    start();
    const { DebtAsk, NextAsk } = await import('../src/ui/NextThing'), { fireEvent, render, screen, cleanup } = await import('@testing-library/react');
    const { owing, oweSay, settle, lineItems, nextDays } = await import('../src/services/homeLine'), { readKept } = await import('../src/services/picked');
    render(createElement(NextAsk, { name: '借出钱款', event: 'jiechu', date: NOW, at: 'done', today: NOW }));
    expect(text()).toMatch(/借给谁（可以不填）多少元（可以不填）说好哪天还？/);
    fireEvent.change(screen.getByLabelText(/借给谁/), { target: { value: '阿强' } });
    fireEvent.change(screen.getByLabelText(/多少元/), { target: { value: '3万' } });
    fireEvent.change(document.querySelector('input[type=date]')!, { target: { value: '2027-01-20' } });
    fireEvent.click(screen.getByText('记下'));
    expect(owing()).toMatchObject([{ name: '对方还钱', date: '2027-01-20', who: '阿强', n: 30000 }]);
    expect([oweSay(owing()[0]), oweSay({ n: 800 }), oweSay({})]).toEqual(['阿强，3 万元', '800 元', '']);
    cleanup();
    // 首页那一行、手机里排的，都不写是谁、多少
    await syncRemind();
    expect(phone.notices.length).toBeGreaterThan(0);
    expect(JSON.stringify([phone.notices.map((n) => n.title + n.body), lineItems('2027-01-21').map((x) => x.name)])).not.toMatch(/阿强|30000|3 万/);
    // 过了十天没答，照样列着；还了一部分的，改日子、改剩下多少，人名还在
    vi.setSystemTime(new Date('2027-01-30T12:00:00'));
    expect(owing()).toHaveLength(1);
    render(createElement(DebtAsk, { item: owing()[0], today: '2027-01-30', mine: () => {} }));
    fireEvent.click(screen.getByText('还了一部分'));
    fireEvent.change(screen.getByLabelText(/还剩多少元/), { target: { value: '12000' } });
    fireEvent.change(document.querySelector('input[type=date]')!, { target: { value: '2027-02-20' } });
    fireEvent.click(screen.getByText('记下'));
    expect(owing()).toMatchObject([{ date: '2027-02-20', who: '阿强', n: 12000 }]);
    cleanup();
    // 还了：收走，刚借出去那几天也不再问「说好哪天还」
    expect(settle(owing()[0])).toBe(true);
    expect([owing(), readKept().next ?? []]).toEqual([[], []]);
    expect(nextDays('借出钱款', 'jiechu', '2027-01-30')).toHaveLength(1);
    expect(lineItems('2027-01-06').filter((x) => x.ask === 'next')).toEqual([]);
  }, 60_000);
});

describe('32h 人在国外的，下次给家里打电话', () => {
  const text = () => (document.body.textContent ?? '').replace(/[\u2060\u200b\u00a0]/g, '');
  const go = (tz: string, at: string, ls: Record<string, unknown> = {}) => { process.env.TZ = tz; vi.setSystemTime(new Date(at)); localStorage.clear(); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, JSON.stringify(v)); };
  const MOM = { 'huangli.family.v1': [{ id: 'a', kind: 'birth', name: '妈妈', m: 3, d: 8 }] };
  afterEach(() => { process.env.TZ = ''; delete process.env.TZ; });
  it('最近的一件换成这边的钟点；国内、没差钟点的没有；点过不用列的没有', async () => {
    const { callNext, callSay, callWhen, callIcs, soonDays } = await import('../src/services/homePlan'), { putAsk, lineItems, lineOf } = await import('../src/services/homeLine');
    go('America/Los_Angeles', '2027-01-06T10:00:00', MOM);
    expect([callNext('2027-01-06')!].map((x) => [x.who, callWhen(x), callSay(x)])).toEqual([['家里', '2月5日（周五）早上 8 点', '2月5日是除夕。那时国内正好零点，一起跨年。拜个年，问问年夜饭做了几道菜。']]);
    go('America/Los_Angeles', '2027-03-01T10:00:00', MOM);
    const x = callNext('2027-03-01')!;
    expect([x.who, callWhen(x), callSay(x)]).toEqual(['妈妈', '4月13日（周二）下午 5 点以后', '那时国内是4月14日早上 8 点，妈妈的农历生日。说句生日快乐，问问长寿面吃了没。']);
    expect(callIcs(x)).toMatchObject({ title: '给妈妈打电话：农历生日', date: '2027-04-13', at: [17, 18] });
    expect(icsCalendar([callIcs(x)])).toMatch(/DTSTART:20270413T170000[\s\S]*TRIGGER:PT0S/); // 到点响，不提前
    // 首页倒数：生日那条换成打电话，不两条都列；打完了，生日当天还是说生日
    go('America/Los_Angeles', '2027-04-05T10:00:00', MOM);
    expect((await soonDays('2027-04-05')).filter((v) => /妈妈/.test(v.name)).map((v) => [v.name, v.date])).toEqual([['给妈妈打生日电话', '2027-04-13']]);
    go('America/Los_Angeles', '2027-04-14T10:00:00', MOM);
    expect((await soonDays('2027-04-14')).filter((v) => /妈妈/.test(v.name)).map((v) => v.name)).toEqual(['妈妈的农历生日']);
    expect(lineOf(lineItems('2027-04-14', await soonDays('2027-04-14')), '2027-04-14')?.say).toMatch(/^妈妈生日，那边已经是第二天/); // 这边上午 10 点，国内已是 15 日凌晨（N34i-1；第三轮改的说法）
    putAsk('call', 'x');
    expect(callNext('2027-04-14')).toBeUndefined();
    for (const tz of ['Asia/Shanghai', 'Asia/Tokyo', 'Asia/Singapore']) { go(tz, '2027-01-06T10:00:00', MOM); expect(callNext('2027-01-06'), tz).toBeUndefined(); }
  }, 60_000);
  it('记完面试结果那一页，除夕打电话还在（32h-3）；人在国内的照旧等下回再问', async () => {
    const { DoneAsk } = await import('../src/ui/NextThing'), { render, screen, cleanup, fireEvent } = await import('@testing-library/react');
    const D = '2027-01-05', ls = { 'huangli.picked.v1': { kaoshi: [D] }, 'huangli.picked.info.v1': { [`kaoshi|${D}`]: { n: '面试' } }, 'huangli.after.v1': { [`面试|${D}`]: 'seen' } };
    const page = () => { render(createElement(DoneAsk, { item: { key: 'k', name: '面试', date: D, event: 'kaoshi', sang: false, hash: '' }, today: '2027-01-06' } as never)); };
    go('America/Los_Angeles', '2027-01-06T10:05:00', ls);
    page();
    fireEvent.change(document.querySelector('input[type=date]')!, { target: { value: '2027-01-12' } });
    fireEvent.click(screen.getByText('记下'));
    expect(text()).toMatch(/记下了，面试出结果 1月12日/);
    expect(text()).toMatch(/除夕是2月5日（周五）。国内零点，是这边除夕早上 8 点。给家里打个电话？到时提醒我/);
    cleanup();
    go('Asia/Shanghai', '2027-01-06T10:05:00', ls);
    page();
    expect(text()).not.toMatch(/除夕/);
    cleanup();
  }, 60_000);
});

it('除夕贴春联、初一拜年：首页、过年安排、提醒打头同一句，不一处说不用挑、一处给钟点（32h-4）', async () => {
  const { seasons, seasonHour, seasonSay } = await import('../src/domain/season'), { rowSay } = await import('../src/domain/guonian');
  const s = seasons('2027-01-20', true).find((x) => x.key === 'chuxi')!, HEAD = '贴春联、拜祖先赶在团年饭以前就好';
  // 白天看、晚上看（白天的钟点都过了）、取不到钟点
  expect([seasonHour(s, '13–15、19–21 点'), seasonHour(s, '19–21 点'), seasonHour(s, '')]).toEqual([`${HEAD}；想挑时辰的挑 13–15 点`, `${HEAD}，不用另挑时辰`, '']);
  for (const h of ['13–15 点', '19–21 点']) expect([rowSay(s, h), seasonSay(s, '2027-02-05', h).what].every((x) => x.includes(HEAD))).toBe(true);
});

describe('5.15 开通卡的价格一档一行', () => {
  it('钱数和小字分开，每一段都在', () => {
    expect(priceRows(priceText('CN'))).toEqual([['29.99 美元 / 年', '约合人民币 ¥201，折合每月约 2.50 美元'], ['5.99 美元 / 月', '约合人民币 ¥40']]);
    expect(priceRows(priceText('CA')).map((x) => x[1])).toEqual(['约合加元 43，折合每月约 2.50 美元', '约合加元 9']);
    expect(priceRows(priceText(null))).toEqual([['29.99 美元 / 年', '折合每月约 2.50 美元'], ['5.99 美元 / 月', undefined]]);
  });
});

/** 照真手机的规矩走：到点的响、从排着的里去掉；每天开一次，钟点不一样。 */
async function phoneWalk(from: string, days: number, set: object, ls: Record<string, unknown>, hour: (i: number) => string): Promise<Rang[]> {
  localStorage.clear(); phone.notices = [];
  for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  localStorage.setItem('huangli.remind.v1', JSON.stringify(set));
  const rang: Rang[] = [], ring = (to: string) => { const due = phone.notices.filter((x) => local(new Date(x.schedule.at)) <= to); rang.push(...due.map((x) => ({ at: local(new Date(x.schedule.at)), title: x.title, body: x.body, hash: String(x.extra.hash) })).sort((a, b) => a.at.localeCompare(b.at))); phone.notices = phone.notices.filter((x) => !due.includes(x)); };
  for (let i = 0; i < days; i++) { const now = `${plus(from, i)}T${hour(i)}`; ring(now); vi.setSystemTime(new Date(now)); await syncRemind(); }
  ring(`${plus(from, days - 1)}T23:59`);
  return rang;
}
const HOURS = ['21:40', '07:05', '12:20', '09:59', '10:00', '18:30'];
describe('同一条只响一回（r31h-1）', () => {
  it('过年安排那几条、腊八小年除夕、该理发：12/23 到除夕每天开一次，各说一回；缀在别的后面也算说过', async () => {
    const rang = await phoneWalk('2026-12-23', 45, { picked: true, fest: true, cut: true, moon: true, birth: true }, {
      'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', single: true, birth: '1997-08-14', elders: [{ name: '妈妈', year: 1968, lunar: '12-6' }] }] },
      'huangli.picked.v1': { qiyue: ['2027-01-11'] }, 'huangli.picked.info.v1': { 'qiyue|2027-01-11': { a: '2026-12-23' } },
    }, (i) => HOURS[i % 6]);
    const all = rang.map((x) => `${x.title}。${x.body}`), n = (re: RegExp) => all.filter((x) => re.test(x)).length;
    expect(n(/离除夕还有 \d+ 天/), all.filter((x) => /离除夕/.test(x)).join('\n')).toBe(1);
    for (const re of [/过了腊八就是年/, /快过年了/, /腊八还有 3 天/, /明天是腊八/, /^昨天签约|昨天签合同/, /妈妈.*还有 7 天/]) expect(n(re), String(re)).toBeLessThanOrEqual(1);
    const t = rang.map((x) => `${x.title}|${x.hash}`);
    expect(t.filter((x, i) => t.indexOf(x) !== i)).toEqual([]);
  }, 300_000);
  it.each(Object.keys(PEOPLE))('%s：不带每天一句，60 天每天开一次，没有一条题目响两回', async (who) => {
    const rang = await phoneWalk(FROM, DAYS, { ...PEOPLE[who].set, daily: undefined, fest: true, moon: true, birth: true, cut: true }, PEOPLE[who].ls, (i) => HOURS[i % 6]);
    // 每月一回的（物业费）、每周日那条隔得远，不算重；二十天里同一个题目算
    const same = (a: Rang, b: Rang) => a.title === b.title && a.hash === b.hash && a.title !== '下周怎么安排' && Date.parse(b.at) - Date.parse(a.at) < 20 * 864e5;
    expect(rang.filter((x, i) => rang.slice(0, i).some((y) => same(y, x))).map((x) => `${x.at} ${x.title}`)).toEqual([]);
  }, 300_000);
  it('关机过了点、手机里还排着的：不取消、不往后挪一回；一分钟里就响的也不动', async () => {
    const base = { id: 7, title: '离除夕还有 34 天', body: '…', extra: { hash: '#/guonian', wait: ['2027-01-02|#/guonian'] } };
    const run = async (now: string, at: string) => { localStorage.clear(); localStorage.setItem('huangli.remind.v1', JSON.stringify({ fest: true })); vi.setSystemTime(new Date(now)); phone.notices = [{ ...base, schedule: { at: new Date(at) } }] as never; await syncRemind(); return phone.notices.filter((x) => /离除夕/.test(x.title)).map((x) => `${local(new Date(x.schedule.at))} ${x.title}`); };
    expect(await run('2027-01-02T12:00', '2027-01-02T10:00')).toEqual(['2027-01-02T10:00 离除夕还有 34 天']);
    expect(await run('2027-01-02T09:59:40', '2027-01-02T10:00')).toEqual(['2027-01-02T10:00 离除夕还有 34 天']);
    expect(await run('2027-01-02T08:00', '2027-01-02T10:00')).toHaveLength(1);
  }, 60_000);
});

describe('出车：头一句一个写法、一处算（r03h-2）', () => {
  const ME5 = { 'huangli.jia.v2': { cur: 0, sets: [{ name: '我', single: true, birth: '1992-08-12' }] } };
  const HOME = { 'huangli.picked.v1': { chuxing: ['2027-02-05', '2027-02-11'] }, 'huangli.picked.info.v1': { 'chuxing|2027-02-05': { n: '回老家', a: '2026-12-23' }, 'chuxing|2027-02-11': { n: '返程', a: '2026-12-23' } } };
  const talks = async () => { const { myDigest } = await import('../src/services/digest'), { myTalks } = await import('../src/services/talk'); return (await myTalks(await myDigest(true))).map((x) => x.say); };
  const load = (ls: Record<string, unknown>) => { localStorage.clear(); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, JSON.stringify(v)); };
  it('只点开「常跑车的」、一天没选：头一句、提醒一个字不变；平常几点出家门空着', async () => {
    const { putDrive, readDrive } = await import('../src/services/drive');
    load({ ...ME5, ...HOME, 'huangli.drive.v1': { go: { '2027-02-05': '05:30' } }, 'huangli.remind.v1': { daily: '06:30', picked: true } });
    const a = await talks(); await syncRemind(); const n = phone.notices.map((x) => `${x.title}|${x.body}`);
    load({ ...ME5, ...HOME, 'huangli.drive.v1': { go: { '2027-02-05': '05:30' } }, 'huangli.remind.v1': { daily: '06:30', picked: true } }); phone.notices = []; // 从头再来一遍，只差点开这一下
    putDrive({ on: true });
    expect(readDrive().t).toBeUndefined();
    expect(await talks()).toEqual(a);
    await syncRemind();
    const m = phone.notices.map((x) => `${x.title}|${x.body}`);
    expect({ 多: m.filter((x) => !n.includes(x)), 少: n.filter((x) => !m.includes(x)) }).toEqual({ 多: [], 少: [] });
  }, 60_000);
  it.each([
    ['司机，周一到六、6 点 40 分走', { on: true, wd: '123456', t: '06:40' }, '06:30'],
    ['货车，一三五、夜里 10 点走', { on: true, wd: '135', t: '22:00' }, '08:00'],
    ['网约车，天天跑、没填几点', { on: true, wd: '1234567' }, '07:00'],
    ['通勤开车，只带上避开几点、7 点半走', { far: true, t: '07:30' }, '07:00'],
  ] as const)('%s：30 天里没有一句「不算好走」「不宜」；提醒打头就是首页那句；回老家、返程照自己的钟点', async (_n, drive, daily) => {
    const rang = await phoneWalk('2027-01-12', 32, { daily, picked: true }, { ...ME5, ...HOME, 'huangli.drive.v1': { ...drive, go: { '2027-02-05': '05:30' } } }, () => '12:10');
    const car = rang.filter((x) => /跑长途/.test(x.body));
    expect(car.length).toBeGreaterThan(10);
    for (const x of rang) expect(x.body, x.title).not.toMatch(/不算好走|不宜出远门|照常出车/);
    if ('t' in drive) expect(car.filter((x) => x.body.includes(`你 ${Number(drive.t.slice(0, 2))} 点`)).length).toBeGreaterThan(5);
    else expect(car.some((x) => /你 \d+ 点/.test(x.body))).toBe(false);
    const home = rang.filter((x) => /回老家/.test(x.title)), back = rang.filter((x) => /返程/.test(x.title));
    expect(home.map((x) => `${x.at} ${x.title}`)).toEqual(expect.arrayContaining(['2027-02-05T04:30 今天回老家']));
    expect(home.map((x) => x.body).join('')).toContain('你 5 点半走');
    for (const x of [...home, ...back].filter((y) => /^今天/.test(y.title))) expect(x.body, x.title).not.toMatch(/你 (6 点 40|22 点|7 点半)/);
    expect(back.length).toBeGreaterThan(0);
    // 首页头一句和那天的提醒打头是同一句
    vi.setSystemTime(new Date('2027-01-18T05:00'));
    const { tripsOf } = await import('../src/services/talk'), s = (await tripsOf('2027-01-18'))['2027-01-18']?.s ?? '', { avoidLeft } = await import('../src/domain/drive');
    expect(rang.find((x) => x.at.startsWith('2027-01-18') && /跑长途/.test(x.body))?.body).toContain(avoidLeft(s, Number(daily.slice(0, 2))).slice(0, 12));
  }, 300_000);
});

describe('第三十三批第 5 组：通知句子（5.11）', () => {
  it('是个日子才说「是」：应景的全是，要去做的事都不是', () => {
    for (const s of seasons(FROM, true)) expect(isDay(s.name), s.name).toBe(true);
    for (const n of ['奶奶的农历生日', '外公忌日', '三七', '外公的百日', '结婚纪念日', '领证一周年', '在一起满 100 天', '宝宝满月', '果果周岁', '观音菩萨神诞', '还款日', '预产期']) expect(isDay(n), n).toBe(true);
    for (const n of ['交物业费', '车险到期', '出差', '回老家', '烧七', '搬家', '签约']) expect(isDay(n), n).toBe(false);
    expect([leftSay('交物业费', 1, true), leftSay('外公忌日', 0, true)]).toEqual(['明天交物业费', '今天是外公忌日']);
  });
  it('周日那条：同一天两件，日子说「也是」，事情说「还要」', () => {
    const own = [{ name: '冬至', date: '2026-12-28' }, { name: '交物业费', date: '2026-12-28' }, { name: '奶奶的农历生日', date: '2026-12-30' }, { name: '你记下的事', date: '2026-12-31' }];
    expect(weekNotes('2026-12-27', own.slice(0, 3), Array.from({ length: 8 }, (_, i) => ({ d: plus('2026-12-27', i) })) as never)[0].body).toBe('周一是冬至，还要交物业费，周三是奶奶的农历生日。');
    expect(weekNotes('2026-12-27', own.slice(3), Array.from({ length: 8 }, (_, i) => ({ d: plus('2026-12-27', i) })) as never)[0].body).toBe('周四有件你记下的事。');
  });
});

describe('初一、十五几点说，自己能改（r05h）', () => {
  const moons = [{ name: '初一', date: '2027-01-08', lunar: '腊月初一' }], days = digestOf('2027-01-06', 5);
  it('改过的照那个钟点响，不并到 8 点去；没改的照旧', () => {
    const at = (r: object) => notices({ moon: true, moonAm: true, ...r }, '2027-01-06T12:00', { days, picked: [], moons, home: [] }).map((n) => n.at);
    expect(at({})).toEqual(['2027-01-07T20:00', '2027-01-08T08:00']);
    expect(at({ moonAt: '23:30', moonAmAt: '06:00' })).toEqual(['2027-01-07T23:30', '2027-01-08T06:00']);
    const two = notices({ moon: true, moonAt: '23:30', ya: true }, '2027-01-06T12:00', { days, picked: [], moons, yas: [{ ...moons[0], lunar: '腊月初二' }], home: [] }).map((n) => n.at);
    expect(two).toEqual(['2027-01-07T20:00', '2027-01-07T23:30']);
  });
  it('存着的钟点认格式，乱的不收', () => {
    localStorage.setItem('huangli.remind.v1', JSON.stringify({ moon: true, moonAt: '23:30', moonAmAt: '25:00' }));
    expect([readRemind().moonAt, readRemind().moonAmAt]).toEqual(['23:30', undefined]);
  });
  it('订到日历的那份跟着改；钟点不对的不给', () => {
    const cal = (q: string) => calendarOf(new URLSearchParams(q), new Date('2027-01-01T00:00:00Z'));
    expect(cal('k=moon&mt=23:30')).toContain('TRIGGER:-PT30M');
    expect(cal('k=moon')).toContain('TRIGGER:-PT4H');
    expect(cal('k=moon&mt=9')).toBeNull();
  });
});

describe('约 TA：提醒、点进来、复制出去说同一件（N23h-4）', () => {
  const day = (date: string, ren: string) => ({ date, chong: false, items: [{ kind: 'ren', word: ren }, { kind: 'men', word: '顺' }] }) as never;
  it('住一起的，一年里每个周四', () => {
    let n = 0;
    for (let i = 0; i < 52; i++) {
      const thu = plus('2026-12-24', i * 7), ds = [0, 1, 2, 3].map((k) => plus(thu, k)), a = ds.map((d) => day(d, '顺')), b = ds.map((d) => day(d, '照常'));
      const [x] = duoWeekends(a, b, '老公');
      if (!x || /过年|周年/.test(x.title)) continue;
      const k = ds.indexOf(x.date), look = duoSay(a[k], b[k], '老公', '那天'), act = /看场电影|做顿好的|转转|商量|吃顿好的/.exec(look)?.[0];
      if (!act) continue;
      n++;
      expect(x.title, look).toContain(act);
      expect(askOut(x.date, '周六', ['酉'], '老公', look)).toContain(act === '商量' ? '商量' : act);
      expect(x.title).not.toMatch(/老公|一起一起/);
    }
    expect(n).toBeGreaterThan(30);
  });
});

describe('开通、存一份', () => {
  it('马币那行带内层括号，也拆得出两档（r21h-7）', () => {
    for (const x of priceRows(priceText('MY'))) expect(x[1]).toMatch(/马币（令吉）|RM/);
    expect(priceRows(priceText('MY'))[0][1]).toMatch(/每月约 2\.50 美元$/);
  });
  it('每天一句设在晚上的，除夕前一晚照样说今晚备什么；办事要缓的那天，桌面不给钟点（14h-2）', async () => {
    const { widgetJson } = await import('../src/services/remind');
    localStorage.clear();
    const day = { ...digestOf('2027-02-05', 1)[0] }, eve = { at: '2027-02-04T20:00', title: '明天是除夕', body: '春联、红包今晚找出来。', hash: '#/today', rank: 2 as const };
    const [x] = notices({ daily: '21:00' }, '2027-02-04T10:00', { days: [day], picked: [], more: [eve] });
    expect(x.title).toBe('明天是除夕'); expect(x.body).toMatch(/^春联、红包今晚找出来。/);
    const h = (hold?: true) => JSON.parse(widgetJson([{ ...day, h: '9–11 点' }], day.d, [], () => '', undefined, [{ d: day.d, say: '', brief: '', t: 'x', key: '', ...(hold ? { hold } : {}) }])).days[0].h;
    expect([h(), h(true)]).toEqual(['9–11 点', '']);
  });
  it('存一份：只列真有的，记着的日子叫出名字；从文件拿回来看到的一样（05h-10）', () => {
    localStorage.clear();
    localStorage.setItem('huangli.kept.v1', JSON.stringify({ 表白: [{ name: '表白', date: '2027-01-10' }], 穿耳洞: [{ name: '穿耳洞', date: '2027-01-12' }] }));
    localStorage.setItem('huangli.ta.v1', JSON.stringify({ name: '学长', birth: '2004-05-06' }));
    const xs = ['「今天和 TA」记的学长', '记着的日子：表白、穿耳洞'];
    expect(mineLines()).toEqual(xs);
    expect(readKeepFile(exportAll())!.lines).toEqual(xs);
  });
  it('宜的那件今天好钟点过了，首页也说「大事另挑日子」，和早上那条通知一个意思（2027-02-21 出远门 5–7 点）', () => {
    const f = { date: '2027-02-21', ji: [] as string[] }, t = { say: '今天适合陪陪爸妈：给爸妈打个电话，多聊几句。' }, yi = ['出行远行'], tiers = { chuxing: '次吉', banjia: '凶' } as never;
    expect(leadLine(t, f, yi, tiers, '今天')).not.toContain('大事');
    expect(leadLine(t, f, yi, tiers, '今天', { gone: ['chuxing'] })).toContain('大事');
  });
});
