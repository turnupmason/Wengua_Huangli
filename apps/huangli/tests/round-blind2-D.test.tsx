/** 盲审二，修理丁：今日、我的、我家。日子、名字都是编的。 */
import { render } from '@testing-library/react';
import { nearSay } from '../src/domain/nearBest';
import { endedBy } from '../src/domain/decisive';
import { bornKids, overdue, type Jia } from '../src/services/jia';
import { kidsFor } from '../src/services/pickArgs';
import { comingDates } from '../src/services/picked';
import { homeNow } from '../src/services/digest';
import { sangHours } from '../src/services/homePlan';
import { fetchHour } from '../src/services/api';
import { readDraft } from '../src/ui/JiaCard';
import { HourClock } from '../src/ui/HourViews';
import { taishenRoom } from '../src/ui/TaishenDays';

vi.mock('../src/services/api', async (o) => ({ ...(await o<object>()), fetchHour: vi.fn() }));
beforeEach(() => localStorage.clear());
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
const put = (k: string, v: unknown) => localStorage.setItem(`huangli.${k}`, JSON.stringify(v));

it('过了预产期、没说生了的，不当已经出生', () => {
  const j = { pregnant: true, kids: [{ name: '大宝', birth: '2020-05-01' }, { name: '小宝', birth: '2027-03-25' }] } as Jia;
  expect(overdue(j, '2027-03-28')?.name).toBe('小宝');
  expect(bornKids(j, '2027-03-28').map((k) => k.name)).toEqual(['大宝']);
  expect(bornKids({ ...j, pregnant: undefined }, '2027-03-28')).toHaveLength(2);
  expect(kidsFor(j, 'banjia', '2027-03-28').map((k) => k.name)).toEqual(['大宝']);
});

it('最近那天是「平」的写明；子时过了一点就算过了', () => {
  expect(nearSay({ d: '2027-01-11', t: '平', best: { d: '2027-01-15', t: '上吉' } }, (d) => d.slice(5))).toMatch(/01-11「平」/);
  expect(nearSay({ d: '2027-01-11', t: '次吉' }, (d) => d.slice(5))).not.toMatch(/「平」/);
  expect([...endedBy(0)]).toEqual([]);
  expect([...endedBy(16)].join('')).toBe('子丑寅卯辰巳午未');
});

it('日课单的「入宅」和选日子的「搬家」同一天是一件；「头七」和「亲人头七」也是', () => {
  put('picked.v1', { banjia: '2027-03-06' });
  put('kept.v1', { 'pro:a': [{ name: '搬家入宅', date: '2027-03-06' }], zuoqi: [{ name: '头七', date: '2027-01-03', sang: true }, { name: '二七', date: '2027-01-10', sang: true }] });
  expect(comingDates('2027-01-01').filter((x) => x.date === '2027-03-06')).toHaveLength(1);
  expect(homeNow('2027-01-03', [{ name: '亲人头七', date: '2027-01-03', sang: true }]).days.filter((x) => x.sang).map((x) => x.name)).toEqual(['亲人头七', '二七']);
});

it('有丧事的日子不举满月酒、百日宴、成人礼', () => {
  put('picked.v1', { chubin: '2026-12-30' });
  const h = homeNow('2026-12-30', []);
  for (const l of ['满月酒', '百日宴', '冠笄成人礼', '剃胎头', '理发剃头']) expect(h.rest!(l, '2026-12-30'), l).toBe(true);
  expect(h.rest!('扫墓祭墓', '2026-12-30')).toBe(false);
});

it('天黑以后的钟点不拿来叫人上坟', async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2027-01-03T20:00:00') });
  for (const [say, want] of [['钟点挑亥时（21–23 点，夜里）', ''], ['钟点挑巳时（9–11 点，上午）', '9–11 点']]) {
    vi.mocked(fetchHour).mockResolvedValueOnce(say);
    expect((await sangHours(['2027-01-03']))['2027-01-03']).toBe(want);
  }
});

it('「我家」草稿只接着同一份资料填；资料在别处改过的作废', () => {
  const jia = { name: '我家', self: '男', birth: '1985-05-18' } as Jia;
  const d = (base: Jia) => sessionStorage.setItem('huangli.jia.draft', JSON.stringify({ cur: 0, adding: false, who: '已婚', draft: { ...jia, nvBirth: '1987-09-03' }, base: JSON.stringify(base) }));
  d(jia); expect(readDraft(0, jia)?.draft.nvBirth).toBe('1987-09-03');
  d({ ...jia, birth: '1990-01-01' }); expect(readDraft(0, jia)).toBeNull();
});

it('时辰盘每格是按钮，念得出过没过', () => {
  const hours = [...'子丑寅卯辰巳午未申酉戌亥'].map((zhi, i) => ({ zhi, range: `${i * 2 - 1}–${i * 2 + 1} 点`, verdict: '吉' }));
  const { container } = render(<HourClock tap now="巳" hours={hours as never} caption="" />);
  const b = [...container.querySelectorAll('.zl-tap')].map((x) => x.getAttribute('aria-label'));
  expect(b).toHaveLength(12);
  expect(b[4]).toBe('辰时，7–9 点，吉，已过，看原因');
  expect(b[6]).toBe('午时，11–13 点，吉，看原因');
});

it('胎神表连这个月的一起算：腊月在床', () => {
  expect(taishenRoom('2027-01-20').month).toBe(true); // 腊月十三
  expect(taishenRoom('2027-03-20').month).toBe(false); // 二月十三
});
