// @vitest-environment jsdom
/** 盲审第三轮「理发、出行、宴客」改过的几处（t22m、t25f、t17m）。资料虚构。 */
import { beforeAll, afterAll, describe, expect, it, vi } from 'vitest';
import { cardRows, type CardOpts } from '../src/domain/pickCard';
import { dayOnly } from '../src/domain/rank';
import { homeYear } from '../src/services/homeYear';
import { noteSay } from '../src/services/goodDays';
import { sameHour } from '../src/services/homePlan';
import { answerTeaser } from '../server/almanac';
import type { Teaser } from '../src/services/api';
import { fill, see, setup } from './one-voice/kit';

const NOW = new Date('2026-12-22T01:20:00Z');
const ask = (more: Record<string, string>) => answerTeaser((k) => (({ e: 'titou', from: '2026-12-22', ...more }) as Record<string, string>)[k] ?? null, NOW).body as Teaser;
const flat = (s: string) => s.replace(/[\u200b\u2060\ufeff\s]/g, '');

it('更早的好周末因那天有事让开：卡上说一声；没让开就不说（t22m-1）', () => {
  const o: CardOpts = { month: '2027-01', today: '2026-12-22', weekend: (d) => new Date(`${d}T00:00:00Z`).getUTCDay() % 6 === 0, skipWhy: () => '那天你定了入宅' };
  const rows = (skip?: string) => cardRows({ ...ask({ m: '2027-01', scope: 'now', ...(skip ? { skip } : {}) }), year: ask({ m: '2027-01', scope: 'year', ...(skip ? { skip } : {}) }).year }, o);
  expect(rows().find((r) => r.tags.some((t) => /周末好日子/.test(t)))!.day.date).toBe('2027-01-23');
  expect(rows().some((r) => r.note)).toBe(false);
  const wk = rows('2027-01-23').find((r) => r.tags.some((t) => /周末好日子/.test(t)))!;
  expect(wk.day.date).toBe('2027-03-06');
  expect(wk.note).toBe('更早的1月23日（周六）是次吉，那天你定了入宅');
});

it('看这一年：二月二不拿平常办事的钟点叫人理发（t22m-2、t17m-5）', () => {
  const r = homeYear('2026-12-30', {}, { '2027-03-09': '7–9 点' }).flatMap((m) => m.rows).find((x) => x.date === '2027-03-09')!;
  expect(r.title).toContain('龙抬头');
  expect(r.hour).toBe('办事挑 7–9 点');
});

it('「只有几点能用」处处写明是哪一段里（t25f-3）', () => {
  expect(dayOnly('只有 5–7 点能用')).toBe('5–21 点里只有 5–7 点能用');
  expect(dayOnly('只有 11–13 点能用')).toBe('白天只有 11–13 点能用');
  expect(dayOnly('只有 22:10–23 点能用')).toBe('只有 22:10–23 点能用');
  expect(noteSay('只有 11–13 点能用')).toBe('白天只有 11–13 点能用');
});

describe('页面上', () => {
  beforeAll(async () => { await setup(); });
  afterAll(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('正月那句写在 3月6日自己下面，不在页顶（t25f-9）', async () => {
    const p = await see('#/pick?e=titou&m=2027-01', { ls: { 'huangli.picked.v1': { banjia: '2027-01-23' } } });
    const t = p.lines.map(flat);
    expect(t.some((x) => /^3月6日.*是正月/.test(x))).toBe(false);
    expect(t.join('\n')).toMatch(/周末好日子.*更早的1月23日（周六）是次吉，那天你定了.*正月廿九，家里讲究的等出正月/);
  }, 120_000);

  it('推算：只有几点和选日子同一句；方向说清是两套合起来（t25f-3、4）', async () => {
    const at = async (d: string, f: string) => flat((await see('#/tuisuan/chuxing', { tag: d + f, act: async (c) => { await fill([''], /./)(c).catch(() => {}); const { fireEvent } = await import('@testing-library/react'); fireEvent.change(c.querySelector('select')!, { target: { value: f } }); await fill([d], /看出行/)(c); } })).txt);
    const a = await at('2027-01-15', '正南');
    expect(a).toContain('5–21点里只有5–7点能用');
    expect(a).toContain('按卯时算，正南吉；可这天本身不利正南，合起来八个方向都有忌讳');
    expect(await at('2027-01-23', '')).toContain('白天只有11–13点能用');
  }, 120_000);

  it('出门没有好钟点：选日子、推算、今日都先叫人避开大凶那几段，候选里不叫人另挑一天（t24m-1）', async () => {
    const d = '2027-02-26', pages = [await see(`#/pick?e=chuxing&m=2027-02&d=${d}`), await see(`#/today?d=${d}`), await see('#/tuisuan/chuxing', { tag: 'road', act: async (c) => { await fill([d], /看出行/)(c); } })];
    for (const p of pages) {
      expect(flat(p.txt)).toContain('照常走，避开7–11、13–15、17–19点'); // 大凶的 7–9、13–15，加上长途避的 9–11、17–19：三处同一份，一段都不漏（盲审七 y25m-1）
      expect(flat(p.txt)).not.toMatch(/没约的另挑一天/);
    }
  }, 120_000);

  it('同一天两件事抢同一个钟点，说一声；错得开的不说（t25f-2）', async () => {
    localStorage.clear();
    localStorage.setItem('huangli.picked.v1', JSON.stringify({ kaiye: '2027-01-11', titou: '2027-01-11' }));
    expect(await sameHour({ event: 'titou', name: '理发', date: '2027-01-11' }, '2026-12-22')).toMatch(/^这天开业.*也是 7–9 点，赶不开的换一天$/);
    localStorage.setItem('huangli.picked.v1', JSON.stringify({ titou: '2027-01-11' }));
    expect(await sameHour({ event: 'titou', name: '理发', date: '2027-01-11' }, '2026-12-22')).toBe('');
  }, 60_000);
});
