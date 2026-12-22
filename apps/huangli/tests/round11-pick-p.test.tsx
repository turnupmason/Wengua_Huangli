/** @vitest-environment jsdom
 * 第十一轮 P 组（选日子主页）：免费结论框的原因与出路、上班日、周末、圈整段、假日跟办事地、左右滑。 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { answerFree, answerMember, eventMonth, yearCount } from '../server/almanac';
import { isGood, tierOf, type AlmanacEventAnswer, type EventId } from '../src/domain/almanacShared';
import { leastDay, noneWhy } from '../src/domain/noGood';
import { holidayDefault } from '../src/services/holidayRegion';
import { MyDays, WhichDay } from '../src/ui/MyDays';
import { goAnyway } from '../src/domain/calendarShare';
import { whichDay } from '../src/domain/decisive';
import { swipe } from '../src/ui/swipe';

const NOW = new Date('2026-12-22T12:00:00Z');
const ask = (q: string) => (answerFree('/api/almanac/teaser', new URLSearchParams(q), NOW).body as { teaser?: never }) as any; // eslint-disable-line @typescript-eslint/no-explicit-any
const wd = (d: string) => new Date(`${d}T12:00:00Z`).getUTCDay();
afterEach(() => { cleanup(); localStorage.clear(); });

describe('没有好日子：说原因、给出路（D-0039 第 6、7 条）', () => {
  it('原因里的天数加起来不超过说的天数，不带内部名', () => {
    for (const e of ['banjia', 'kaiye', 'qiyue', 'anzang', 'jiaqu'] as EventId[]) {
      const ds = eventMonth('2026-12', e, e === 'jiaqu' ? { groom: '辰', bride: '巳' } : undefined).days.filter((d) => /凶/.test(tierOf(d)));
      const say = noneWhy(ds);
      expect(say, e).toBeTruthy();
      expect(say, e).not.toMatch(/[A-Za-z]{2}|undefined/);
      const n = Number(/(\d+) 天里/.exec(say)?.[1] ?? 0), parts = [...say.matchAll(/[，、](\d+) 天/g)].map((m) => Number(m[1]));
      expect(parts.reduce((a, b) => a + b, 0), `${e} ${say}`).toBeLessThanOrEqual(n);
    }
    expect(noneWhy([])).toBe('');
  });
  it('丧事没有好日子，免费给相对好的一天', () => {
    const ds = eventMonth('2026-12', 'anzang').days.filter((d) => !isGood(d));
    expect(ds.map((d) => d.date)).toContain(leastDay(ds)!.date);
  });
});

describe('往后找：周末、上班日、年前（p16-N7、r22-8、r30-3、r03-3）', () => {
  it('给的周末真在周末、上班日真是上班日，都是 12 个月里头一个', () => {
    const office = (d: string) => wd(d) % 6 !== 0;
    for (const e of ['kaiye', 'banjia', 'kaoshi', 'qiyue'] as EventId[]) {
      const y = yearCount('2026-12', e, undefined, '2026-12-22', undefined, undefined, undefined, office);
      expect(wd(y.weekend!.date) % 6, e).toBe(0);
      expect(office(y.office!.date), e).toBe(true);
      for (const d of [y.weekend!, y.office!]) expect(d.date >= '2026-12-22' && d.tier !== undefined, e).toBe(true);
    }
  });
  it('出行 12 月：年前最好的一天在除夕以前（r03-3）', () => {
    const t = ask('m=2026-12&e=chuxing&from=2026-12-22&scope=year');
    expect(t.year.before.date < '2027-02-06' && t.year.before.date >= '2026-12-22').toBe(true);
    expect(t.year.before.tier).toMatch(/吉/);
  });
  it('「有 N 天可考虑」给得出是哪几天；看病的好日子全给（r07-6、r28-5）', () => {
    const c = ask('m=2027-01&e=chuxing&from=2026-12-22&scope=now');
    expect(c.days.filter((d: { tier: string }) => d.tier === '平')).toHaveLength(c.flat);
    const q = ask('m=2026-12&e=qiuyi&from=2026-12-22&scope=now');
    expect(q.days).toHaveLength(q.top + q.flat);
  });
  it('没给假日地区、或给错的，照样答，不报错', () => {
    expect(answerFree('/api/almanac/teaser', new URLSearchParams('m=2027-01&e=kaoshi&from=2026-12-22&scope=now&wo=zz'), NOW).status).toBeLessThan(500);
  });
});

it('假日跟着办事地：选了北京时间的，标中国大陆（r12-4）', () => {
  localStorage.setItem('huangli.where', 'cn');
  expect(holidayDefault()).toBe('cn');
});

it('我只有这几天能办：给头尾两天就整段圈上；等级一次取，钟点只取前 6 天（r10-4）', async () => {
  const days = Array.from({ length: 20 }, (_, i) => `2027-03-${String(i + 1).padStart(2, '0')}`);
  const judged = (answerMember({ kind: 'event', month: '2027-03', event: 'chuxing' } as never).body as AlmanacEventAnswer).days;
  const load = vi.fn(async (d: string) => answerMember({ kind: 'basis', date: d, event: 'chuxing' } as never).body as never);
  const addRange = vi.fn();
  render(<MyDays ics={(j) => ({ title: "出行", date: j.date })} days={days} on setOn={() => {}} clear={() => {}} remove={() => {}} pick={() => {}} loadKey="t" load={load} judge={async (ds) => judged.filter((d) => ds.includes(d.date))} addRange={addRange} min="2026-12-22" max="2099-12-31" hour={() => ({ t: '辰时', say: '辰时' })} opts={{}} doWhat="出行" out="" share={{ opts: {}, url: "" }} retryText={() => ""} />);
  await waitFor(() => expect(load).toHaveBeenCalledTimes(6));
  expect(screen.getByText(/另外 14 天也看/)).toBeTruthy();
  const [a, b] = [screen.getByLabelText(/^从/), screen.getByLabelText(/^到/)];
  fireEvent.change(a, { target: { value: '2027-04-01' } });
  fireEvent.change(b, { target: { value: '2027-04-10' } });
  fireEvent.click(screen.getByText('整段圈上'));
  expect(addRange).toHaveBeenCalledWith('2027-04-01', '2027-04-10');
});

it('哪天签、哪天考：「照常去」只给 goAnyway 名单里的（考试、看病、出行）；签约直接写等级和相对最好的一天（D-0039）', () => {
  const say = (ev: EventId, i: number) => {
    const ds = eventMonth('2027-01', ev).days, found = whichDay(ds, ds[i], '2027-01-01')!;
    const r = render(<WhichDay still={goAnyway(ev)} ask="哪天？" act="签约" value={ds[i].date} min="2027-01-01" max="2027-12-31" go={() => {}} found={found} picked={ds[i]} loadKey="t" load={async () => ({}) as never} />);
    const t = r.container.querySelector('p')!.textContent!.replace(/[\s\u200b\u2060]/g, ''); r.unmount();
    return { t, tier: tierOf(ds[i]), kind: found.kind, show: found.show.date };
  };
  const kinds = new Set<string>();
  for (let i = 3; i < 28; i++) {
    const q = say('qiyue', i); kinds.add(q.kind);
    expect(q.t).toContain(`1月${i + 1}日是${q.tier}`);
    expect(q.t).not.toMatch(/照常|日子定了/);
    if (q.kind !== 'none') expect(q.t).toContain(`是1月${Number(q.show.slice(8))}日`);
    expect(say('chuxing', i).t).toContain('照常去');
  }
  expect(kinds.size).toBeGreaterThan(1);
});

it('左右滑：滑够远才换；从屏幕边起手、竖着滑、两指都不换（r40-10）', () => {
  const go = vi.fn();
  const { container } = render(<div {...swipe(go)}><b>x</b></div>);
  const el = container.querySelector('b')!;
  const slide = (x0: number, y0: number, x1: number, y1: number, n = 1) => {
    fireEvent.touchStart(el, { touches: Array.from({ length: n }, () => ({ clientX: x0, clientY: y0 })) });
    fireEvent.touchEnd(el, { changedTouches: [{ clientX: x1, clientY: y1 }] });
  };
  slide(300, 100, 150, 110); expect(go).toHaveBeenLastCalledWith(1, el);
  slide(150, 100, 300, 110); expect(go).toHaveBeenLastCalledWith(-1, el);
  slide(10, 100, 200, 100); slide(300, 100, 280, 400); slide(300, 100, 200, 220); slide(300, 100, 100, 100, 2);
  expect(go).toHaveBeenCalledTimes(2);
});
