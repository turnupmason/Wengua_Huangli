// 年前哪几天宜办事：和常看、选日子同一处等级，只列吉的，带「只有几点能用」
import { afterEach, expect, it, vi } from 'vitest';
import { answerTeaser, oftenOf } from '../server/almanac';
import { beforeDays, beforeSay } from '../src/services/guonian';

afterEach(() => vi.unstubAllGlobals());
it('今天到除夕逐日取全，和等级逐日相同', async () => {
  localStorage.clear();
  const asked: [string, number][] = [];
  vi.stubGlobal('fetch', vi.fn(async (_u: string, init: RequestInit) => {
    const b = JSON.parse(String(init.body)) as { d: string; n: number; items: Parameters<typeof oftenOf>[2] };
    if (!b.n) return Response.json(oftenOf(b.d, 1, b.items, undefined, true)); // 列出来那天挑几点，单独问
    asked.push([b.d, b.n]);
    return Response.json(oftenOf(b.d, b.n, b.items));
  }));
  const got = await beforeDays('2027-01-20', '2027-02-05', {});
  expect(asked.sort()).toEqual([['2027-01-20', 8], ['2027-01-28', 8], ['2027-02-05', 1]]);
  for (const e of ['titou', 'banjia', 'chuxing'] as const) {
    const want = [...oftenOf('2027-01-20', 8, [{ e }]).days, ...oftenOf('2027-01-28', 8, [{ e }]).days, ...oftenOf('2027-02-05', 1, [{ e }]).days].filter((d) => /吉/.test(d.tiers[0].tier) /* 理发列到除夕前一天（N09-新5） */);
    expect(got[e]!.map((x) => x.date), e).toEqual(want.map((d) => d.date));
  }
  // 挑几点和选日子那天的时辰同一份；下午是凶时的不说「白天都行」（s24、s25）
  expect(got.titou!.map((x) => [x.date, beforeSay(x)])).toContainEqual(['2027-01-23', '挑 11–13 点']);
  expect(got.titou!.map(beforeSay).join()).not.toMatch(/都行/);
  for (const x of got.titou!.filter((v) => v.clock)) expect(oftenOf(x.date, 1, [{ e: 'titou' }], undefined, true).days[0].tiers[0].hour, x.date).toContain(x.clock);
  expect(got.titou![0]).toMatchObject({ date: '2027-01-21', note: expect.stringMatching(/只有 15–19 点能用/) });
});

it('年前没有搬家的好日子：往后给的那天从初六起，不给初一到初五', async () => {
  localStorage.clear(); const from: Record<string, string> = {};
  vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
    if (/teaser/.test(u)) { const q = JSON.parse(String(init!.body)) as Record<string, string>; from[q.e] ??= q.from; const r = answerTeaser((k) => q[k] ?? null, new Date('2027-01-22T10:00:00+08:00')); return Response.json(r.body, { status: r.status }); }
    const b = JSON.parse(String(init!.body)) as { d: string; n: number; items: Parameters<typeof oftenOf>[2] }, r = oftenOf(b.d, b.n, b.items);
    for (const d of r.days) for (const x of d.tiers) x.tier = '凶'; // 年前全当不宜
    return Response.json(r);
  }));
  const { after } = await beforeDays('2027-01-22' /* 和上一条错开，不用它存着的 */, '2027-02-05', {});
  expect(from.banjia).toBe('2027-01-22'); // 搬家也改成从今天问起、早于初六的跳过，和选日子那页是同一天（iPhone 免-18）
  expect(after!.chuxing! >= '2027-02-06', after!.chuxing).toBe(true); // 出远门改成从今天问起、早于初一的跳过（32k-1），看给出来的是哪天
  expect(after!.banjia! >= '2027-02-11', after!.banjia).toBe(true);
});
