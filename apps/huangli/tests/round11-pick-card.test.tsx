/** @vitest-environment jsdom
 * 第十一轮：选日子免费结论卡。第一行永远是等级最高里最早的一天；月历、按月页、分享、翻到那个月，都是同一天。 */
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { answerFree, eventMonth, handleAlmanacRequest, teaserOf } from '../server/almanac';
import { appPage } from '../server/sharePage';
import { nearestGood } from '../server/zeriMonth';
import { LATE_RE, canUse, isGood, sujiDay, tierOf, type EventId } from '../src/domain/almanacShared';
import { cardRows, cardTitle, rowCard, rowSay, type CardOpts } from '../src/domain/pickCard';
import { dayReason } from '../src/domain/decisive';
import { skipPlain, yearEnd } from '../src/domain/nearBest';
import type { Teaser } from '../src/services/api';
import { PickView } from '../src/ui/PickView';

const TODAY = '2026-12-23', NOW = new Date('2026-12-23T14:00:00Z');
const RANK = ['上吉', '次吉', '平'];
const wkend = (d: string) => new Date(`${d}T12:00:00Z`).getUTCDay() % 6 === 0;
const ask = (e: EventId, m: string, scope: string) => (answerFree('/api/almanac/teaser', new URLSearchParams({ e, m, from: TODAY, scope, skip: (skipPlain(e, `${m}-01`, () => false) ?? []).join() }) /* 页面每次都带上让开的那几天 */, NOW).body as Teaser);
/** 页面怎么问就怎么问：当月没有上吉、次吉的，再问往后一年。 */
const cardOf = (e: EventId, m: string) => { const t = ask(e, m, 'now'); return t.top ? t : { ...t, year: ask(e, m, 'year').year }; };
const opts = (month: string, e?: EventId): CardOpts => ({ month, today: TODAY, weekend: wkend, ...(e === 'chuxing' && { must: true }) /* 同 cardBase */ });
const EVENTS: EventId[] = ['banjia', 'titou', 'chuxing', 'kaiye', 'anchuang', 'qiyue'];
const MONTHS = ['2026-12', '2027-02', '2027-04'];

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); localStorage.clear(); });

// 1.43.0 换例：理发 2027-04 最好的那天排到第三行（前两行是最早的上吉、最早的次吉），换 3 月
describe.each(EVENTS.flatMap((e) => MONTHS.map((m) => [e, e === 'titou' && m === '2027-04' ? '2027-03' : m] as const)))('%s %s', (e, m) => {
  const t = cardOf(e, m), rows = cardRows(t, opts(m, e)), first = rows[0].day;
  const at = first.date.slice(0, 7);
  /** 那个月里今天以后、有能用时辰的日子（月历上的等级就是这一份）；出远门逢「平」的，没有好钟点也照常走（D-0045）。 */
  const all = eventMonth(at, e).days.filter((d) => d.date >= TODAY && isGood(d) && canUse(e, d)), calm = all.filter((d) => !yearEnd(e, d.date));
  const days = calm.some((d) => /吉/.test(tierOf(d))) ? calm : all; // 除夕到初三让开；别的日子都没有吉的，才照给
  it('第一行是候选里等级最高里最早的一天，等级和月历一样', () => {
    // 逢俗忌、书上点名排后、要等交节的，有别的同等日子时让开（D-0037）；都逢才照排头那天
    const best = Math.min(...days.map((d) => RANK.indexOf(tierOf(d))));
    const same = days.filter((d) => RANK.indexOf(tierOf(d)) === best);
    // 出远门只有「平」的：最早能走的那天，交节的也算（32k-1；1.43.0 起十二月没有能走的，接到一月正是这样）
    const clean = e === 'chuxing' && RANK[best] === '平' ? same : same.filter((d) => !sujiDay(d.cautions) && !d.zonghe?.back?.length && !d.cautions.some((c) => LATE_RE.test(c)));
    expect(first.tier).toBe(RANK[best]);
    if (e === 'chuxing') expect(yearEnd('', first.date)).toBe(false); // 十七轮 N18-B：除夕到初三不排第一
    expect(first.date).toBe((clean.length ? clean.map((d) => d.date).sort()[0] : ask(e, at, 'now').best!.date));
    expect(tierOf(days.find((d) => d.date === first.date)!)).toBe(first.tier);
  });
  it('翻到那个月，第一行还是这天；按月页「往后最近的……」也是这天', () => {
    expect(cardRows(cardOf(e, at), opts(at, e))[0].day.date).toBe(first.date);
    if (first.tier !== '平' && !first.sj /* 当月好日子都逢除夕这类俗忌的，按月页往后跳过它（D-0037） */) expect(nearestGood(e, at === TODAY.slice(0, 7) ? TODAY : `${at}-01`)!.date).toBe(first.date);
  });
  it('按月页「最好的一天」在卡上就写「最好的一天」，同一天', () => {
    if (!t.top) return;
    const best = teaserOf(m, e, undefined, TODAY, undefined, undefined, false, TODAY, undefined, 'month').best!;
    expect((t.spring ? rows /* 春节那个月，前两行是年前、年后各一天 */ : rows.slice(0, 2)).find((r) => r.tags.some((x) => /^(本月|\d+月)最好的一天$/.test(x)) || r.day.date === best.date)?.day.date).toBe(best.date);
  });
  it('没有重复的行，字里没有内部名', () => {
    expect(new Set(rows.map((r) => r.day.date)).size).toBe(rows.length);
    const say = [cardTitle(t, opts(m), '办'), ...rows.map((r) => (r.pre ?? '') + rowSay(r, opts(m)))].join('；');
    expect(say).not.toMatch(/undefined|NaN|[A-Za-z]{2}/);
  });
});

it('发出去的坏日子，写的最近好日子和卡上第一行同一天', () => {
  for (const e of ['banjia', 'titou', 'anchuang', 'kaiye'] as EventId[]) {
    const bad = eventMonth('2026-12', e).days.find((d) => d.date > '2026-12-24' && /凶/.test(tierOf(d)))!.date;
    // 分享是从那天往后数的
    const from = (scope: string) => answerFree('/api/almanac/teaser', new URLSearchParams({ e, m: '2026-12', from: bad, scope }), NOW).body as Teaser;
    const want = from('now').lead ?? from('year').year!.lead!;
    const [, mo, d] = want.date.split('-').map(Number);
    expect(appPage(new URL(`https://x/s/${e}/${bad}`))!.html, `${e} ${bad}`).toMatch(new RegExp(`往后最近的(好|上吉|次吉)日子是${want.date.startsWith('2026') ? '' : '2027年'}${mo}月${d}日`));
  }
});

it('丧事、考试、看病不用这张卡', () => {
  expect(['anzang', 'kaoshi', 'qiuyi', 'rulian'].filter(rowCard)).toEqual([]);
});

const open = (route: { event: EventId; month: string; date: string | null }, member = false) => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  localStorage.setItem('huangli.holiday', '');
  vi.stubGlobal('fetch', async (u: string, init?: RequestInit) => {
    const url = new URL(u, 'http://test');
    const res = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => member });
    return new Response(JSON.stringify(res.body), { status: res.status });
  });
  const go = vi.fn();
  return { ...render(<PickView initial={{ ...route, bride: '', groom: '' }} entitlement={member ? 'member' : 'free'} onRetryEntitlement={() => {}} onRoute={go} />), go };
};

it('搬家 2026-12：标题先说结论，第一行是一月的上吉，第二行这个月就要搬；整行能点', async () => {
  const { container: c, go } = open({ event: 'banjia', month: '2026-12', date: null });
  await waitFor(() => expect(go.mock.calls.at(-1)?.[0]).toMatchObject({ date: '2027-01-23' }), { timeout: 30000 }); // 盲测十一：先翻到荐的那天，回 12 月再看这个月的卡
  fireEvent.click(c.querySelector('[aria-label="上个月"]')!);
  await waitFor(() => expect(c.querySelectorAll('.pick-sum-row').length).toBeGreaterThan(1), { timeout: 30000 });
  expect(c.querySelector('.pick-sum-title')!.textContent).toBe('这个月往后没有搬家的好日子');
  const [a, b] = c.querySelectorAll('.pick-sum-row');
  expect(a.textContent).toContain('1月23日（周六） 上吉最近的好日子，也是周末，还有\u00a031 天，但只有 11–13 点能用'); // 不换行空格：WebKit 断在这里会把「有」画两遍
  expect(b.textContent).toContain('这个月就要搬：12月24日（周四） 平古书说法不一');
  fireEvent.click(a);
  await waitFor(() => expect(go.mock.calls.at(-1)![0]).toMatchObject({ date: '2027-01-23' }), { timeout: 30000 });
}, 60000);

it.each([['免费', false], ['会员', true]] as const)('%s点到大凶那天：说一句原因，主按钮换到第一行那天，加到日历和分享降为次要', async (_, member) => {
  const { container: c } = open({ event: 'banjia', month: '2026-12', date: '2026-12-28' }, member);
  await waitFor(() => { expect(c.querySelector('.is-swap')).toBeTruthy(); expect(c.querySelector('.pick-now-row small')).toBeTruthy(); }, { timeout: 30000 });
  expect(c.querySelector('.pick-now-row p')!.textContent).toMatch(/^12月28日（周一），搬家入宅：大凶.{4,}。$/);
  expect(c.querySelector('.is-swap')!.textContent).toBe('换到1月23日（周六），上吉 ›');
  // D-0042 ①（r16-5）：哪天都能定，凶的也能，附「日子改不了的，挑几点」（原来凶日不给「就定这天」）
  expect(c.querySelector('.pick-now-row .is-fix')!.textContent).toBe('就定这天');
  await waitFor(() => expect(c.textContent).toMatch(/日子改不了的，就定这天，(钟点挑|白天没有吉时)/), { timeout: 30000 });
  expect(c.querySelector('.pick-cal-slot.is-minor')).toBeTruthy();
}, 60000);

it('好日子、平的日子主按钮是「就定这天」，没有「换到」', async () => {
  const { container: c } = open({ event: 'banjia', month: '2026-12', date: '2026-12-24' });
  await waitFor(() => expect(c.querySelector('.pick-now-row .is-fix')?.textContent).toContain('就定这天'), { timeout: 30000 });
  expect(c.querySelector('.is-swap')).toBeNull();
  expect(c.querySelector('.pick-cal-slot.is-minor')).toBeNull();
}, 60000);

it('月忌日书上写明不算忌的事，原因里不拿月忌来说', () => {
  const j = eventMonth('2026-12', 'muyu').days.find((d) => d.date === '2026-12-13')!;
  expect(dayReason(j)).not.toContain('月忌');
});
