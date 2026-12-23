// 年前哪几天宜办事：和常看、选日子同一处等级，只列吉的，带「只有几点能用」
import { afterEach, expect, it, vi } from 'vitest';
import { oftenOf } from '../server/almanac';
import { beforeDays } from '../src/services/guonian';

afterEach(() => vi.unstubAllGlobals());
it('今天到除夕逐日取全，和等级逐日相同', async () => {
  localStorage.clear();
  const asked: [string, number][] = [];
  vi.stubGlobal('fetch', vi.fn(async (_u: string, init: RequestInit) => {
    const b = JSON.parse(String(init.body)) as { d: string; n: number; items: Parameters<typeof oftenOf>[2] };
    asked.push([b.d, b.n]);
    return Response.json(oftenOf(b.d, b.n, b.items));
  }));
  const got = await beforeDays('2027-01-20', '2027-02-05', {});
  expect(asked.sort()).toEqual([['2027-01-20', 8], ['2027-01-28', 8], ['2027-02-05', 1]]);
  for (const e of ['titou', 'banjia', 'chuxing'] as const) {
    const want = [...oftenOf('2027-01-20', 8, [{ e }]).days, ...oftenOf('2027-01-28', 8, [{ e }]).days, ...oftenOf('2027-02-05', 1, [{ e }]).days].filter((d) => /吉/.test(d.tiers[0].tier) && !(e === 'titou' && d.date === '2027-02-05') /* 理发列到除夕前一天（N09-新5） */);
    expect(got[e]!.map((x) => x.date), e).toEqual(want.map((d) => d.date));
  }
  expect(got.titou![0]).toMatchObject({ date: '2027-01-21', note: expect.stringMatching(/只有 15–19 点能用/) });
});
