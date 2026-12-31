import { afterEach, describe, expect, it, vi } from 'vitest';
import { basisOf, eventMonth, leafOf } from '../server/almanac';
import { todayZiliao } from '../server/today-extra';
import { banquetLine, shareClock, shareText, todayShareText } from '../src/domain/share';
import { shareImageContent, todayImageContent } from '../src/domain/shareImage';
import { setWhereCn, setZone, tzOf, tzName } from '../src/services/api';
import { nowClock, pastRecommendations } from '../src/ui/TodayView';
import { jieClock } from '../src/domain/hourSay';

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
      void diff; // 2026-12-17 创始人：「比北京晚多少小时不需要，都是当地时间起的」——不写时差
      expect(todayImageContent(leaf, hours).clock).toBe('时辰按发的人当地时间'); // 盲审七 y58m-2：发出去的写明哪边的时间（仍不写时差）
      expect(todayShareText(leaf, hours)).toContain('（问卦•黄历；时辰按发的人当地时间；传统民俗参考）');
      expect(todayShareText(leaf, hours)).not.toContain('比北京');
      const judged = eventMonth(date.slice(0, 7), 'chuxing').days.find((d) => d.zonghe?.tier === '上吉')!;
      const opts = { date: judged.date, eventLabel: '出远门', judged, ev: 'chuxing', hours: basisOf(judged.date, 'chuxing').hours };
      expect(shareImageContent(opts).clock).toBe('时辰按发的人当地时间');
      expect(shareText(opts)).not.toContain('比北京');
    }
  });

  it('北京时间跨到次日，今日时辰、图、文字都按北京，只有实际写了钟点才附时区', () => {
    setWhereCn(true);
    vi.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(300);
    expect(nowClock(new Date('2026-12-12T18:00:00Z'))).toEqual({ day: '2026-12-13', h: 2 });
    const leaf = leafOf('2026-12-12');
    const hours = todayZiliao(leaf.date).hours;
    expect(todayImageContent(leaf, hours).clock).toBe('时辰按北京时间'); // 盲审七 y58m-2：发出去的写明哪边的时间（仍不写时差）
    expect(todayShareText(leaf, hours)).toContain('（问卦•黄历；时辰按北京时间；传统民俗参考）');
    expect(todayImageContent(leaf).clock).toBe('');
    expect(shareClock(leaf.date, banquetLine())).toBe('');
    expect(shareClock(leaf.date, banquetLine([{ zhi: '午', verdict: '凶' }]))).toBe('时辰按北京时间'); // 这句写了「午宴（11–15 点）」
  });

  it('小寒在纽约上午交节，时辰说明取当地钟点', () => {
    const hours = todayZiliao('2027-01-05', -780).hours;
    expect(hours.map((h) => jieClock(h)?.at).find(Boolean)).toBe('9:10'); // 首屏那句不再写钟点（第三十三批 H4），说明里的钟点从这里来
    expect(hours.some((h) => /22:10 交/.test((h.notes ?? []).join('').replace(/（[^）]*）/g, '')))).toBe(false);
  });
});

// 第八轮 D2（x12）：这一天的子时是前一天 23–1 点，过了 1 点就算已过（原断言「23 点仍有当天的子时」是错的）
it('所选时区内整段结束才算已过，子时是前一天 23–1 点', () => {
  const picks = ['子', '辰', '未'].map(zhi => ({ zhi }));
  expect(pastRecommendations(picks, 0)).toEqual([]);
  expect(pastRecommendations(picks, 8)).toEqual([{ zhi: '子' }]);
  expect(pastRecommendations(picks, 9)).toEqual([{ zhi: '子' }, { zhi: '辰' }]);
  expect(pastRecommendations(picks, 23)).toEqual(picks);
});

it('按自选城市逐日换算，日评、即时钟点、图片和文字共用同一时区', () => {
  try {
    expect(setZone('America/New_York')).toBe(true);
    expect(setZone('Bad/City')).toBe(false);
    expect(tzName('2026-12')).toBe('America/New_York');
    expect(nowClock(new Date('2026-12-13T02:00:00Z'))).toEqual({ day: '2026-12-12', h: 21 });
    for (const [date, offset, code] of [['2026-07-12', -240, '比北京晚 12 小时'], ['2026-12-17', -300, '比北京晚 13 小时']] as const) {
      expect(tzOf(date)).toBe(offset);
      const leaf = leafOf(date);
      const hours = todayZiliao(date, offset - 480).hours;
      void code; const expected = '时辰按纽约时间'; // 2026-12-17 创始人：「比北京晚多少小时不需要，都是当地时间起的」——不写时差
      expect(todayImageContent(leaf, hours).clock).toBe(expected);
      expect(todayShareText(leaf, hours)).toContain(expected);
    }
    expect(setZone('Asia/Kathmandu')).toBe(true);
    expect(tzOf('2026-02-01')).toBe(345);
  } finally { setWhereCn(false); }
});

it('原生容器分享可访问的网页，网页保留原路径，通用宜忌标明事项', async () => {
  const { shareBase, utcLabel } = await import('../src/domain/share');
  expect(shareBase(new URL('capacitor://localhost/'))).toBe('https://wengualabs.com/huangli/app/');
  expect(shareBase(new URL('https://example.com/app/?token=x'))).toBe('https://example.com/app/');
  expect(utcLabel(-210)).toBe('比北京晚 11 小时 30 分'); // 不写 UTC（2026-12-16）
  expect(utcLabel(480)).toBe('和北京同一时间');
  expect(utcLabel(540)).toBe('比北京早 1 小时');
  expect(shareText({ date: '2026-12-12', eventLabel: '搬家入宅' })).toContain('搬家入宅，2026年12月12日');
});

it('分享时差签入链接，老链接仍可核验', async () => {
  const { signShare, verifyShare, canonical } = await import('../server/shareSign');
  const q = new URLSearchParams('e=kaiye&d=2026-12-18');
  expect(canonical(q)).not.toContain('off=');
  q.set('s', await signShare('test', q));
  expect(await verifyShare('test', q)).toBe(true);
  q.set('off', '480');
  expect(await verifyShare('test', q)).toBe(false);
  q.set('s', await signShare('test', q));
  q.set('off', '-300');
  expect(await verifyShare('test', q)).toBe(false);
});

it('游客已看到的周末预告保留等级，平不写好日子', () => {
  const text = shareText({ date: '2026-12-20', eventLabel: '破土动工', previewTier: '平' });
  expect(text).toContain('破土动工，2026年12月20日（周日）：平');
  expect(text).not.toMatch(/未作专项判断|好日子/);
});

it('切换家庭时按各自城市显示时辰，改动一套不会覆盖其他家庭或全局时区', () => {
  const key = 'huangli.jia.v2';
  const store = { cur: 0, sets: [{ name: '甲家' }, { name: '乙家', where: 'cn' }] };
  try {
    localStorage.setItem('huangli.where', 'Europe/London');
    localStorage.setItem(key, JSON.stringify(store));
    expect(setZone('America/New_York')).toBe(true);
    expect(tzName('2026-07-15')).toBe('America/New_York');
    const saved = JSON.parse(localStorage.getItem(key)!);
    localStorage.setItem(key, JSON.stringify({ ...saved, cur: 1 }));
    expect(tzOf('2026-07-15')).toBeNull();
    expect(setZone('Asia/Tokyo')).toBe(true);
    expect(tzOf('2026-07-15')).toBe(540);
    const next = JSON.parse(localStorage.getItem(key)!);
    localStorage.setItem(key, JSON.stringify({ ...next, cur: 0 }));
    expect(tzOf('2026-07-15')).toBe(-240);
    expect(localStorage.getItem('huangli.where')).toBe('Europe/London');
  } finally {
    localStorage.removeItem(key);
    localStorage.removeItem('huangli.where');
  }
});
