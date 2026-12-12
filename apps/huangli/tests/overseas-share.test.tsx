import { afterEach, describe, expect, it, vi } from 'vitest';
import { basisOf, eventMonth, leafOf } from '../server/almanac';
import { todayZiliao } from '../server/today-extra';
import { banquetLine, shareClock, shareText, todayShareText } from '../src/domain/share';
import { shareImageContent, todayImageContent } from '../src/domain/shareImage';
import { setWhereCn } from '../src/services/api';
import { jieHoursSay, nowClock, pastRecommendations } from '../src/ui/TodayView';

describe('从纽约替北京家人查时辰', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    setWhereCn(false);
  });

  it('月份不同，今日与选日子的图、文字都按所选日期写夏令时差', () => {
    vi.spyOn(Date.prototype, 'getTimezoneOffset').mockImplementation(function (this: Date) {
      return this.getMonth() === 6 ? 240 : 300;
    });
    for (const [date, diff] of [['2026-07-12', 12], ['2026-12-17', 13]] as const) {
      const leaf = leafOf(date);
      const hours = todayZiliao(date).hours;
      const expected = `时辰按分享人当地的钟点（比北京晚 ${diff} 小时）`;
      expect(todayImageContent(leaf, hours).clock).toEqual(expected);
      expect(todayShareText(leaf, hours)).toContain(expected);
      const judged = eventMonth(date.slice(0, 7), 'chuxing').days.find((d) => d.zonghe?.tier === '上吉')!;
      const opts = { date: judged.date, eventLabel: '出远门', judged, ev: 'chuxing', hours: basisOf(judged.date, 'chuxing').hours };
      expect(shareImageContent(opts).clock).toBe(expected);
      expect(shareText(opts)).toContain(expected);
    }
  });

  it('北京时间跨到次日，今日时辰、图、文字都按北京，只有实际写了钟点才附时区', () => {
    setWhereCn(true);
    vi.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(300);
    expect(nowClock(new Date('2026-12-12T18:00:00Z'))).toEqual({ day: '2026-12-13', h: 2 });
    const leaf = leafOf('2026-12-12');
    const hours = todayZiliao(leaf.date).hours;
    expect(todayImageContent(leaf, hours).clock).toBe('时辰按北京时间');
    expect(todayShareText(leaf, hours)).toContain('时辰按北京时间');
    expect(todayImageContent(leaf).clock).toBe('');
    expect(shareClock(leaf.date, banquetLine())).toBe('');
    expect(shareClock(leaf.date, banquetLine([{ zhi: '午', verdict: '凶' }]))).toBe('时辰按北京时间');
  });

  it('小寒在纽约上午交节，时辰说明取当地钟点', () => {
    const hours = todayZiliao('2027-01-05', -780).hours;
    expect(jieHoursSay(hours)).toContain('9:10 交小寒');
    expect(jieHoursSay(hours)).not.toContain('22:10');
  });
});

it('所选时区内整段结束才算已过，子时保留当天 23 点', () => {
  const picks = ['子', '辰', '未'].map(zhi => ({ zhi }));
  expect(pastRecommendations(picks, 8)).toEqual([]);
  expect(pastRecommendations(picks, 9)).toEqual([{ zhi: '辰' }]);
  expect(pastRecommendations(picks, 23)).toEqual(picks.slice(1));
});
