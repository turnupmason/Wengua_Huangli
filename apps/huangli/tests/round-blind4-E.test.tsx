// @vitest-environment jsdom
/** 盲审第四轮，选日子这一摊：「最近」「也有」「更好」「也行」和同一屏的日子、天数对得上。资料虚构。 */
import { describe, expect, it, vi } from 'vitest';
import { oftenOf, teaserOf } from '../server/almanac';
import type { EventId } from '../src/domain/almanacShared';
import { isOfficeDay, publishedHoliday } from '../src/domain/holidayTables';
import { springSkip } from '../src/domain/nearBest';
import { alsoSay, cardBase, cardRows, type CardOpts } from '../src/domain/pickCard';
import { moreSay, type SumRow } from '../src/ui/PickSum';
import { sujiDay, type AlmanacJudgedData } from '../src/domain/almanacShared';
import { bestWhy } from '../src/domain/rank';
import { fetchOften, type Teaser } from '../src/services/api';
import { closer, skipDays } from '../src/services/ahead';

/** 接口在本机答，不上网。 */
const judge = new Map<string, { cautions: string[] }>(), memo = new Map<string, unknown>();
vi.mock('../src/services/api', async (real) => {
  const { oftenOf } = await import('../server/almanac');
  const why = async (d: string, it: { e: EventId; zhu?: { gz: string } }) => { const j = oftenOf(d, 1, [it], undefined, true).days[0].tiers[0].j!; judge.set(`${it.e}|${d}`, j); return j; };
  return { ...(await real<object>()), fetchOften: async (d: string, n: number, [it]: { e: EventId; zhu?: { gz: string } }[]) => ({ days: Array.from({ length: n }, (_, i) => { const x = new Date(Date.parse(d) + i * 864e5).toISOString().slice(0, 10), k = `${it.e}|${it.zhu?.gz}|${x}`; if (!memo.has(k)) memo.set(k, oftenOf(x, 1, [it]).days[0]); return memo.get(k); }) }), fetchWhy: why };
});

const office = (d: string) => isOfficeDay(d, publishedHoliday(d, 'cn'));
const weekend = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay() % 6 === 0 && !publishedHoliday(d, 'cn')?.work;
/** 和选日子页一样问两次：这个月、往后一年。 */
const ask = (e: EventId, month: string, from: string, work = false, zhu?: { gz: string }) => {
  const skip = new Set(springSkip(e, from, 400)), q = (scope: 'now' | 'year') => teaserOf(month, e, undefined, from, zhu, undefined, false, from, undefined, scope, undefined, work ? office : undefined, skip) as unknown as Teaser;
  return { ...q('now'), year: q('year').year };
};
const opts = (e: EventId, month: string, today: string, more: Partial<CardOpts> = {}): CardOpts => ({ ...cardBase(e, today), month, today, weekend, skip: springSkip(e, today, 400), ...more });
const row = (date: string, tier: string, say = '最近的好日子'): SumRow => ({ date, tier, say, day: `${Number(date.slice(5, 7))}月${Number(date.slice(8))}日（周一）` });

describe('最近、也有、更好、也行', () => {
  it('宴客 12 月底：一月也有好日子，不跳过去说二月（v04f-1、v16m）', () => {
    const t = ask('yanke', '2026-12', '2026-12-30');
    expect(t.year?.later).toBe('2027-01');
    expect(alsoSay(['2026-12-30', '2027-02-21'], '2026-12', t.year?.later)).toBe('，1月也有');
    expect(alsoSay(['2026-12-30', '2027-02-21'], '2026-12', '2027-03')).toBe('，2月也有');
    expect(alsoSay(['2026-12-30'], '2026-12', '2027-01')).toBe('');
  });
  it('「更好」只点比露着的都好的；没有更好的才说「也行」（v12m-低3）', () => {
    expect(moreSay([row('2027-02-23', '次吉'), row('2027-02-05', '次吉')], [row('2027-03-06', '上吉')])).toBe('3月6日更好，为什么');
    expect(moreSay([row('2027-02-09', '上吉'), row('2027-02-06', '平')], [row('2027-02-05', '次吉'), row('2027-02-21', '次吉')])).toBe('2月5日、2月21日也行，为什么');
    expect(moreSay([row('2027-02-23', '次吉')], [row('2027-02-25', '次吉'), row('2027-03-06', '上吉')])).toBe('3月6日更好，为什么');
  });
  it('签约先给上班日：元旦更近也是平，写一声（v06f-3）', () => {
    const rows = cardRows(ask('qiyue', '2026-12', '2026-12-31', true), opts('qiyue', '2026-12', '2026-12-31', { office }));
    const r = rows.find((x) => x.day.date === '2027-01-04')!;
    expect(r.note).toMatch(/^1月1日更近，也是平/);
  });
  it('点到不好的那天，「换到」前后两边看，中间不许还有一样好的（v25f-1）', async () => {
    // 点的日子、原来要换到的日子（整月里最早的那天）；逐件事、有没有填生日都查
    for (const zhu of [undefined, { gz: '甲申' }]) for (const e of ['qiyue', 'banjia', 'titou'] as EventId[]) for (const m of ['2027-02']) {
      const jia = { birth: zhu ? '2004-05-10' : '' } as never, item = { e, ...(zhu ? { zhu } : {}) };
      const days = Array.from({ length: 28 }, (_, i) => `${m}-${String(i + 1).padStart(2, '0')}`), tiers = (await fetchOften(days[0], 28, [item])).days.map((d) => ({ date: d.date, ...d.tiers[0] }));
      const good = tiers.filter((d) => /吉/.test(d.tier) && !d.none), first = good[0];
      if (!first) continue;
      const skip = new Set(skipDays(e, '2026-12-30', jia, '2026-12-30', () => false)), can = (d: string) => !skip.has(d) && !sujiDay(judge.get(`${e}|${d}`)?.cautions);
      for (const d of tiers.filter((x) => /凶/.test(x.tier))) {
        const got = await closer(d.date, first, item, true, '2026-12-30', '2026-12-30', jia, undefined, () => false, () => true) ?? first;
        const gapTo = (x: string) => Math.abs(Date.parse(x) - Date.parse(d.date));
        expect(good.filter((x) => gapTo(x.date) < gapTo(got.date) && can(x.date)).map((x) => x.date), `${e} ${d.date} → ${got.date}`).toEqual([]);
      }
    }
  });
  it('《剋择讲义》列为嫁娶忌的那天，详情、一行理由和绿卡同一句，不说「都说可以」（v23m-M1）', () => {
    const { j } = oftenOf('2027-02-21', 1, [{ e: 'jiaqu', couple: { groom: '卯', bride: '巳' } }], undefined, true).days[0].tiers[0] as unknown as { j: AlmanacJudgedData };
    expect(bestWhy(j)).toContain('3 部书说可以，《剋择讲义》列为嫁娶忌（拦路虎日），只算提醒');
    expect(bestWhy(j)).not.toContain('都说可以');
  });
  it('一屏上只有最早的那天叫「最近的好日子」；更早那天交节的写明（v29m-2）', () => {
    const rows = cardRows(ask('banjia', '2028-02', '2028-02-01', false, { gz: '戊辰' }), opts('banjia', '2028-02', '2026-12-30')), of = (d: string) => rows.find((r) => r.day.date === d)!;
    expect(of('2028-03-12').tags.join()).not.toMatch(/最近/);
    expect(of('2028-03-12').note).toBe('3月5日更早，也是次吉，只是当天交惊蛰');
    expect(of('2028-03-05').tags.join()).toMatch(/最近的/);
  });
  it('满月酒的「能办的周末」不给大年初一；好周末就在隔天的，不先给平（v12m-2）', () => {
    const rows = cardRows(ask('manyue', '2027-02', '2027-02-05', false, { gz: '丙午' }), opts('manyue', '2027-02', '2027-01-08', { kidMark: '满月', kidDay: '2027-02-05' }));
    expect(rows.slice(0, 2).map((r) => r.day.date)).toEqual(['2027-02-09', '2027-02-21']);
    expect(rows.some((r) => ['2027-02-06', '2027-02-07', '2027-02-08'].includes(r.day.date))).toBe(false);
  });
});

it('看病能选「我家」里填了哪年生的长辈，别的事不列（v10f-1）', async () => {
  const { kidsFor } = await import('../src/services/pickArgs');
  const jia = { birth: '1984-05-10', single: true, elders: [{ name: '爸爸', year: 1952 }, { name: '奶奶', year: 0, lunar: '3-3' }] } as never;
  expect(kidsFor(jia, 'qiuyi', '2026-12-30').map((k) => k.name)).toEqual(['爸爸']);
  expect(kidsFor(jia, 'titou', '2026-12-30')).toEqual([]);
});
it('出门只有几段能走的，直接说挑哪几段（v30f-8）', async () => {
  const { goodSay } = await import('../src/ui/common');
  expect(goodSay('上吉', '只有 5–7 点、19–21 点能用，5–7 点最好', 'chuxing')).toBe('可以办，挑 5–7 点或 19–21 点，5–7 点最好');
  expect(goodSay('上吉', '只有 9–11 点能用', 'qiyue')).toBe('可以办，但白天只有 9–11 点能用');
});
it('两个孩子同一天入学，并成一条，两边都算定了（v13m-4）', async () => {
  const { fixDay } = await import('../src/services/homeLine');
  const { comingDates } = await import('../src/services/picked');
  localStorage.clear();
  fixDay('ruxue', '2099-09-01', '小妹入学'); fixDay('ruxue', '2099-09-01', '小明入学'); fixDay('ruxue', '2099-09-01', '小明入学');
  expect(comingDates('').filter((x) => x.event === 'ruxue').map((x) => x.name)).toEqual(['小妹、小明入学']);
  localStorage.clear();
});
