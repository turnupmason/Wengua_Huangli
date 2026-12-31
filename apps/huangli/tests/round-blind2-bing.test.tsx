/** 盲审第二轮（丙：选日子）。只改怎么说、怎么列，等级和先后不动。 */
import { describe, expect, it } from 'vitest';
import { answerFree, eventMonth } from '../server/almanac';
import { noHourDay, tierOf } from '../src/domain/almanacShared';
import { cardRows, rowSay, warnSay, type CardOpts } from '../src/domain/pickCard';
import { hourUse } from '../src/domain/decisive';
import { dayOnly, lateSay, roadFlat } from '../src/domain/rank';
import { taishenHeed } from '../src/domain/taishen';
import { kidTooEarly } from '../src/services/jia';
import type { Teaser, TeaserDay } from '../src/services/api';

const NOW = new Date('2026-12-30T15:00:00Z');
const wkend = (d: string) => new Date(`${d}T12:00:00Z`).getUTCDay() % 6 === 0;
const opts = (month: string): CardOpts => ({ month, today: '2026-12-30', weekend: wkend });
const ask = (e: string, m: string, scope = 'now', more = {}) => answerFree('/api/almanac/teaser', new URLSearchParams({ e, m, from: '2026-12-30', scope, ...more }), NOW).body as Teaser;

describe('白天只有几点能用', () => {
  it('都在 7–21 点里的写明是白天；从清早 5 点算起的写明 5–21 点里', () => {
    expect(dayOnly('只有 11–13 点能用')).toBe('白天只有 11–13 点能用');
    expect(dayOnly('只有 19–21 点能用')).toBe('7–21 点里只有 19–21 点能用');
    expect(dayOnly('只有 5–7 点能用')).toBe('5–21 点里只有 5–7 点能用'); // 盲审三 t25f-3：夜里那段也标「大吉」，光写「只有」打架
  });
  it('出行「平」又没有好时辰：不再说只有几点能用', () => {
    const j = eventMonth('2027-01', 'chuxing').days.concat(eventMonth('2027-02', 'chuxing').days, eventMonth('2027-03', 'chuxing').days).find((d) => tierOf(d) === '平' && noHourDay(d))!;
    expect(roadFlat(j, 'chuxing')).toBe(true);
    expect(lateSay(j, 'chuxing')).toBe('');
    expect(roadFlat(j, 'banjia')).toBe(false);
    expect(roadFlat({ cautions: j.cautions, zonghe: { tier: '上吉' } }, 'chuxing')).toBe(false);
  });
});

describe('没满月、没百日的提前知道', () => {
  const jia = { kids: [{ name: '宝宝', birth: '2027-03-25' }] };
  it('满月酒按第 30 天、百日按第 100 天', () => {
    expect(kidTooEarly(jia, '2027-04-22', '满月酒')).toBeTruthy();
    expect(kidTooEarly(jia, '2027-04-23', '满月酒')).toBeFalsy();
    expect(kidTooEarly(jia, '2027-07-01', '百日宴')).toBeTruthy();
    expect(kidTooEarly(jia, '2027-07-02', '百日宴')).toBeFalsy();
    expect(kidTooEarly({}, '2027-01-01', '满月酒')).toBeFalsy();
  });
});

describe('卡上的提醒', () => {
  it('请客逢赤口日：头一条带一句（s12m-8）；搬家不带', () => {
    const d = ask('yanke', '2027-07');
    const ck = ([d.best, d.lead, d.weekend, ...(d.days ?? [])] as (TeaserDay | undefined)[]).filter((x) => x?.ck);
    expect(ck.length).toBeGreaterThan(0);
    const rows = cardRows(d, opts('2027-07')), r = { ...rows[0], day: { ...rows[0].day, ck: true as const } };
    expect(warnSay(r.day, { ev: 'yanke' } as Parameters<typeof warnSay>[1]).join()).toContain('逢赤口日');
    expect(rowSay(r, opts('2027-07'))).toBeTruthy();
    expect(JSON.stringify(ask('banjia', '2027-01'))).not.toContain('"ck"');
  });
  it('避开老讲究的排前面时，更早能用的那几天也写出来（s25m-4）', () => {
    const y = ask('jiaqu', '2027-05', 'year', { b: '亥', g: '戌', bg: '己亥', gg: '甲戌' });
    expect(y.year?.over?.more?.length ?? 0).toBeGreaterThan(0);
    const rows = cardRows({ ...y, top: 0, flat: 0 } as Teaser, opts('2027-05'));
    expect(rows.map((x) => `${x.tags.join()}${x.note ?? ''}`).join()).toMatch(/老讲究轻一些的/);
    expect(rows.map((x) => x.note ?? '').join()).toMatch(/更早的.*8月25日/);
  });
  it('家有孕妇安床：说清哪几个月、能等到什么时候', () => {
    expect(taishenHeed('腊月十六', '壬寅', 'anchuang')).toMatch(/农历.*正月/);
    expect(taishenHeed('腊月十六', '壬寅', 'banjia')).toContain('搬家时床请别人搬，摆好就别再挪');
    expect(taishenHeed('腊月十六', '壬寅', 'titou')).toBe('');
  });
  it('搬家的钟点说的是进新家门', () => {
    const hours = [{ zhi: '巳', verdict: '大吉', range: '9–11点', good: [], bad: [] }] as unknown as Parameters<typeof hourUse>[2];
    expect(hourUse('banjia', null, hours).say).toContain('进新家门');
  });
});
