// 官网按月页和 App 选日子：同一个月、都没填资料，头一个推荐是同一天（第七轮盲审：1月理发官网 11日、App 15日；装修官网给元旦、App 让开放假）
import { describe, expect, it } from 'vitest';
import { plainSkip, teaserOf } from '../server/almanac';
import { office, pickMonth, WORK_FIRST } from '../server/zeriMonth';
import { tierOf, type EventId } from '../src/domain/almanacShared';
import { holidayOf } from '../src/domain/holidays';
import { cardBase, cardRows, type CardOpts } from '../src/domain/pickCard';
import type { Teaser } from '../src/services/api';

const today = '2026-12-30', weekend = (d: string) => new Date(d).getUTCDay() % 6 === 0 && !holidayOf(d, 'cn')?.work;
const EVS: EventId[] = ['banjia', 'kaiye', 'chuxing', 'qiyue', 'titou', 'dongtu', 'anchuang', 'zhuangxiu', 'yanke', 'jisi', 'qifu', 'anji', 'shoucai', 'anzao'];
const app = (ev: EventId, m: string) => {
  const skip = plainSkip(ev, m), wo = WORK_FIRST.has(ev) ? office : undefined;
  const t = teaserOf(m, ev, undefined, null, undefined, undefined, false, today, undefined, 'now', undefined, wo, skip) as unknown as Teaser;
  return cardRows(t, { ...cardBase(ev, today), month: m, today, weekend, skip: [...skip], ...(wo ? { office: wo } : {}) } as CardOpts).filter((r) => r.day.date.startsWith(m));
};
describe.each(EVS)('%s：官网按月页头一天＝App 头一天', (ev) => {
  it('2027 年十二个月', () => {
    const diff: string[] = [];
    for (let i = 1; i < 13; i++) {
      const m = `2027-${String(i).padStart(2, '0')}`, p = pickMonth({ slug: ev, name: '', ev, doing: '' }, m, null), site = p.lead ?? p.best, rows = app(ev, m);
      if (!site || !rows.length) { if (!!site !== !!rows.length && p.top) diff.push(`${m} 有一边没有`); continue; }
      // 出远门：App 头一行先给等不得的人最早能走的「平」，卡上写明；好日子那行和官网同一天
      const row = ev === 'chuxing' && p.top ? rows.find((r) => /吉/.test(r.day.tier))! : rows[0];
      if (p.top ? row.day.date !== site.date : ev === 'chuxing' && row.day.date !== site.date) diff.push(`${m} 官网${site.date}${tierOf(site)} App${row.day.date}${row.day.tier}`);
      if (ev === 'chuxing' && rows[0] !== row) expect(rows[0].tags[0]).toMatch(/最近能走的/);
    }
    expect(diff).toEqual([]);
  }, 60000);
});
it('最早那天只有一两个钟点的：最好那天排头，最早的另起一行，不藏', () => {
  const p = pickMonth({ slug: 'titou', name: '理发', ev: 'titou', doing: '理发' }, '2027-01', null);
  expect([p.best?.date, p.lead, p.early?.date]).toEqual(['2027-01-15', undefined, '2027-01-11']);
});
