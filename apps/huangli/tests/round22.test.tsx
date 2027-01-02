/** 第二十二批：第三次重走以前收的小条。 */
process.env.TZ = 'Asia/Shanghai';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { see, setup } from './one-voice/kit';
import { dreamThemes, knownGone } from '../src/domain/dreamPlain';
import { drawTodayShort, todayImageContent } from '../src/domain/shareImage';
import { searchEvents } from '../src/domain/eventSearch';
import { exName } from '../src/services/ta';
import { memoIcs } from '../src/services/nextAsk';
import { icsCalendar } from '../src/domain/ics';
import { teaserOf } from '../server/almanac';
import { cardRows } from '../src/domain/pickCard';
import { lineItems, nextDays, putAsk, setAnswer } from '../src/services/homeLine';
import { slowSay } from '../src/domain/calendarShare';
import { clearOldCal, oldCal, keepDates, calHour, caresHair, markCal, setLastEvent, setPicked } from '../src/services/picked';
import { keepChange } from '../src/services/pickedCheck';

beforeAll(setup);
const leaf = (festival: string) => ({ date: '2027-02-06', lunarLabel: '正月初一', ganzhi: '丙辰', huangHei: '黄道', yi: ['祭祀拜神'], ji: [], festival }) as never;

describe('第二十二批', () => {
  it('过节那天分享图换红顶，清明、平常日子不换', () => {
    expect(todayImageContent(leaf('春节')).fest).toBe(true);
    expect(todayImageContent(leaf('')).fest).toBe(false);
    expect(todayImageContent(leaf('清明节')).fest).toBe(false);
  });
  it('过年安排能存成图片', async () => {
    vi.setSystemTime(new Date('2026-12-28T12:15:00+08:00'));
    expect((await see('#/guonian', {})).face.join('\n')).toContain('存成图片');
  }, 60_000);
  it('首页往后看的几行：明天和往后在前，过年和别人在后', async () => {
    vi.setSystemTime(new Date('2027-01-10T12:15:00+08:00'));
    const t = (await see('#/today', {})).face.join('\n');
    expect(t.indexOf('下周怎么安排')).toBeGreaterThan(-1);
    expect(t.indexOf('过年安排')).toBeGreaterThan(t.indexOf('下周怎么安排'));
  }, 60_000);
  it('梦见亲人先说人；以前记过已经过世的，不再叫人打电话（p21c-1）', () => {
    expect(dreamThemes('梦见外婆在厨房给我做饭')[0].word).toBe('外婆');
    for (const b of ['外婆去世了又回来看我', '梦见外婆，她去年走了', '去世的外婆']) expect(dreamThemes(knownGone('又梦见外婆了，她在厨房给我做饭', [b]))[0].word).toBe('过世的外婆');
    expect(knownGone('又梦见外婆了', ['梦见外婆去世'])).toBe('又梦见外婆了'); // 只是梦见，不当真
  });
  it('搜「租房搬家」点搬家入宅，记成搬家；签约那条才叫签租约（p16c-1）', () => {
    const hits = searchEvents('租房搬家').hits, of = (id: string) => hits.find((h) => h.id === id);
    expect(of('banjia')?.said ?? '搬家').toBe('搬家');
    expect(of('qiyue')?.said).toBe('签租约');
  });
  it('搜神明、藏历节日，不给「出行」（r18c-6、N18-H）', () => {
    expect(searchEvents('三山国王').hits[0]?.id).toBe('jisi');
    expect(searchEvents('藏历新年').hits[0]?.id).toBe('yanke');
  });
  it('点了「知道了」，日历里那条写的旧钟点还记着（r36c-1）', () => {
    vi.setSystemTime(new Date('2026-12-23T12:15:00+08:00'));
    localStorage.clear();
    setPicked('banjia', '2027-01-23', '搬家');
    markCal('banjia', '2027-01-23', '午时（11–13 点，中午）');
    keepChange({ event: 'banjia', date: '2027-01-23' } as never);
    expect(calHour('banjia', '2027-01-23')).toContain('11–13');
  });
  it('没看过理发、看的是别的事：不念叨「理发改天」；头一回来的、看过理发的照说（N18-P、r02-Q）', () => {
    localStorage.clear();
    expect(caresHair()).toBe(true);
    setLastEvent('chuxing');
    expect(caresHair()).toBe(false);
    setLastEvent('titou');
    expect(caresHair()).toBe(true);
    localStorage.clear();
  });
  it('出成绩那天，日历当天再响一次（L01-Y）', () => {
    vi.setSystemTime(new Date('2026-12-23T12:15:00+08:00'));
    const t = icsCalendar([memoIcs({ name: '考试出成绩', date: '2027-01-13' })]);
    expect(t.match(/BEGIN:VALARM/g)?.length).toBe(2);
    expect(t).toContain('今天：考试出成绩');
  });
  it('室友、同事只记着，不劝约', () => {
    for (const n of ['室友', '同事', '老板']) expect(exName(n)).toBe(true);
    expect(exName('小美')).toBe(false);
  });
  it('从首页红框点「看看原因」：旧钟点的换法还在', async () => {
    vi.setSystemTime(new Date('2026-12-23T12:15:00+08:00'));
    const t = (await see('#/pick?e=chuxing&m=2027-01', { jia: { single: true, birth: '1990-05-05', kids: [] } })).face.join('\n');
    expect(t).not.toContain('除夕那天，赶着回家的选这天，这天除夕');
  }, 60_000);
  it('换了日子，手机日历里旧的那条一直提到说删好为止（r12-N1）', () => {
    vi.setSystemTime(new Date('2026-12-23T12:15:00+08:00'));
    localStorage.clear();
    setPicked('jiaqu', '2027-05-24', '婚礼');
    markCal('jiaqu', '2027-05-24', '');
    setPicked('jiaqu', '2027-05-15', '婚礼');
    expect(oldCal('jiaqu', '2027-05-15')).toBe('2027-05-24');
    setPicked('jiaqu', '2027-05-16', '婚礼');
    expect(oldCal('jiaqu', '2027-05-16')).toBe('2027-05-24');
    clearOldCal('jiaqu', '2027-05-16');
    expect(oldCal('jiaqu', '2027-05-16')).toBeUndefined();
    localStorage.clear();
  });
  it('前面有同一等的日子，后面那天不说「最早」（r12c-1）', () => {
    const d = (date: string, tier = '次吉') => ({ date, tier });
    const rows = cardRows({ top: 3, flat: 0, part: null, near: d('2027-05-09'), lead: d('2027-05-15'), best: d('2027-05-24') } as never, { month: '2027-05', today: '2026-12-23', weekend: () => false });
    expect(rows.find((r) => r.day.date === '2027-05-15')!.tags.join()).not.toContain('最早');
  });
  it('婚嫁那天白天没有好钟点，预告就写明（r11-B7）', () => {
    const t = teaserOf('2027-09', 'jiaqu', { groom: '子', bride: '寅', groomGz: '丙子', brideGz: '戊寅' } as never, null as never);
    expect(t.best).toMatchObject({ date: '2027-09-20', nh: true });
  });
  it('记过的付款刚过，不再问「哪天付款」（r27c-1）', () => {
    localStorage.clear();
    vi.setSystemTime(new Date('2027-01-21T12:15:00+08:00'));
    expect(nextDays('签合同', 'qiyue', '2027-01-21').some((x) => x.what === '付款')).toBe(true);
    keepDates('next', [{ name: '付款', date: '2027-01-08', hash: '#/today?d=2027-01-08' }]);
    expect(nextDays('签合同', 'qiyue', '2027-01-21').some((x) => x.what === '付款')).toBe(false);
    localStorage.clear();
  });
  it('深色手机出的图和浅色一样（第 33 批第 11 组：分享图不分深浅，发出去别人看到的是同一张；原 r35「手机深色时用深色」改成预览里挑「大字」「月色」）', () => {
    const take = () => { const log: string[] = []; const ctx = new Proxy({ measureText: (t: string) => ({ width: [...t].length * 30 }), fillText: (t: string, x: number, y: number) => void log.push(`${t}@${x},${y}`) } as Record<string, unknown>, { get: (t, k) => t[k as string] ?? (() => undefined), set: (t, k, v) => { t[k as string] = v; if (k === 'fillStyle') log.push(String(v)); return true; } }); drawTodayShort({ getContext: () => ctx } as never, todayImageContent(leaf('春节'))); return log; };
    const mm = window.matchMedia, light = take();
    window.matchMedia = (() => ({ matches: true })) as never;
    const dark = take();
    window.matchMedia = mm;
    expect(light.length).toBeGreaterThan(20);
    expect(dark).toEqual(light);
  });
  it('太岁冲新人的那年，选日子和合婚同一句「宜缓」（r12-N8）', () => {
    expect(slowSay('2027-05-24', { groom: '亥', bride: '丑' } as never)).toContain('2027年有老讲究说新人别急着结婚');
    expect(slowSay('2027-05-24', { groom: '亥', bride: '辰' } as never)).toBe('');
  });
  it('签完合同答了「顺利」、付款没记的，首页接着问；点了不用就收（r27-D4）', () => {
    localStorage.clear();
    vi.setSystemTime(new Date('2027-01-02T12:15:00+08:00'));
    setPicked('qiyue', '2027-01-01', '签合同');
    expect(lineItems('2027-01-02').some((x) => x.ask === 'next')).toBe(false);
    setAnswer({ name: '签合同', date: '2027-01-01' }, 'ok');
    expect(lineItems('2027-01-02').find((x) => x.ask === 'next')?.name).toContain('哪天付款');
    putAsk('签合同|2027-01-01', 'x');
    expect(lineItems('2027-01-02').some((x) => x.ask === 'next')).toBe(false);
    localStorage.clear();
  });
});
