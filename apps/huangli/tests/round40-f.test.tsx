/** 第三十三批第 5 组（r24i、r26i）：每月推的好日子、首页那句、古书出处、订阅日历，各处说成一样。资料全是虚构的。 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { cleanup } from '@testing-library/react';
import { handleAlmanacRequest, leafAnswer } from '../server/almanac';
import { feedAnswer } from '../server/ical';
import { ZODIAC } from '../src/domain/almanacShared';
import worker from '../worker/index';
import { cutAfter } from '../src/domain/cutAfter';
import { dayTip } from '../src/domain/dayTip';
import { inSection, sayHref } from '../src/domain/dianji';
import { jieKey } from '../src/domain/jieQuotes';
import { forMe } from '../src/domain/forMe';
import { whyAsk } from '../src/domain/whyAsk';
import { whyDay } from '../src/domain/whyDay';
import { goodYi } from '../src/domain/plain';
import { leadLine } from '../src/domain/todayLead';
import { yueIcs, yueMonths, yueOf, yueTitle } from '../src/services/yue';
import { homeNow, mineDay } from '../src/services/digest';
import { talkOn } from '../src/services/talk';

process.env.TZ = 'Asia/Shanghai';
const at = (t: string, ls: Record<string, unknown> = {}) => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${t}:00+08:00`)); localStorage.clear(); sessionStorage.clear();
  for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
};
const leaves = new Map<string, ReturnType<typeof leafAnswer>>(), leaf = (d: string) => leaves.get(d) ?? (leaves.set(d, leafAnswer(d)), leaves.get(d)!);
/** 接口走真的服务器函数；同一问只算一次（十二个属相问的多半是同一批日子）。 */
const got = new Map<string, unknown>();
const once = <T,>(k: string, f: () => T): T => (got.has(k) ? got.get(k) as T : (got.set(k, f()), got.get(k) as T));
const digestOn = (d: string) => once(`on:${d}`, () => JSON.parse(feedAnswer('/api/almanac/digest', new URLSearchParams({ on: d }), new Date(`${d}T00:00:00Z`), leaf)!.body) as { hours: object; days: object; ji: string[]; good: unknown[] });
beforeAll(() => {
  vi.stubGlobal('fetch', async (u: string, init?: RequestInit) => {
    const url = new URL(String(u), 'http://x'), on = url.searchParams.get('on')?.split(',');
    if (on) { const xs = on.map(digestOn); return new Response(JSON.stringify({ hours: Object.assign({}, ...xs.map((x) => x.hours)), days: Object.assign({}, ...xs.map((x) => x.days)), ji: xs.flatMap((x) => x.ji), good: xs.flatMap((x) => x.good) })); }
    const body = String(init?.body ?? 'null');
    const a = await once(`${u}|${body}`, () => handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(body) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => false, shareKey: 'k' }));
    return new Response(typeof a.body === 'string' ? a.body : JSON.stringify(a.body), { status: a.status });
  });
});
afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); vi.useRealTimers(); });

const NO = /大事|另挑|换一天|往后放|没有特别宜|冲/;
describe('每月推的好日子，点开那天首页不唱反调（r24i-1：1月17日日历叫办事，首页写「大事另挑日子」）', () => {
  it('往后 14 个月、12 个属相，推的每一天', async () => {
    const bad = new Set<string>(), empty = new Set<string>(); let n = 0;
    for (const day of ['2026-12-24', '2027-03-01']) for (const { zhi } of ZODIAC) {
      await new Promise((r) => setTimeout(r)); // 让一让，不然跑测试的以为卡死了
      at(`${day}T21:00`);
      sessionStorage.setItem('huangli.sx', JSON.stringify({ z: zhi, who: '你', d: '', big: '', t: '' })); // 从日历点进来的，首页按这个属相看
      for (const m of await yueOf(zhi, yueMonths(day, 21))) {
        if (!m.good?.length) empty.add(`${m.ym} ${zhi}`);
        for (const d of m.good!) {
          n++;
          const l = leaf(d), home = homeNow(day), line = leadLine(talkOn(mineDay(l, l.tiers, home))!, l, goodYi(l.yi, l.tiers), l.tiers, '这天', { home });
          if (NO.test(line)) bad.add(`${d} 属${zhi}：${line}`);
        }
        expect(yueTitle(m)).not.toMatch(/undefined|NaN/);
      }
    }
    expect([...bad]).toEqual([]);
    expect(n).toBeGreaterThan(400);
    expect(empty.size).toBeLessThan(24);
  }, 600_000);
  it('填了生日、填了两口子的：按我家算、连那天四格一起看，也不唱反调', async () => {
    for (const jia of [{ name: '我家', birth: '1998-01-15', single: true }, { name: '我家', birth: '1996-08-14', nvBirth: '1998-03-25' }]) {
      at('2026-12-24T21:00', { 'huangli.jia.v2': { cur: 0, sets: [jia] } });
      const { myDigest } = await import('../src/services/digest'), { myTalks } = await import('../src/services/talk');
      const { leafDay } = await import('../src/domain/leafDay');
      for (const m of await yueOf('丑', yueMonths('2026-12-24', 21))) for (const d of m.good!) {
        const xs = await myDigest(false, [leafDay(leaf(d))]), [t] = await myTalks(xs);
        expect(`${d} ${xs[0].yi.length ? '' : '大事另挑日子'}${t.say}`).not.toMatch(NO);
      }
    }
  }, 600_000);
});

/** 首页「为什么」「出处」里带书名的链接，往后 60 天逐日点过去：那一节里都要找得到引的字，星期几、哪一宿、哪一位、哪个月哪一日也在同一行（r26i-1）。 */
const plus = (d: string, n: number) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
describe('书名点过去，那段里找得到引的字（r26i-1）', () => {
  const docs = new Map<string, string>(), read = (d: string) => docs.get(d) ?? docs.set(d, readFileSync(`../../docs/${d}`, 'utf8').replace(/\r\n/g, '\n')).get(d)!;
  const seen = new Set<string>();
  const check = (t: string, where: string) => cutAfter(t, '。；').forEach((s) => s.split(/(《[^《》]+》)/).forEach((name, i, xs) => {
    const href = i % 2 ? sayHref(name, s) : null, quotes = (xs[i + 1] ?? '').match(/「[^「」]+」/g) ?? [];
    if (!href || !quotes.length || seen.has(s)) return;
    seen.add(s);
    const q = new URLSearchParams(href.split('?')[1]); if (!q.get('s')) { miss.add(`${where}｜${s}｜只到封面`); return; }
    const text = read(q.get('d')!), head = q.get('s')!, terms = (q.get('h') ?? '').split(' ').filter(Boolean);
    const L = text.split('\n'), at = L.findIndex((l) => /^#/.test(l) && l.replace(/^#+\s*/, '').trim() === head), end = L.findIndex((l, k) => k > at && /^#/.test(l)), sec = L.slice(at, end).join('\n');
    for (const x of quotes.flatMap((v) => v.slice(1, -1).split('、'))) if (!sec.includes(x)) miss.add(`${where}｜${s}｜${head} 没有「${x}」`);
    const line = inSection(text, head, terms);
    if (/星期|宿当值|位，|月..日宜/.test(s) && !(line && terms.every((w) => L[line - 1].includes(w)))) miss.add(`${where}｜${s}｜没有哪一行同时有 ${terms.join('、')}`);
  }));
  const miss = new Set<string>();
  it('六十天', async () => {
    for (let i = 0; i < 60; i++) {
      const d = plus('2026-12-25', i), f = await leafAnswer(d), tip = dayTip(f);
      check(whyDay(f, '今天', f.tiers, { tip, lead: tip.t.replace('适合', '') }), d);
      const w = whyAsk(f.lunarLabel, f.jieqi, (await leafAnswer(plus(d, 1))).jieqi, f.jianchu); check(`${w?.a ?? ''}。${w?.more ?? ''}`, d);
      for (const b of ['2003-07-09', '1995-03-15', '1998-04-09', '1990-11-30', '1987-06-18', '2005-09-23']) for (const x of forMe(b, d, f.tiers ?? {})!.items) check(`${x.why}。`, `${d} ${b}`);
    }
    expect([...miss].join('\n')).toBe('');
    expect(seen.size).toBeGreaterThan(120);
  });
});

describe('订阅日历里两件撞在一天的都写上（r26i-2）', () => {
  // 每回 400 天，接着取，往后三年多
  const ev = [0, 380, 760].flatMap((n) => feedAnswer('/api/almanac/cal.ics', new URLSearchParams({ k: 'jie,nian' }), new Date(`${plus('2026-12-25', n)}T00:00:00Z`))!.body.replace(/\r\n /g, '').split('BEGIN:VEVENT').slice(1)
    .map((x) => ({ d: /DTSTART[^:]*:(\d{4})(\d\d)(\d\d)/.exec(x)!.slice(1, 4).join('-'), t: /SUMMARY:(.*)/.exec(x)![1], n: /DESCRIPTION:(.*)/.exec(x)?.[1] ?? '' })));
  it('标题上写着哪几件，里面就是哪几件的原话，不多不少', () => {
    let two = 0;
    for (const e of ev) {
      const keys = [...new Set(e.t.split(/、|，/).flatMap((x) => jieKey(x) ?? []))].sort(), notes = [...new Set([...e.n.matchAll(/古书里的([^：]+)：/g)].map((x) => x[1]))].sort();
      expect(notes, `${e.d} ${e.t}`).toEqual(keys); if (keys.length > 1) two++;
    }
    expect(two).toBeGreaterThan(2);
  });
  it('每年都有北方小年、南方小年；2028年1月20日两件都写', () => {
    for (const y of [2027, 2028, 2029]) for (const z of ['北方小年', '南方小年']) expect(ev.filter((e) => e.d.startsWith(String(y)) && e.t.includes(z)).length, `${y} ${z}`).toBeGreaterThan(0);
    expect(ev.find((e) => e.d === '2028-01-20')!.t).toMatch(/大寒.*小年|小年.*大寒/);
  });
});

describe('每月一条带上自己定的事；节气也能前一晚响', () => {
  it('标题先写自己的事，辞职这类和勾了「日历里不写是什么事」的都遮住（r24）', async () => {
    at('2026-12-28T20:10', { 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth: '1998-01-15', single: true }] }, 'huangli.picked.v1': { shangren: ['2027-02-01', '2027-02-22'], qiyue: ['2027-03-05'] }, 'huangli.picked.info.v1': { 'shangren|2027-02-01': { n: '辞职' }, 'shangren|2027-02-22': { n: '入职' }, 'qiyue|2027-03-05': { n: '签租房合同' } }, 'huangli.hush.v1': ['签租房合同'] });
    const xs = await yueIcs('丑');
    expect(xs[1].title).toMatch(/^2月：1日你记下的事、22日你记下的事；4日立春起你冲太岁；办事挑 /);
    expect(xs[2].title).toMatch(/^3月：5日你记下的事；/);
    expect(xs.map((x) => `${x.title}${x.note}`).join()).not.toMatch(/辞职|租房合同/);
  }, 120_000);
  it('jr=1 前一晚响，不带不响；线上的 Worker 也认这两样（r26i-3）', async () => {
    const env = { ASSETS: { fetch: async () => new Response('{}') }, SUPABASE_URL: '', SUPABASE_ANON_KEY: '', ALLOWED_ORIGINS: '' }, get = async (q: string) => (await worker.fetch(new Request(`https://x.test/api/almanac/cal.ics?${q}`), env as never)).text();
    expect(await get('k=jie')).not.toContain('VALARM');
    expect(await get('k=jie&jr=1')).toContain('VALARM');
    expect(await get('k=moon&mt=23:30')).not.toBe(await get('k=moon'));
  }, 60_000);
});
