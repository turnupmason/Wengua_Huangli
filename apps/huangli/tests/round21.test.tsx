/** 第二十一批（30 天验收，过线 8 分）：分享带上能用的钟点、占问过了那天才问、凶日不叫人换过去、过世的亲人不叫打电话。 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

process.env.TZ = 'Asia/Shanghai';
import { askFrom, type Ask } from '../src/domain/asks';
import { previewShareText } from '../src/domain/calendarShare';
import { knownGone } from '../src/domain/dreamPlain';
import { searchEvents } from '../src/domain/eventSearch';
import { shenDays } from '../src/domain/lunarNext';
import { notices } from '../src/domain/remind';
import { todayShare } from '../src/domain/todayShare';
import { askSide } from '../src/services/jia';

beforeEach(() => { localStorage.clear(); vi.useFakeTimers({ now: new Date('2026-12-23T09:00:00+08:00') }); });

describe('占问：说了哪天的，过了那天才问（r22b-4）', () => {
  const a = (q: string): Ask => ({ q, date: '2026-12-23', time: '09:00', gong: '大安' }); // 周三
  it.each([['后天面谈顺不顺', '2026-12-26'], ['明天见客户顺不顺', '2026-12-25'], ['周五开会顺不顺', '2026-12-26'], ['下周二答辩能不能过', '2026-12-30'], ['借钱还不还', '2026-12-24']])('%s → %s', (q, d) => expect(askFrom(a(q))).toBe(d));
});

describe('分享的字和图', () => {
  it('只有几点能用、清明，跟着发出去（r33-30-1）', () => {
    const t = previewShareText({ date: '2027-04-05', eventLabel: '开业开张', ev: 'kaiye', previewTier: '上吉', notes: ['只有 13–15 点能用', '这天是清明，民间少办喜事，介意的用5月24日（周一）'] } as never);
    expect(t).toContain('只有 13–15 点能用'); expect(t).toContain('介意的用5月24日'); expect(t).toContain('上吉');
  });
  it('正月初四到初八开业：照习俗开，不写大凶（r33-30-2）', () => {
    const t = previewShareText({ date: '2027-02-09', eventLabel: '开业开张', ev: 'kaiye', previewTier: '大凶', asIs: true, notes: ['老店年后开门照习俗开，不用挑'] } as never);
    expect(t).toContain('照习俗开'); expect(t).not.toMatch(/凶|换到/);
  });
  it('今日图：不放安葬、扫墓，写上圣诞节（r38-3、-4）', () => {
    const leaf = { date: '2026-12-25', lunarLabel: '冬月十七', ganzhi: '丁未', huangHei: '黄道', yi: ['扫墓祭墓', '理发剃头'], ji: ['安葬', '出行远行'], tiers: {} };
    const x = todayShare(leaf as never, undefined, undefined, false, undefined, { west: '圣诞节' });
    expect(x.lunar).toContain('圣诞节'); expect([...x.yi, ...x.ji].join()).not.toMatch(/葬|墓/);
  });
});

it('拜财神的：正月初五迎财神，前一晚响（r33-4）', () => {
  const gods = shenDays(['财神'], '2026-12-23');
  expect(gods.find((x) => /^迎/.test(x.what ?? ''))).toMatchObject({ date: '2027-02-10', what: '迎财神' });
  const n = notices({ gods: ['财神'] } as never, '2026-12-23T09:00', { days: [], picked: [], gods });
  expect(n.find((x) => x.at === '2027-02-09T20:00')?.title).toBe('明天正月初五，迎财神');
});

it('人在洛杉矶，国内妈妈的生日：前一晚 8 点就响（r37-1）', () => {
  vi.useRealTimers();
  const tz = vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({ timeZone: 'America/Los_Angeles' } as never);
  const home = [{ date: '2027-01-09', tell: '2027-01-06', title: '妈妈生日', birth: true, lunar: '腊月初二' }];
  const n = notices({ birth: true } as never, '2026-12-23T09:00', { days: [], picked: [], home: home as never });
  tz.mockRestore();
  expect(n.find((x) => x.at === '2027-01-08T20:00')?.title).toBe('国内已经是妈妈生日');
});

it('梦：以前写过外婆去世的，再梦见照过世的看（p21-L1）', () => {
  expect(knownGone('又梦见外婆了，给我做饭', ['梦见去世的外婆跟我说话'])).toContain('过世的外婆');
  expect(knownGone('梦见妈妈做饭', ['梦见去世的外婆跟我说话'])).toBe('梦见妈妈做饭');
});

it('搜奶粉、月嫂：不用挑日子（r40-新8）', () => {
  for (const q of ['囤奶粉', '月嫂', '月子']) { const r = searchEvents(q); expect(r.hits, q).toEqual([]); expect(r.none, q).toMatch(/不用挑日子/); }
});

it('只填了孕妇的生日：先问拿手机的是哪一位（r40-新6）', () => {
  expect(askSide({ nvBirth: '1996-05-02', pregnant: true } as never)).toBe(true);
  expect(askSide({ nvBirth: '1996-05-02', pregnant: true, self: '女' } as never)).toBe(false);
  expect(askSide({ nvBirth: '1996-05-02' } as never)).toBe(false);
});
