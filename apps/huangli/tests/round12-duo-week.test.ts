// 今天和 TA、这一周（D-0043）：只合成两人各自那几个词；等级、钟点取现成的
import { afterEach, describe, expect, it, vi } from 'vitest';
import { duoAhead, duoDays, duoSay } from '../src/domain/duo';
import type { ForMe } from '../src/domain/forMe';
import { feedAnswer } from '../server/ical';
import { oftenOf } from '../server/almanac';
import { putTa, readTa, TA_KEY } from '../src/services/ta';
import { exportAll, readKeepFile, takeBack } from '../src/services/keep';
import { dayFacts, putShun, readShuns } from '../src/services/shun';
import { weekPicks } from '../src/domain/forMe';
import { meetOf } from '../src/services/meet';
import { forMeDays } from '../src/services/forMe';
import { weekFrom, weekOfDays } from '../src/services/week';

const f = (ren: string, men = '照常', date = '2026-12-23') => ({ date, items: [{ kind: 'ren', word: ren }, { kind: 'men', word: men }] }) as unknown as ForMe;
const W = ['顺', '照常', '缓一缓'];
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); localStorage.clear(); });

describe('今天和 TA', () => {
  it('八十一种搭配都有一句，不说克、凶、不合，缓的不叫人约', () => {
    for (const a of W) for (const b of W) for (const c of W) for (const d of W) {
      const s = duoSay(f(a, c), f(b, d), '妈妈');
      expect(s.length, s).toBeLessThan(32);
      expect(s).not.toMatch(/克|凶|不合|吵|运/);
      if (a === '缓一缓' || b === '缓一缓') expect(s).not.toMatch(/合适|见个面|走远/); else expect(s).not.toMatch(/隔天/);
      if (c === '缓一缓' || d === '缓一缓') expect(s).not.toContain('走远');
    }
    expect(duoSay(f('顺', '顺'), f('顺', '顺'), '小林')).toBe('想见小林，今天就合适，走远点也行');
    expect(duoSay(f('照常'), f('缓一缓'), '小林')).toBe('今天先不约小林，回得慢别催');
  });
  it('往后约哪天：两人都顺的优先，有一个缓就不挑', () => {
    const d = ['2026-12-24', '2026-12-25', '2026-12-26'];
    const x = duoDays([f('顺', '照常', d[0]), f('顺', '照常', d[1]), f('顺', '照常', d[2])], [f('缓一缓', '照常', d[0]), f('照常', '照常', d[1]), f('顺', '照常', d[2])]);
    expect(x).toEqual([{ d: d[1], best: false }, { d: d[2], best: true }]);
    expect(duoAhead(x, (v) => (v === d[1] ? '明天' : '周六'))).toBe('往后几天约，周六最好，明天也行' /* 好的在前（r14h） */);
    expect(duoDays([f('照常', '照常', d[0])], [f('照常', '照常', d[0])])).toEqual([]);
  });
  it('坏的不认；去掉就没了', () => {
    putTa({ name: '妈妈', birth: '1965-03-08' });
    expect(readTa()).toEqual({ name: '妈妈', birth: '1965-03-08' });
    localStorage.setItem(TA_KEY, JSON.stringify({ name: '', birth: '1965-03-08' }));
    expect(readTa()).toBeNull();
    putTa(null);
    expect(localStorage.getItem(TA_KEY)).toBeNull();
  });
});

describe('记的时候那天黄历怎么说', () => {
  const now = new Date('2026-12-23T04:00:00Z');
  it('吉利的一天和每天一句同一判定；补记能问前 7 天，再早不答', () => {
    const days = JSON.parse(feedAnswer('/api/almanac/digest', new URLSearchParams({ d: '2026-12-23' }), now)!.body).days as { d: string; j?: true; yi: string[] }[];
    const on = days.slice(0, 14).map((x) => x.d).join(',');
    const { ji } = JSON.parse(feedAnswer('/api/almanac/digest', new URLSearchParams({ on }), now)!.body) as { ji: string[] };
    for (const x of days.slice(0, 14)) if (x.yi.length) expect(ji.includes(x.d), x.d).toBe(!!x.j);
    expect(ji.length).toBeGreaterThan(0);
    expect(feedAnswer('/api/almanac/digest', new URLSearchParams({ on: '2026-12-16' }), now)!.status).toBe(200);
    expect(feedAnswer('/api/almanac/digest', new URLSearchParams({ on: '2026-12-10' }), now)!.status).toBe(400);
  });
  it('断网只记冲什么，不写吉不吉利', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    expect(await dayFacts('2026-12-08')).toEqual({ c: expect.stringMatching(/^[子丑寅卯辰巳午未申酉戌亥]$/) });
  });
});

it('存一份、拿回来：每天顺不顺按天拼，本机记过的不动；TA 不拼', () => {
  putShun('2026-12-20', { v: 1 }); putShun('2026-12-21', { v: -1, n: '丢了伞' }); putTa({ name: '妈妈', birth: '1965-03-08' });
  const file = readKeepFile(exportAll())!;
  expect(file.lines).toEqual(expect.arrayContaining(['每天顺不顺 2 天', '「今天和 TA」记的妈妈']));
  localStorage.clear();
  putShun('2026-12-21', { v: 0 }); putTa({ name: '小林', birth: '1998-01-01' });
  expect(takeBack(file).ok).toBe(true);
  expect(readShuns()).toEqual({ '2026-12-20': { v: 1 }, '2026-12-21': { v: 0 } });
  expect(readTa()?.name).toBe('小林');
});

it('周日看下周；七天每天一行，哪天合适和选日子逐日同一等级', async () => {
  expect(weekFrom('2026-12-27')).toBe('2026-12-28');
  expect(weekFrom('2026-12-28')).toBe('2026-12-28');
  vi.useFakeTimers({ now: new Date('2026-12-23T04:00:00Z'), toFake: ['Date'] });
  vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
    if (init?.method === 'POST') { const b = JSON.parse(String(init.body)); return Response.json(oftenOf(b.d, b.n ?? 1, b.items)); }
    const url = new URL(u, 'http://x');
    return new Response(feedAnswer('/api/almanac/digest', url.searchParams, new Date())!.body, { status: 200 });
  }));
  const w = await weekOfDays('2026-12-23', {});
  expect(w.rows.map((r) => r.date)).toEqual(['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29']);
  expect(w.rows.every((r) => r.say || r.hour)).toBe(true); // 只有钟点的，右边已写，不再重复一句
  expect(w.rows.some((r) => /^办事挑/.test(r.say))).toBe(false);
  for (const t of w.things) expect(t.days.map((x) => x.date), t.name).toEqual(oftenOf('2026-12-23', 7, [{ e: t.event }]).days.filter((d) => /吉/.test(d.tiers[0].tier)).map((d) => d.date));
});

it('填了生日：约人、理发第一个日子就是今日页「往后几天」说的那天', async () => {
  vi.useFakeTimers({ now: new Date('2026-12-27T04:00:00Z'), toFake: ['Date'] });
  vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
    if (init?.method === 'POST') { const b = JSON.parse(String(init.body)); return Response.json(oftenOf(b.d, b.n ?? 1, b.items)); }
    return new Response(feedAnswer('/api/almanac/digest', new URL(u, 'http://x').searchParams, new Date())!.body, { status: 200 });
  }));
  for (const birth of ['1990-06-12', '1965-03-08', '2001-11-30']) {
    const jia = { birth, single: true as const, sex: '女' as const };
    const me = await forMeDays(birth, '2026-12-27', 8, jia), picks = [...weekPicks(me.slice(1)), { name: '约人', date: (await meetOf(me)).days.find((d) => d > '2026-12-27')! }];
    const w = await weekOfDays('2026-12-27', jia);
    for (const [e, n] of [['yanke', '约人'], ['titou', '理发']]) expect(w.things.find((t) => t.event === e)!.days[0]?.date, `${birth} ${n}`).toBe(picks.find((p) => p.name === n)?.date);
  }
});
it('今日页「往后几天」从明天挑起，和「这一周」一样', async () => {
  const src = (await import('node:fs')).readFileSync(require.resolve('../src/ui/ForMe.tsx'), 'utf8');
  expect(src).toContain('weekPicks(days.slice(1).filter(');
});
it('约 TA 那行把「今天」挪到行头：句子里抽掉它还读得通（曾出「见面不急在，往后挪一挪」）', async () => {
  const src = (await import('node:fs')).readFileSync(require.resolve('../src/domain/duo.ts'), 'utf8');
  expect(src).not.toMatch(/(?:在|到|等|从|比)\$\{day\}/);
});
