// 人在国外的钟点（30 天验收 N33-1、2、3，N34-6）
import { describe, expect, it } from 'vitest';
import { aheadOf, callHome, eveHome } from '../src/domain/callHome';
import { jieClock } from '../src/domain/hourSay';
import { careOf } from '../src/domain/familyDays';
import { todayZiliao } from '../server/today-extra';
import { soonDays } from '../src/services/homePlan';
import { addPicked } from '../src/services/picked';
import { isSecret } from '../src/domain/secret';

describe('给国内打电话、除夕几点跨年', () => {
  it('悉尼、伦敦、洛杉矶、纽约、孟买各按自己的钟点；东京、曼谷差一小时和国内不说', () => {
    const d = '2027-01-15', say = (tz: string) => callHome(d, tz);
    expect(say('Australia/Sydney')).toBe('国内比这边晚 3 小时，家里人在国内的，这边上午 11 点以后打');
    expect(say('Europe/London')).toBe('国内比这边早 8 小时，家里人在国内的，这边下午 1 点前打');
    expect(say('America/Los_Angeles')).toBe('国内比这边早 16 小时，家里人在国内的，这边前一天下午 4 点以后打，那边正是当天；当天凌晨 5 点前打也来得及');
    expect(say('America/New_York')).toContain('这边前一天晚上 7 点以后打');
    expect(say('Asia/Kolkata')).toBe('国内比这边早 2 个半小时，家里人在国内的，这边晚上 6 点半前打');
    for (const tz of ['Asia/Shanghai', 'Asia/Tokyo', 'Asia/Bangkok', 'Asia/Singapore', 'UTC', '', '乱写']) expect(say(tz), tz).toBe('');
  });
  it('夏令时按那一天算；除夕写年夜饭和零点', () => {
    expect([aheadOf('2027-07-01', 'Europe/London'), aheadOf('2027-01-01', 'Europe/London'), aheadOf('2027-07-01', 'Australia/Sydney')]).toEqual([-7, -8, 2]);
    expect(eveHome('2027-02-05', 'Australia/Sydney')).toBe('国内傍晚 6 点吃年夜饭，是这边晚上 9 点；国内零点，是这边初一凌晨 3 点');
    expect(eveHome('2027-02-05', 'Europe/London')).toBe('国内傍晚 6 点吃年夜饭，是这边上午 10 点；国内零点，是这边除夕下午 4 点');
    expect(eveHome('2027-02-05', 'America/Los_Angeles')).toBe('国内零点，是这边除夕早上 8 点');
  });
  it('自己的生日不叫自己打电话', () => {
    expect(careOf({ birth: true, title: '我的农历生日', date: '2027-01-15' })).toEqual(['老习俗：吃碗长寿面']);
  });
});

it('当地第二天才交节的，写当地次日几点，不把北京时间当成当地的（N33-1）', () => {
  const at = (shift: number) => todayZiliao('2027-01-05', shift).hours.map((h) => jieClock(h)?.at).find(Boolean);
  expect([at(0), at(60), at(180), at(300), at(-480)]).toEqual(['22:10', '23:10', '次日 1:10', '次日 3:10', '14:10']);
});

it('尾牙只给开店、开工的人放首页；借钱在锁屏上藏名（N32-5）', async () => {
  const names = async () => (await soonDays('2027-01-22')).map((x) => x.name);
  localStorage.clear();
  expect(await names()).not.toContain('尾牙');
  expect(await names()).toContain('北方小年');
  addPicked('kaiye', '2027-02-13', '开业开张');
  expect(await names()).toContain('尾牙');
  localStorage.clear();
  expect([isSecret('借出钱款', 'jiechu'), isSecret('还钱给阿明'), isSecret('搬家')]).toEqual([true, true, false]);
});
