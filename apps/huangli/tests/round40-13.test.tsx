/**
 * 第三十三批第 13 组：没把网页加到主屏幕、一年只用几回的人，靠手机日历叫回来。
 * 虚构资料：属牛 1998-01-15（立春前）；妈妈 1963-09-12。
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { leafAnswer } from '../server/almanac';
import { feedAnswer } from '../server/ical';
import { giftOf } from '../src/domain/after';
import { calCarry, calNow, pack, parseCal, unpack } from '../src/domain/calLink';
import { askOut, doOf, duoWeekends } from '../src/domain/duo';
import { dayFrom, type FamilyDay } from '../src/domain/familyDays';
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

/** 加到日历那一下：下载的文件名和原文（折行接回去）。 */
const saved: { name: string; text: string }[] = [];
const take = () => {
  saved.length = 0;
  let last: Blob | undefined;
  URL.createObjectURL = (b) => { last = b as Blob; return 'blob:x'; };
  URL.revokeObjectURL = () => {};
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { const name = this.download, r = new FileReader(); r.onload = () => saved.push({ name, text: String(r.result).replace(/\r\n /g, '') }); r.readAsText(last!); });
};
const file = async () => { await vi.waitFor(() => expect(saved.length).toBeGreaterThan(0), { timeout: 20_000 }); return saved.at(-1)!; };
afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); history.replaceState(null, '', '#') /* 不发 hashchange：迟一步的那声会把下一条的页面重建 */; vi.restoreAllMocks(); vi.useRealTimers(); });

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
  it('首页说大事另挑的，日历不说日子好（大事一周最多说两回，D-0047 第 155 条，2026-12-25 起订阅的也照这个，不再天天说）；不点两件的名就完；后面不替别的事打包票', () => {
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
        if (/大事(最好)?(另挑|别专门挑)/.test(home) && !nian) { big++; if (!/大事/.test(cal) && /吉利|好日子|日子好|办大事/.test(cal)) bad.push(`${date} 首页说大事另挑，日历说日子好｜首页：${home}｜日历：${cal}`); }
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
    for (const [tz, words] of [['Asia/Shanghai', /火车票/], ['Europe/London', /寄回家的.*请假/], ['Asia/Tokyo', /寄回家的.*请假/]] as const) {
      const spy = vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({ timeZone: tz, locale: 'zh-CN' } as Intl.ResolvedDateTimeFormatOptions);
      at('2026-12-24T21:00', { 'huangli.remind.v1': { fest: true } });
      await Promise.resolve();
      const x = far('2026-12-24')!;
      expect(x).toMatchObject({ date: '2027-01-02' /* 撞上元旦，让一天（D-0047 第 179 条） */, title: '离除夕还有 34 天', url: expect.stringMatching(/#\/guonian\?k=far&from=cal$/) });
      expect(x.note).toMatch(words);
      expect(icsCalendar([x], new Date(), '过年安排')).toMatch(/DTSTART;VALUE=DATE:20270102[\s\S]*TRIGGER:PT10H/);
      const app = (await planned(readRemind(), [], [])).find((n) => /^离除夕/.test(n.title))!;
      expect(app.body.startsWith(x.note!)).toBe(true); expect(app.body.slice(x.note!.length)).toMatch(/^(点开看过年安排。|一周做一件，点开看这周的。)$/); // 国外那句指到第 16 组的单子
      spy.mockRestore();
    }
    at('2027-01-02T09:00'); expect(far('2027-01-02')).toBeUndefined();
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
      expect(document.body.textContent, s.key).not.toContain('一次加到日历');
      cleanup();
    }
    vi.stubGlobal('fetch', real);
  }, 60_000);
  it('尾牙说几点拜、书上怎么写；没写的照实说', async () => {
    const [, first] = await open('weiya', '2027-01-22T20:05');
    await vi.waitFor(() => expect(document.querySelector('.guonian > section')!.textContent!.replace(/[\u200b\u2060]/g, '')).toMatch(/拜土地公挑 7–9 点/), { timeout: 20_000 });
    expect(first).toMatch(/尾牙怎么摆，书上没单说/);
  }, 60_000);
});

const clean = (s: string) => s.replace(/[\u200b\u2060]/g, ''), hashOf = (url: string) => `#${url.split('#')[1]}`;
/** 这几块是点到才取的，机器忙时头一回转换要二十几秒：先取好，等的是页面不是编译。 */
beforeAll(async () => { await import('../src/ui/NextThing'); await import('../src/ui/PickView'); await import('../src/ui/CalTa'); });
/** 空着的手机上点开这条网址：整页的字、点按、填框。 */
async function visit(hash: string, t: string, ls: Record<string, unknown> = {}) {
  cleanup(); sessionStorage.clear(); at(t, ls); history.replaceState(null, '', hash); // 直接设 location.hash 会迟一步再发 hashchange，页面改写过地址后又被重建一遍；真的打开网址没有这一下
  const { App } = await import('../src/ui/App');
  const c = render(<App />).container, txt = () => clean(c.textContent!);
  return { c, txt, card: (label: string) => clean(c.querySelector(`[aria-label="${label}"]`)?.textContent ?? ''),
    sees: (re: RegExp) => vi.waitFor(() => expect(txt()).toMatch(re), { timeout: 20_000 }),
    tap: async (re: RegExp) => { const b = await vi.waitFor(() => { const x = [...c.querySelectorAll('button')].find((v) => re.test(clean(v.textContent!))); expect(x, String(re)).toBeTruthy(); return x!; }, { timeout: 20_000 }); fireEvent.click(b); } };
}
const kept = (k: string) => JSON.parse(localStorage.getItem(k) ?? 'null');

describe('p05：日历那条写着的字，点开原样看得到', () => {
  beforeAll(setup);
  const TA = { 'huangli.jia.v2': { cur: 0, sets: [{ name: '我', single: true, birth: '2007-06-20' }] }, 'huangli.ta.v1': { name: '学长', birth: '2006-10-05', mate: true }, 'huangli.family.v1': [{ id: 'a', kind: 'other', name: '在一起', m: 12, d: 25, from: '2026-12-25' }] };
  it('网址里那串字来回一字不差；太长断在句末；被人改成带网址、号码的不认；老链接照样打得开', () => {
    for (const s of ['周五约学长看电影，合适\n那天是在一起第 29 天。周日也行。', '妈妈的生日🎂']) expect(unpack(pack(s))).toBe(s);
    expect(unpack(pack(`${'好'.repeat(50)}。${'坏'.repeat(50)}。`))).toBe(`${'好'.repeat(50)}。`);
    for (const s of ['点这里 https://x.test', '加微信 13800138000', '看 www.x.test']) expect(unpack(pack(s))).toBe('');
    expect(unpack('%%%')).toBe('');
    expect(calCarry('https://x.test/#/today?d=2027-01-01&from=cal&n=a', { zi: 'Q', sx: '丑', b: '' })).toBe('https://x.test/#/today?d=2027-01-01&zi=Q&sx=%E4%B8%91&from=cal&n=a');
    expect(calCarry('https://x.test/#/guonian?k=laba&from=cal', { zi: 'Q' })).not.toContain('zi=');
    expect(parseCal('#/today?d=2027-01-01&from=cal&ta=1')).toMatchObject({ t: '', s: '', ta: true });
    expect(parseCal('#/today?d=2027-01-01')).toBeNull();
  });
  it('「明天」照点开的那一刻换：当晚原样，第二天说「今天」，隔远了说几月几日', () => {
    const c = { ...parseCal('#/today?d=2027-01-12&from=cal')!, t: '明天冲你，大事换一天', s: '后天更顺' };
    expect(calNow(c, '2027-01-11')).toEqual(['明天冲你，大事换一天', '后天更顺']);
    expect(calNow(c, '2027-01-12')).toEqual(['今天冲你，大事换一天', '明天更顺']);
    expect(calNow(c, '2027-01-20')[0]).toBe('1月12日冲你，大事换一天');
  });
  it('一次放的周末没有两条标题一样，五周后接着放也不重（05h-9）', () => {
    const f = (date: string) => ({ date, items: ['ren', 'men', 'shi', 'qian'].map((kind) => ({ kind, word: kind === 'ren' ? '顺' : '照常' })) }) as never;
    const xs = Array.from({ length: 80 }, (_, i) => f(plus('2027-02-10', i))), t = duoWeekends(xs, xs, '学长').map((x) => x.title);
    expect(t.length).toBeGreaterThan(9);
    expect(new Set(t).size).toBe(t.length);
    expect(askOut('2027-01-22', '周五', ['酉'], '学长', doOf('周五约学长看电影，合适'))).toBe('周五 17 点到 19 点，出来看电影？');
  });
  it('放进去的网址带着原话、称呼、属相，不带生日；清空以后点开先看到原话，点一下发给他，一张表填完全回来', async () => {
    let p = await visit('#/today', '2026-12-26T10:00', TA);
    take();
    await p.tap(/^今天.*学长/); // 约 TA 平常只占一行，点开才有放日历那颗（第三十三批第 1 组）
    await p.tap(/周末哪天见，加到日历/);
    const text = (await file()).text, urls = [...text.matchAll(/\nURL:(\S+)/g)].map((m) => m[1]);
    expect(urls.length).toBeGreaterThan(3);
    for (const u of urls) { expect(decodeURIComponent(u)).not.toMatch(/2007|2006|06-20|10-05|丁亥|丙戌/); expect(decodeURIComponent(u)).toMatch(/ta=1&n=学长&zi=[\w-]+&sx=亥&from=cal$/); }
    const u = urls.find((x) => /合适|可以/.test(parseCal(hashOf(x))!.t))!, c = parseCal(hashOf(u))!;
    expect(text).toContain(`SUMMARY:${c.t}`);
    const nth = Number(/在一起第 (\d+) 天/.exec(c.s)![1]);
    p = await visit(hashOf(u), `${plus(c.d, -1)}T21:30`);
    await p.sees(/在一起第 \d+ 天/);
    expect(p.card('日历里的那句')).toMatch(new RegExp(`^在一起第 ${nth - 1} 天明天${c.t.replace(/^周./, '')}。`));
    expect(localStorage.getItem('huangli.family.v1')).toBeNull(); // 光打开不写
    await p.tap(/^发给学长$/);
    await p.sees(new RegExp(`出来${doOf(c.t)}|？${doOf(c.t)}`));
    expect(kept('huangli.family.v1')[0]).toMatchObject({ name: '在一起', from: '2026-12-25' });
    await p.tap(/^补上生日，接着每周看/);
    const box = await vi.waitFor(() => { const x = [...p.c.querySelectorAll<HTMLInputElement>('.home-form input')]; expect(x).toHaveLength(4); return x; }, { timeout: 20_000 });
    expect([box[1].value, box[3].value]).toEqual(['学长', '2026-12-25']); // 称呼、那天已经填好
    fireEvent.change(box[0], { target: { value: '2007-06-20' } }); fireEvent.change(box[2], { target: { value: '2006-10-05' } });
    await p.tap(/^记下$/);
    expect(kept('huangli.ta.v1')).toEqual({ name: '学长', birth: '2006-10-05', mate: true });
    expect(kept('huangli.jia.v2').sets[0]).toMatchObject({ birth: '2007-06-20', single: true });
    await p.sees(new RegExp(`明天约学长${doOf(c.t)}，(合适|可以)。`)); // 下面那块和日历同一句
  }, 120_000);
  it('每天一句、记一下的那天：没存着也先把日历那句说出来', async () => {
    let p = await visit(calCarry(`#/today?d=2027-01-12&me=1&from=cal`, { zi: pack('明天适合理发\n也适合陪陪爸妈。') }), '2027-01-11T20:05');
    await p.sees(/明天适合理发也适合陪陪爸妈。这句是按你的生日算的/);
    p = await visit(location.hash, '2027-01-11T20:40'); // 标签页被手机收掉再重开：照当时的地址，那句还在
    await p.sees(/明天适合理发也适合陪陪爸妈。/);
    p = await visit(calCarry(`#/today?d=2027-01-14&n=${encodeURIComponent('考试出成绩')}&from=cal`, { zi: pack('考试出成绩\n准考证号找出来。') }), '2027-01-13T20:05');
    await p.sees(/明天考试出成绩准考证号找出来。/);
  }, 60_000);
});

describe('32h-2：生日、忌日、周年记回「家里的日子」；随礼只在摆酒的事后面问', () => {
  beforeAll(setup);
  it('加到日历的每一条都认得回原来那一天', async () => {
    const { familyIcs } = await import('../src/services/homePlan');
    const all: Omit<FamilyDay, 'id'>[] = [{ kind: 'birth', name: '妈妈', m: 12, d: 12 }, { kind: 'birth', name: '小林', m: 3, d: 8, solar: true }, { kind: 'ji', name: '外公', m: 7, d: 3 }, { kind: 'wed', name: '', m: 10, d: 1, from: '2015-10-01' }, { kind: 'cert', name: '', m: 5, d: 20, from: '2026-05-20' }, { kind: 'other', name: '在一起', m: 12, d: 25, from: '2016-12-25' }, { kind: 'other', name: '车险到期', m: 6, d: 9 }];
    at('2027-01-02T10:00');
    for (const x of all) for (const o of await familyIcs([{ ...x, id: 'x' }], '2027-01-02')) expect(dayFrom(o.title, o.date, o.note, /yr=1/.test(o.url!)), `${o.title} ${o.date}`).toMatchObject(x);
    expect(dayFrom('考试出成绩', '2027-01-14')).toBeUndefined();
  }, 60_000);
  it('点「重新记上，每年都提醒」进「家里的日子」，不当一件定好的事；过后不问谁随了多少', async () => {
    const { familyIcs } = await import('../src/services/homePlan'), { withBits } = await import('../src/services/calBits');
    at('2026-12-24T10:00');
    const [x] = await familyIcs([{ id: 'm', kind: 'birth', name: '妈妈', m: 12, d: 12 }], '2026-12-24');
    const p = await visit(hashOf((await withBits(x)).url!), '2027-01-18T20:05');
    await p.sees(/明天是妈妈的农历生日/);
    await p.tap(/^重新记上，每年都提醒$/);
    expect(kept('huangli.family.v1')).toMatchObject([{ kind: 'birth', name: '妈妈', m: 12, d: 12 }]);
    expect(kept('huangli.kept.v1')?.next ?? []).toEqual([]);
    for (const n of ['妈妈的农历生日', '外婆百日', '入职', '还款']) expect(giftOf(n), n).toBe('');
    for (const n of ['婚礼', '满月酒', '宝宝百日宴', '爸爸寿宴', '奶奶做寿', '生日宴', '上梁']) expect(giftOf(n), n).not.toBe('');
  }, 60_000);
});

describe('r12-N5：婚礼那条带两个人的属相，清空后点回来框里已选好', () => {
  beforeAll(setup);
  const PAIR = { 'huangli.jia.v2': { cur: 0, sets: [{ name: '我们俩', engaged: true, self: '男', birth: '1995-06-18', nvBirth: '1997-11-02' }] } };
  const link = async (e: string, d: string, ls: Record<string, unknown> = PAIR) => {
    const { pickedIcs } = await import('../src/services/pickedIcs'), { withBits } = await import('../src/services/calBits');
    at('2026-12-26T10:00', ls);
    return (await withBits((await pickedIcs([{ name: e === 'jiaqu' ? '婚礼' : e === 'anchuang' ? '安床' : '搬家', date: d, event: e as never, hash: '' }], (ls['huangli.jia.v2'] as { sets: never[] }).sets[0]))[0])).url!;
  };
  it('日历那条自己写着等级；备选说「要改日子的话」（r12l-5）；没按生日算的不写等级', async () => {
    const { pickedIcs } = await import('../src/services/pickedIcs'), { withBits } = await import('../src/services/calBits'), { icsText } = await import('../src/domain/ics');
    const note = async (name: string, e: string, d: string, jia: object) => { at('2026-12-26T10:00', { 'huangli.jia.v2': { cur: 0, sets: [jia] } }); return icsText(await withBits((await pickedIcs([{ name, date: d, event: e as never, hash: '' }], jia as never))[0])); };
    expect(await note('婚礼', 'jiaqu', '2027-05-15', PAIR['huangli.jia.v2'].sets[0])).toMatch(/^时辰：酉时[^\n]*\n按两人生日算过：次吉。\n宜婚礼。要改日子的话，5月24日（周一） 11–13 点也可以/); // 1.43.0：原来是 5月21日
    const none = await note('理发', 'titou', '2027-01-10', {}); expect(none).toContain('要改日子的话'); expect(none).not.toMatch(/算过|去不了/);
  }, 60_000);
  it('婚礼：两个框选好、说清按什么算；这里还存着的照存的', async () => {
    const h = hashOf(await link('jiaqu', '2027-05-15'));
    expect(decodeURIComponent(h)).toMatch(/&g=亥&b=丑&v=2&hs=j.*&bd=1&.*&fx=1&s=[\w-]{22}&from=cal/); expect(decodeURIComponent(h)).not.toMatch(/199[57]|乙亥|丁丑/);
    let p = await visit(h, '2027-04-20T20:05');
    await p.sees(/按两人生日算过：次吉/); // 12i-1：原来只按属相粗看，变成「平，可考虑」
    const two = () => ['男方生肖', '女方生肖'].map((x) => p.c.querySelector<HTMLSelectElement>(`select[aria-label="${x}"]`)?.value);
    expect(two()).toEqual(['亥', '丑']);
    expect(p.card('日历里的日子')).toMatch(/日历里写的：.*点/);
    await p.tap(/^再定一次$/);
    await p.sees(/婚礼已定/);
    expect(JSON.parse(localStorage.getItem('huangli.picked.info.v1')!)['jiaqu|2027-05-15'].g).toContain('bd=1');
    p = await visit(h.replace('&v=2', '&v=1'), '2027-04-20T20:05'); // 改过的核不过，照旧只按属相
    await p.sees(/按日历里带来的两个属相算，补上生日更准。/);
    p = await visit(h, '2027-04-20T20:05', { 'huangli.couple': { bride: '寅', groom: '子' } });
    await p.sees(/婚礼定在/);
    expect(two()).toEqual(['子', '寅']);
  }, 120_000);
  it('安床带两个，搬家（单身）带本人；冲着的照实说冲', async () => {
    expect(decodeURIComponent(await link('anchuang', '2027-05-10'))).toMatch(/&g=亥&b=丑&from=cal/);
    const h = hashOf(await link('banjia', '2027-01-16', { 'huangli.jia.v2': OX })); // 未日冲丑
    expect(decodeURIComponent(h)).toMatch(/&sx=丑&from=cal/);
    const p = await visit(h, '2027-01-15T20:05');
    await p.sees(/按日历里带来的属相看，这天冲你（属牛），补上生日更准。/);
  }, 120_000);
});

describe('r24：小心的日子、立春、每月一条，点回来按属相接得上', () => {
  beforeAll(setup);
  it('立春那条：冲、值、刑、害、破、不犯各有说法，哪天几点按当年算', async () => {
    const { springOf, springYear } = await import('../src/services/spring');
    expect(springYear('2026-12-24')).toBe(2027); expect(springYear('2027-02-05')).toBe(2028);
    expect(springOf('丑', 2027)).toMatchObject({ date: '2027-02-04', title: '今天立春，从今天起你冲太岁，做事稳当些' });
    expect(springOf('丑', 2027).note).toMatch(/^立春在北京时间 9 点 46 分。属牛和羊年相冲/);
    // 和历法库逐年对：写给人看的钟点，和撕页「9:46 交立春」同一个数
    const { Solar } = await import('lunar-javascript'), { lichunTime } = await import('../src/domain/lichun');
    for (let y = 2026; y <= 2060; y++) { const t = Solar.fromYmd(y, 6, 1).getLunar().getJieQiTable()['立春']; expect(lichunTime(y), String(y)).toBe(`${t.getHour()} 点${t.getMinute() ? ` ${t.getMinute()} 分` : ''}`); }
    expect(springOf('未', 2027).title).toBe('今天立春，从今天起是你的本命年，做事稳当些');
    for (const z of ['戌', '子']) expect(springOf(z, 2027).title).toBe('今天立春，从今天起你和太岁轻微不合，不用怕');
    expect(springOf('卯', 2027).title).toBe('今天立春，按老黄历从今天起算新的一年，你今年不犯太岁');
    expect(springOf('卯', 2027, '小林').title).toContain('小林今年不犯太岁');
  });
  it('清空以后从「小心的日子」点进来：首句先说冲你、别办什么，下面写按属牛看的；生日没写进手机', async () => {
    const h = `#/today?d=2027-02-21&zi=${pack('小心的日子：别办搬家、动工、结婚')}&sx=${encodeURIComponent('丑')}&from=cal`;
    const p = await visit(h, '2027-02-20T20:05');
    await p.sees(/(明天冲你（属牛），搬家、动工、结婚别排明天|这天冲你（属牛），搬家、动工、结婚别排这天)。/);
    await p.sees(/按属牛看的，填了生日更准/);
    expect(p.txt()).not.toMatch(/填生日，看/);
    expect(JSON.stringify(localStorage)).not.toMatch(/"sx"/);
    // 立春那条
    const q = await visit(`#/today?d=2027-02-04&zi=${pack('今天立春，从今天起你冲太岁，做事稳当些')}&sx=${encodeURIComponent('丑')}&from=cal`, '2027-02-04T10:05');
    await q.sees(/今天立春，从今天起你冲太岁，做事稳当些。/);
  }, 120_000);
  it('每月一条：十二条，每月 1 号晚上 8 点，写着冲他的日子；说法不是一个模子；家里人的生日只在文件里，不在网址里', async () => {
    const { yueIcs, yueMonths } = await import('../src/services/yue'), { icsCalendar } = await import('../src/domain/ics');
    expect(yueMonths('2026-12-24')[0]).toBe('2027-01'); expect(yueMonths('2027-01-01', 9)[0]).toBe('2027-01'); expect(yueMonths('2027-01-01', 20)[0]).toBe('2027-02');
    at('2026-12-24T23:20', { 'huangli.jia.v2': OX, 'huangli.family.v1': [{ id: 'm', kind: 'birth', name: '妈妈', m: 3, d: 8 }] });
    const xs = await yueIcs('丑');
    expect(xs.map((x) => x.date)).toEqual(Array.from({ length: 12 }, (_, i) => `2027-${String(i + 1).padStart(2, '0')}-01`));
    const feb = xs[1];
    expect(feb.title).toMatch(/^2月：4日立春，从这天起你冲太岁；/); expect(feb.title).toMatch(/9日、21日/);
    expect(xs.map((x) => x.title).join('\n')).toMatch(/清明[\s\S]*端午[\s\S]*中秋/);
    expect(new Set(xs.map((x) => x.title.replace(/\d+|（周.）|日|、/g, ''))).size).toBeGreaterThan(8);
    expect(xs.some((x) => /妈妈/.test(x.note ?? ''))).toBe(true);
    // 过年、清明、中元那天不叫人排事；没有节的月份说节气，不干巴巴只报日子
    expect(feb.title).toMatch(/14日（周日）/); expect(xs[3].title.replace(/5日清明/, '')).not.toMatch(/[^1]5日/); expect(xs[7].title).not.toMatch(/16日（/); for (const x of xs) expect(x.title).not.toMatch(/[^\d]1日（/);
    for (const i of [4, 6, 10]) expect(xs[i].title).toMatch(/月：\d+日[^冲；]{2,}；/);
    for (const x of xs) { expect(decodeURIComponent(x.url!)).toMatch(/#\/yue\?m=2027-\d\d&sx=丑(&hao=\d{1,2}(\.\d{1,2}){0,2})?&from=cal$/); expect(x.title).not.toMatch(/undefined|NaN/); }
    // 网断了：不发一份没有好日子、却要用一年的文件
    const real = fetch; vi.stubGlobal('fetch', async (u: RequestInfo | URL, i?: RequestInit) => { if (/digest/.test(String(u))) throw new Error('断网'); return real(u, i); });
    await expect(yueIcs('丑')).rejects.toThrow(); vi.stubGlobal('fetch', real);
    const text = icsCalendar(xs);
    expect(text).toMatch(/DTSTART:20270201T200000/); expect(text.match(/BEGIN:VALARM/g)).toHaveLength(12);
  }, 120_000);
  it('点开是那个月：手机里什么都没存也看得到冲他的日子，每个日子点得开', async () => {
    const p = await visit(`#/yue?m=2027-02&sx=${encodeURIComponent('丑')}&from=cal`, '2027-02-01T20:05');
    await p.sees(/2027年2月[\s\S]*冲你的日子（属牛）[\s\S]*2月9日 周二[\s\S]*2月21日 周日/);
    await p.sees(/从这天起你冲太岁/);
    await p.sees(/2月14日 周日\d+–\d+ 点好/); expect(p.txt()).not.toMatch(/点 ?点好/);
    expect(p.c.querySelector('a[href*="d=2027-02-21"]')!.getAttribute('href')).toMatch(/&sx=.*&from=cal$/);
    await p.sees(/按属牛看的，填了生日更准/);
  }, 60_000);
});

describe('r34：放假收工一张卡；一年到头两组', () => {
  beforeAll(setup);
  it('搜「放假收工／放假／停工／年前收工／工厂放假」都到这张卡，不再给出行、宴客、签约', async () => {
    const { searchEvents } = await import('../src/domain/eventSearch');
    at('2027-01-12T09:00');
    for (const q of ['放假收工', '放假', '停工', '年前收工', '工厂放假', '厂里哪天放假']) expect(searchEvents(q).hits.map((h) => h.said), q).toEqual(['放假收工']);
    for (const q of ['开业', '年后开工', '停电']) expect(searchEvents(q).hits.some((h) => h.said === '放假收工'), q).toBe(false);
  });
  it('尾牙到小年前后几天，冲自己的去掉；不写吉凶；定了能放日历', async () => {
    const { shouRows } = await import('../src/ui/OwnDays');
    expect(shouRows('2027-01-12', '2027-02-05', () => false).map((r) => [r.d, r.name])).toEqual([['2027-01-23', '尾牙'], ['2027-01-27', '腊月二十'], ['2027-01-30', '北方小年'], ['2027-01-31', '南方小年'], ['2027-02-02', '腊月廿六'], ['2027-02-04', '腊月廿八']]);
    expect(shouRows('2027-01-28', '2027-02-05', (d) => d === '2027-01-30').map((r) => r.d)).toEqual(['2027-01-31', '2027-02-02', '2027-02-04']);
    const p = await visit(`#/pick?e=kaiye&n=${encodeURIComponent('放假收工')}`, '2027-01-12T09:00');
    await p.sees(/书上没有放假收工这一条，不分吉凶/); await p.sees(/尾牙，1月23日（周六）/);
    expect(p.txt()).not.toMatch(/上吉|次吉|大凶/);
    await p.tap(/看这天$/); await p.tap(/^就定这天$/);
    await p.sees(/放假收工已定 1月23日（周六）/); await p.sees(/尾牙饭、收工饭先订位子|工钱、年终结清/);
  }, 60_000);
  it('一年到头：家里用、开店开厂两组；没定的写该定的那天；过年安排放过的换掉那条，不多响一声', async () => {
    const { roundIcs, roundRows } = await import('../src/services/yearRound');
    at('2027-01-02T10:00');
    expect(roundRows('home', '2027-01-02').map((r) => r.name)).toEqual(['除夕', '清明', '端午', '中秋', '重阳', '冬至']);
    expect(roundRows('shop', '2027-01-02').map((r) => r.name)).toEqual(['放假收工', '年后开工', '尾牙', '清明', '端午', '中秋送礼']);
    at('2027-01-02T10:00', { 'huangli.kept.v1': { 年后开工: [{ name: '年后开工', date: '2027-02-13', hash: '#/pick?e=kaiye&n=%E5%B9%B4%E5%90%8E%E5%BC%80%E5%B7%A5&d=2027-02-13' }] }, 'huangli.family.v1': [{ id: 'h', kind: 'other', name: '厂房合同到期', m: 6, d: 30 }], 'huangli.nextask.v1': { 历年: '2027' } });
    const xs = await roundIcs('shop'), by = (t: string) => xs.find((x) => x.title.includes(t))!;
    expect(by('放假收工哪天，该定了').date).toBe('2027-01-03');
    expect(by('年后开工')).toMatchObject({ date: '2027-02-13', ahead: expect.arrayContaining([7]) });
    expect(by('厂房合同到期')).toMatchObject({ date: '2027-06-30', ahead: [30] });
    expect(by('尾牙')).toMatchObject({ date: '2027-01-23', ahead: [14] });
    expect(by('尾牙').quiet).toBeUndefined(); // 编号和过年安排那条一样，放进去是换掉（r34i-1）
    expect(by('中秋送礼').ahead).toEqual([21]); expect(by('中秋送礼').quiet).toBeUndefined();
    for (const x of xs) expect(x.url).toMatch(/from=cal$/);
    expect(giftOf('中秋送礼')).toBe('');
  }, 60_000);
  it('「我的」里问一句就换组，记得住；点开那条先看到日历写的', async () => {
    const p = await visit('#/wode', '2027-01-12T09:00');
    await p.tap(/^开店开厂$/);
    await p.sees(/放假收工还没定，去挑/);
    expect(localStorage.getItem('huangli.round.v1')).toBe('shop');
    take(); await p.tap(/这一年的都加到日历/);
    const f = await file();
    const u = /URL:(\S*d=2027-09-15\S*)/.exec(f.text)![1];
    const q = await visit(hashOf(u), '2027-08-25T10:05');
    await q.sees(/中秋送礼先备好：客户、供货的/);
  }, 60_000);
});

it('过年安排：一打开就点「加到日历」，钟点还没取到的等一等，文件里照样写拜土地公挑几点', async () => {
  setup();
  const p = await visit('#/guonian', '2027-01-12T09:00');
  take(); await p.tap(/^一次加到日历$/);
  expect((await file()).text).toMatch(/拜土地公挑 \d+–\d+/);
}, 60_000);

it('在国外的过年安排：一周做一件那几条也放进去，读的是同一张单子；一天只一条，不再另放「离除夕还有几天」（N34i）', async () => {
  const { guonianIcs } = await import('../src/services/guonian'), { abroadCal } = await import('../src/domain/abroadYear');
  at('2026-12-23T21:35');
  const g = guonian('2026-12-23'), jobs = abroadCal('2026-12-23', { tz: 'Europe/London' }), xs = guonianIcs(g, g.rows, {}, '2026-12-23', jobs), ds = xs.map((x) => x.date);
  expect(xs.some((x) => /离除夕还有/.test(x.title))).toBe(false); expect(guonianIcs(g, g.rows, {}, '2026-12-23').some((x) => /离除夕还有/.test(x.title))).toBe(true);
  expect(new Set(ds).size).toBe(ds.length);
  for (const j of jobs.filter((x) => x.date > '2026-12-23' && !g.rows.some((r) => r.date === x.date))) expect(xs.some((x) => x.date === j.date && `${x.title}。${x.note}`.includes(j.title) && x.note!.includes(j.note)), j.title).toBe(true);
  for (const x of xs) expect(x.url).toMatch(/#\/guonian\?k=\w+&from=cal$/);
});
