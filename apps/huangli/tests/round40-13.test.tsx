/**
 * 第三十三批第 13 组：没把网页加到主屏幕、一年只用几回的人，靠手机日历叫回来。
 * 虚构资料：属牛 1998-01-15（立春前）；妈妈 1963-09-12。
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { leafAnswer } from '../server/almanac';
import { feedAnswer } from '../server/ical';
import { HUSH_KEY } from '../src/domain/secret';
import { leafDay } from '../src/domain/leafDay';
import { talkOf } from '../src/domain/talk';
import { leadLine } from '../src/domain/todayLead';
import { icsCalendar } from '../src/domain/ics';
import { guonian } from '../src/domain/guonian';
import { deliverIcs } from '../src/ui/AddToCalendar';
import worker from '../worker/index';
import { setup } from './one-voice/kit';

process.env.TZ = 'Asia/Shanghai';

const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

/** 放进日历那一下：下载的文件名和原文（折行接回去）。 */
const saved: { name: string; text: string }[] = [];
const take = () => {
  saved.length = 0;
  let last: Blob | undefined;
  URL.createObjectURL = (b) => { last = b as Blob; return 'blob:x'; };
  URL.revokeObjectURL = () => {};
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { const name = this.download, r = new FileReader(); r.onload = () => saved.push({ name, text: String(r.result).replace(/\r\n /g, '') }); r.readAsText(last!); });
};
const file = async () => { await vi.waitFor(() => expect(saved.length).toBeGreaterThan(0)); return saved.at(-1)!; };
afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); location.hash = ''; vi.restoreAllMocks(); vi.useRealTimers(); });

describe('第 8 条：瞒着的事，下载的文件名也不写', () => {
  const day = (title: string, e: string, n = '') => [{ title, date: '2027-01-05', url: `https://x.test/#/pick?e=${e}&d=2027-01-05&from=cal${n && `&n=${encodeURIComponent(n)}`}` }];
  it('辞职、看病：标题、文件名、那句回话都写「你记下的事」；真名只在备注里', async () => {
    take();
    for (const [name, e] of [['辞职', 'shangren'], ['复查', 'qiuyi']]) {
      const say = await deliverIcs(day(name, e, name), name), f = await file();
      expect(f.name).toBe('你记下的事.ics');
      expect(say).toContain('「你记下的事.ics」');
      expect(say + f.name).not.toContain(name);
      expect(f.text).toMatch(new RegExp(`SUMMARY:你记下的事\\r\\nDESCRIPTION:${name}`));
      saved.length = 0;
    }
  });
  it('自己勾了「不写是什么事」的一样；没瞒的照写事名；一次放几天的叫法本来就不说破，照旧', async () => {
    take();
    localStorage.setItem(HUSH_KEY, JSON.stringify(['搬家']));
    await deliverIcs(day('搬家（上吉）', 'banjia'), '搬家');
    expect((await file()).name).toBe('你记下的事.ics');
    saved.length = 0;
    await deliverIcs(day('入职', 'shangren', '入职'), '入职');
    expect((await file()).name).toBe('入职.ics');
    saved.length = 0;
    await deliverIcs([...day('辞职', 'shangren', '辞职'), ...day('理发', 'titou')], '定好的日子');
    expect((await file()).name).toBe('定好的日子.ics');
  });
});

describe('N34h-1：日历里那句和首页大字不打架（往后 400 天，没填生日的那份订阅）', () => {
  const leaves = new Map<string, ReturnType<typeof leafAnswer>>(), leaf = (d: string) => leaves.get(d) ?? (leaves.set(d, leafAnswer(d)), leaves.get(d)!);
  it('首页说大事另挑的，日历也说大事；不点两件的名就完；后面不替别的事打包票', () => {
    const FROM = '2026-12-24', bad: string[] = [];
    let big = 0;
    for (let i = 0; i < 400; i += 34) {
      const from = plus(FROM, i), ics = feedAnswer('/api/almanac/cal.ics', new URLSearchParams({ k: 'day' }), new Date(`${from}T02:00:00Z`), leaf)!.body.replace(/\r\n /g, '');
      for (const v of ics.split('BEGIN:VEVENT').slice(1)) {
        const [, y, m, d] = /DTSTART;VALUE=DATE:(\d{4})(\d\d)(\d\d)/.exec(v)!, date = `${y}-${m}-${d}`, l = leaf(date);
        const cal = `${/SUMMARY:(.*)/.exec(v)![1]}｜${/DESCRIPTION:(.*)/.exec(v)?.[1] ?? ''}`.split('\\n').filter((x) => !/^http/.test(x)).join('').replace(/\\,/g, ',');
        const home = leadLine(talkOf(leafDay(l), undefined), l, l.yi, l.tiers, '今天');
        const nian = /除夕|大年初一|正月初[二三]/.test(cal); // 过年四天日历只说过年的事
        if (/别的不|不用操心|不用多想|别的.{0,4}照常/.test(cal)) bad.push(`${date} 打包票｜${cal}`);
        if (/大事(最好)?(另挑|别专门挑)/.test(home) && !nian) { big++; if (!/大事/.test(cal)) bad.push(`${date} 首页说大事另挑，日历没说｜首页：${home}｜日历：${cal}`); }
        if (/(^|。|｜)大事(另挑日子|换一天|往后放一放|不赶今天|别排今天)。/.test(cal) && /还能办/.test(home)) bad.push(`${date} 日历说大事别挑，首页说能办｜首页：${home}｜日历：${cal}`);
      }
    }
    expect(bad).toEqual([]);
    expect(big).toBeGreaterThan(180); // 真比到了：400 天里首页有两百来天这么说
  });
});

/** 换到这一刻看，只留这几样资料；接口走真的服务器函数。 */
const at = (t: string, ls: Record<string, unknown> = {}) => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${t}:00+08:00`)); localStorage.clear(); sessionStorage.clear();
  for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
};
const OX = { cur: 0, sets: [{ name: '我家', birth: '1998-01-15', single: true }] };

describe('N34h-3：一件事只响一回；头一声不等到腊八', () => {
  beforeAll(setup);
  const daily = async (eve: boolean) => (await import('../src/services/pickedIcs')).dailyIcs(eve), FEST = /腊八|尾牙|小年|除夕|初[一二三五七八九]|元宵/;
  /** 这条说的是哪一天：前一晚那种放在前一天那一格。 */
  const said = (xs: Awaited<ReturnType<typeof daily>>, eve: boolean) => xs.filter((x) => /-daily$/.test(x.uid ?? '') && !/说完了/.test(x.title)).map((x) => ({ d: eve ? plus(x.date, 1) : x.date, t: `${x.title}。${x.note ?? ''}` }));
  it('过年安排放过的：晚上那种那几天不放；早上那种不说节日，除夕到初三不放', async () => {
    const put = { 'huangli.jia.v2': OX, 'huangli.nextask.v1': { 历年: '2027' } };
    at('2027-01-12T09:00', put);
    const days = new Set(guonian('2027-01-12').rows.map((x) => x.date)), eve = said(await daily(true), true), am = said(await daily(false), false);
    expect(eve.length).toBeGreaterThan(15);
    expect(eve.filter((x) => days.has(x.d))).toEqual([]);
    expect(am.filter((x) => days.has(x.d)).map((x) => x.d)).toContain('2027-01-15'); // 早上那种那天照说，只是不提腊八
    expect(am.filter((x) => FEST.test(x.t) && days.has(x.d))).toEqual([]);
    expect(am.filter((x) => x.d >= '2027-02-05' && x.d <= '2027-02-08')).toEqual([]);
  }, 60_000);
  it('没放过的照旧说节日；先放了每天一句再放过年安排，晚上那种盖住的几天只列着、不再响', async () => {
    at('2027-01-12T09:00', { 'huangli.jia.v2': OX });
    expect(said(await daily(true), true).find((x) => x.d === '2027-01-15')!.t).toContain('腊八');
    const { guonianIcs } = await import('../src/services/guonian'), g = guonian('2027-01-12');
    expect(guonianIcs(g, g.rows, {}, '2027-01-12').every((x) => !x.quiet)).toBe(true);
    localStorage.setItem('huangli.dailycal.v1', JSON.stringify({ eve: true, to: '2027-01-23', picks: [] }));
    expect(guonianIcs(g, g.rows, {}, '2027-01-12').filter((x) => x.quiet).map((x) => x.title)).toEqual(['腊八', '尾牙']);
    localStorage.setItem('huangli.dailycal.v1', JSON.stringify({ eve: false, to: '2027-01-23', picks: [] }));
    expect(guonianIcs(g, g.rows, {}, '2027-01-12').every((x) => !x.quiet)).toBe(true); // 早上那种不是同一个钟点
  }, 60_000);
  it('除夕前 35 天先说一声：当天上午 10 点，和 App 的通知同一句，国外的换说法；过了就不放', async () => {
    const { guonianIcs } = await import('../src/services/guonian'), { planned, readRemind } = await import('../src/services/remind');
    const far = (t: string) => { const d = t.slice(0, 10), g = guonian(d); return guonianIcs(g, g.rows, {}, d).find((x) => /^离除夕/.test(x.title)); };
    for (const [tz, words] of [['Asia/Shanghai', /火车票/], ['Europe/London', /寄回家的.*请假/]] as const) {
      const spy = vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({ timeZone: tz, locale: 'zh-CN' } as Intl.ResolvedDateTimeFormatOptions);
      at('2026-12-24T21:00', { 'huangli.remind.v1': { fest: true } });
      await Promise.resolve();
      const x = far('2026-12-24')!;
      expect(x).toMatchObject({ date: '2027-01-01', title: '离除夕还有 35 天', url: expect.stringMatching(/#\/guonian\?k=far&from=cal$/) });
      expect(x.note).toMatch(words);
      expect(icsCalendar([x], new Date(), '过年安排')).toMatch(/DTSTART;VALUE=DATE:20270101[\s\S]*TRIGGER:PT10H/);
      const app = (await planned(readRemind(), [], [])).find((n) => /^离除夕/.test(n.title))!;
      expect(app.body).toBe(`${x.note}点开看过年安排。`);
      spy.mockRestore();
    }
    at('2027-01-01T09:00'); expect(far('2027-01-01')).toBeUndefined();
  }, 60_000);
  it('加到主屏幕：手机日历里放过什么一起带过去，已有的不盖', async () => {
    const { carry, takeCarried } = await import('../src/services/carry');
    at('2026-12-24T21:00', { 'huangli.jia.v2': OX, 'huangli.nextask.v1': { 历年: '2027', 历家: '妈妈12-12', 'ta-off': '2026-12-01' }, 'huangli.dailycal.v1': { eve: true, to: '2027-01-22', picks: ['理发|2027-01-05'] } });
    const { z } = await carry();
    localStorage.clear(); await takeCarried(z);
    expect(JSON.parse(localStorage.getItem('huangli.nextask.v1')!)).toEqual({ 历年: '2027', 历家: '妈妈12-12' }); // 只带日历的记号
    expect(JSON.parse(localStorage.getItem('huangli.dailycal.v1')!)).toEqual({ eve: true, to: '2027-01-22', picks: ['理发|2027-01-05'] });
    localStorage.clear(); localStorage.setItem('huangli.nextask.v1', '{"历年":"2028"}'); await takeCarried(z);
    expect(JSON.parse(localStorage.getItem('huangli.nextask.v1')!)['历年']).toBe('2028');
  });
  it('经 Worker 订阅的节日：选了廿三送灶的，那份只有廿三（原来这一样没转过去）', async () => {
    const env = { ASSETS: { fetch: async () => new Response('{}') }, SUPABASE_URL: '', SUPABASE_ANON_KEY: '', ALLOWED_ORIGINS: '' }, get = async (q: string) => (await worker.fetch(new Request(`https://x.test/api/almanac/cal.ics?k=nian${q}`), env as never)).text();
    expect(await get('')).toMatch(/南方小年/);
    expect(await get('&zao=23')).not.toMatch(/南方小年/);
  }, 60_000);
});

describe('第 7 条：从日历哪条进过年安排，那件就在最前', () => {
  beforeAll(setup);
  const open = async (k: string, t: string) => {
    at(t); location.hash = `#/guonian?k=${k}&from=cal`;
    const { GuonianView } = await import('../src/ui/GuonianView');
    render(<GuonianView />);
    return [...document.querySelectorAll('.guonian > section, .guonian > p')].map((e) => e.textContent!.replace(/[\u200b\u2060]/g, ''));
  };
  it('腊八、尾牙、小年、除夕、初五、初八、初九、元宵：前一晚点开，头一块就是它，下面不再列一遍；不再请他放一遍', async () => {
    const real = fetch; vi.stubGlobal('fetch', async () => { throw new Error('断网'); }); // 断网也先看得到这一件
    for (const s of guonian('2027-01-10').rows.filter((x) => /^(laba|weiya|xiaonian2?|chuxi|chuwu|kaigong|chujiu|yuanxiao)$/.test(x.key))) {
      const eve = plus(s.date, -1), [, first, ...rest] = await open(s.key, `${eve}T20:05`);
      expect(first.startsWith(`明天是${s.name}${Number(s.date.slice(5, 7))}月${Number(s.date.slice(8))}日`), `${s.key}：${first}`).toBe(true); // 名字只写一遍
      expect(first, s.key).toContain(s.what.slice(0, 6));
      expect(rest.join('').includes(`${s.name}${Number(s.date.slice(5, 7))}月${Number(s.date.slice(8))}日`), s.key).toBe(false);
      expect(document.body.textContent, s.key).not.toContain('一次放进手机日历');
      cleanup();
    }
    vi.stubGlobal('fetch', real);
  }, 60_000);
  it('尾牙说几点拜、书上怎么写；没写的照实说', async () => {
    const [, first] = await open('weiya', '2027-01-22T20:05');
    await vi.waitFor(() => expect(document.querySelector('.guonian > section')!.textContent!.replace(/[\u200b\u2060]/g, '')).toMatch(/拜土地公挑 7–9 点/), { timeout: 20_000 });
    expect(first).toMatch(/尾牙专门怎么摆书上没写/);
  }, 60_000);
});
