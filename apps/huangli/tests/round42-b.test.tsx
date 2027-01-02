// @vitest-environment jsdom
/** 第十一轮第二批 b 组：N34、N36、p04 三位第三十天还没好的几处。资料全是虚构的。 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { abroadYear, eveTwo } from '../src/domain/abroadYear';
import { birthLine, lateCall } from '../src/domain/callHome';
import { mineDays } from '../src/domain/digest';
import { jpSay, liuyao } from '../src/domain/liuyao';
import { dayTitle, notices } from '../src/domain/remind';
import { talkOf } from '../src/domain/talk';
import { todayShare } from '../src/domain/todayShare';
import { leafOf } from '../server/almanac';
import { digestOf } from '../server/digest';
import { see, setup } from './one-voice/kit';

beforeAll(setup);
const at = (t: string, tz = 'Asia/Shanghai') => { process.env.TZ = tz; vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(t)); };
afterEach(() => { vi.useRealTimers(); process.env.TZ = 'Asia/Shanghai'; });
const flat = (s: string) => s.replace(/[\s\u2060\u200b]/g, '');

describe('给妈妈打生日电话（N34i-1）', () => {
  const mom = { who: '妈妈', date: '2027-01-19' }, say = (h: number, tz = 'Europe/London', today = '2027-01-19') => birthLine(mom, today, h, tz).say;
  it('伦敦：下午 1 点前打；过了点先发条消息，不再叫他打', () => {
    expect(say(8)).toBe('妈妈生日，下午 1 点前打电话');
    expect(say(12)).toBe('妈妈生日，下午 1 点前打电话');
    for (const h of [13, 20]) expect(say(h)).toBe('妈妈生日，那边夜里了，先发条消息');
    expect(lateCall(mom.date, 13, 'Europe/London')!.note).toContain('明天');
  });
  it('纽约：前一晚先打；当天早上还来得及，晚上那边又天亮了', () => {
    expect(say(9, 'America/New_York', '2027-01-18')).toBe('给妈妈打生日电话，晚上 7 点以后');
    expect(say(19, 'America/New_York', '2027-01-18')).toBe('给妈妈打生日电话，现在正好');
    expect(say(9, 'America/New_York')).toContain('夜里了');
    expect(say(20, 'America/New_York')).toContain('天亮了，补个电话');
  });
  it('不差钟点、那边更早的，不说夜里了', () => { for (const tz of ['Asia/Shanghai', 'Asia/Tokyo', 'Australia/Sydney']) expect(lateCall(mom.date, 22, tz), tz).toBeUndefined(); });
});

it('小年那件写的头发哪天剪，和「理发改天」同一天（N34i-2）', () => {
  const zao = (hair?: string) => abroadYear('2026-12-23', { tz: 'Europe/London', hair }).items.find((x) => x.key === '小年')!;
  expect(zao('2027-02-01').short).toBe('打扫屋子；头发约2月1日剪');
  expect(zao('2027-02-01').how).toContain('2月1日（周一）');
  expect(`${zao('').short}${zao('').how}`).not.toMatch(/头发/); // 刚剪过、年前不用再剪的
});

it('除夕发给家里的图，头一句写两边几点；国内的、零点落在这边半夜的照旧（N34i）', () => {
  expect(eveTwo('2027-02-05', 'Europe/London')).toBe('除夕：我这边下午 4 点，是家里的零点，新年好。');
  for (const tz of ['Asia/Shanghai', 'Asia/Tokyo', 'Australia/Sydney']) expect(eveTwo('2027-02-05', tz), tz).toBe('');
  const leaf = leafOf('2027-02-05') as never, share = (two?: string) => todayShare(leaf, undefined, undefined, false, undefined, { two }).summary;
  expect(share()).toMatch(/^除夕：吃团年饭/);
  expect(share('除夕：我这边下午 4 点，是家里的零点，新年好。')).toMatch(/^除夕：我这边下午 4 点，是家里的零点，新年好。(?!.*吃团年饭)/);
});

describe('手机时区在日本的（N36i）', () => {
  it('交节那天，农历后面又有六曜又有几点几分', async () => {
    at('2027-01-05T08:20:00+09:00', 'Asia/Tokyo');
    expect(flat((await see('#/today', { ls: {}, tag: '小寒' })).txt)).toMatch(/冬月廿八(六曜)?友引，23:10交小寒/);
  }, 60_000);
  it('和国内差一天的那个月，书里那段先说清；不差的不说', () => {
    expect(jpSay('2027-02-06')).toBe('日本的旧历这个月晚一天，正月初一是2月7日。2月6日在日本还是腊月三十，所以写「大安」。');
    expect(jpSay('2027-02-07')).toContain(`所以写「${liuyao('2027-02-07')}」`);
    expect(jpSay('2027-01-21')).toBe('');
  });
  it('每天一句的标题带六曜，锁屏一行放得下（繁体「十一月」还多一个字）', () => {
    expect(dayTitle('周四', { l: '腊月十四' }, '先胜')).toBe('周四，农历腊月十四 先胜');
    expect(dayTitle('明天周四', { l: '腊月十四' }, '先胜')).toBe('明天周四，腊月十四 先胜');
    expect(dayTitle('周五', { l: '腊月初八', n: '腊八' }, '先胜')).toBe('周五，腊月初八 先胜，腊八');
    for (const day of ['周五', '明天周五']) for (const n of [undefined, '除夕', '中秋节', '小年（北方）']) expect(dayTitle(day, { l: '腊月十七', n }, '佛灭').length).toBeLessThanOrEqual(15);
    const xs = notices({ daily: '08:00' }, '2027-01-20T09:00', { days: digestOf('2027-01-20', 5), picked: [], yao: liuyao });
    expect(xs.find((x) => x.at.startsWith('2027-01-21'))!.title).toBe('周四，农历腊月十四 先胜');
  });
});

it('按他算宜理发的那天，每天一句和首页一样提理发；刚剪过的不提（N36-G）', () => {
  const x = digestOf('2027-01-09', 1)[0], hair = (t: string) => (_: string, l: string) => (l === '理发剃头' ? t : undefined);
  expect(x.yi.some((v) => /理发/.test(v))).toBe(false);
  const [mine] = mineDays([x], hair('次吉'), { days: [] } as never);
  expect(talkOf(mine, undefined).say).toContain('理发');
  expect(notices({ daily: '08:00' }, '2027-01-08T09:00', { days: [mine], picked: [] })[0].body).toContain('理发');
  expect(mineDays([x], hair('平'), { days: [] } as never)[0].k).toBeUndefined();
  expect(mineDays([x], hair('次吉'), { days: [], done: () => true } as never)[0].k).toBeUndefined();
});

it('下回收账跳到七周后，说清中间那一段没有（p04i-1）；隔得近的不说', async () => {
  at('2027-01-08T18:33:00+08:00'); // 1.43.0 换例：12 月 30 日收的，下回 1 月 24 日就有了；换 1 月 8 日收的
  localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ single: true, birth: '1995-03-12', where: 'local', name: '我' }] }));
  const { nextAgain } = await import('../src/services/goodDays');
  expect(await nextAgain('shoucai', '2027-01-08')).toMatchObject({ date: '2027-02-26', skip: '2月2日到2月25日没有合适的日子，等不及的照常办' });
  at('2026-12-30T18:33:00+08:00');
  const near = (await nextAgain('shoucai', '2026-12-30'))!;
  expect(near.date).toBe('2027-01-24'); expect(near.skip).toBeUndefined();
}, 60_000);
