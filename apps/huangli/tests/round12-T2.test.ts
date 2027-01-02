// @vitest-environment jsdom
// D-0042 30 天验收第二次，T 组：不用页面就能核的几条。
import { afterEach, describe, expect, it, vi } from 'vitest';
import { leafAnswer, oftenOf } from '../server/almanac';
import { digestOf } from '../server/digest';
import { duoSay } from '../src/domain/duo';
import { FOR_ME_EVENTS, bestDay, forMe, forMeCard, mostSlow, openDays, type ForMe, type Tiers } from '../src/domain/forMe';
import { dayGz } from '../src/domain/ganzhi';
import { homeTip, shopDay, type Home } from '../src/domain/homeSay';
import { lunarToSolar } from '../src/domain/familyDays';
import { nearBest, nearSay, yearEnd } from '../src/domain/nearBest';
import { taishenOff } from '../src/domain/taishen';
import { talkOf } from '../src/domain/talk';
import { dayLead } from './lead-help';
import { whyDay } from '../src/domain/whyDay';
import { eventState, healing } from '../src/services/homeLine';
import { homeNow } from '../src/services/digest';
import { askYesterday } from '../src/services/shun';

const day = (d: string) => `${Number(d.slice(8))}日`;
describe('L02-D：哪天理发只有一个答案', () => {
  it('最近一天和更好的一天写在一起', () => {
    const xs = [['2027-01-22', '凶'], ['2027-01-23', '次吉'], ['2027-01-25', '平'], ['2027-01-26', '上吉']].map(([d, tier]) => ({ d, tier }));
    expect(nearSay(nearBest(xs)!, day)).toBe('最近23日，更好的26日');
    expect(nearSay(nearBest(xs.slice(2))!, day)).toBe('26日');
    expect(nearBest([{ d: '2026-12-27', tier: '上吉' }, { d: '2026-12-28', tier: '次吉' }, { d: '2026-12-30', tier: '上吉' }])).toEqual({ d: '2026-12-27', t: '上吉' }); // 最近那天已是最好的，不另给
    expect(nearBest([{ d: '2027-01-05', tier: '上吉', none: true }])).toBeNull();
  });
});

const plus = (d: string, n: number) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
/** 60 天、六个虚构生日，和页面同一个接口取等级。 */
const DAYS: { date: string; tiers: Tiers }[] = Array.from({ length: 8 }, (_, i) => plus('2026-12-22', i * 8)).flatMap((from) => {
  const r = oftenOf(from, 8, FOR_ME_EVENTS.map((e) => ({ e })));
  return r.days.map((d) => ({ date: d.date, tiers: Object.fromEntries(d.tiers.map((t, i) => [FOR_ME_EVENTS[i], t.none && /吉/.test(t.tier) ? '平' : t.tier])) as Tiers }));
});
const BIRTHS = ['2002-05-20', '2000-05-18', '1993-07-19', '1996-08-17', '1998-04-22', '1992-08-12'];
const all = (b: string) => DAYS.map((x) => forMe(b, x.date, x.tiers)!);
afterEach(() => { vi.useRealTimers(); localStorage?.clear?.(); });

describe('四格和黄历不打架（N08-5、N09-3、10-F、L06-B、r14-E）', () => {
  it('出门只说近处，不提远路、外地（第十四轮 N06-1、N12-4）；长久、开头的只在没有大事说凶那天；收账的忌日不说收账', () => {
    expect(DAYS.length).toBe(64);
    for (const b of BIRTHS) for (const f of all(b)) {
      const say = (k: string) => f.items.find((x) => x.kind === k)!.say, at = `${b} ${f.date}`;
      expect(f.items.find((x) => x.kind === 'men')!.say, at).not.toMatch(/远|长途|外地/);
      for (const x of f.items) expect(x.say, at).not.toMatch(/隔天|改天/);
      if (/长久打算的事，今天开头|今天起头/.test(say('shi'))) expect(['qiyue', 'kaiye', 'banjia'].filter((e) => /凶/.test(f.tiers[e as keyof Tiers] ?? '')), at).toEqual([]);
      if (/收的钱|报销|把账算清|该要的钱/.test(say('qian'))) expect(f.tiers.shoucai, at).not.toMatch(/凶/);
    }
  });
  it('冲本人属相那天，约人、最顺的一天都不挑它（r14-E、10-F）；理发照理发的等级走，不另剔（冲不冲等级里已经算过）', () => {
    let n = 0;
    for (const b of BIRTHS) {
      const fs = all(b), hit = fs.filter((f) => f.chong);
      n += hit.length;
      for (const f of hit) {
        for (const d of [openDays(fs, 'ren'), openDays(fs, 'qian')]) expect(d).not.toContain(f.date);
        expect(bestDay([f])).toBeUndefined();
      }
    }
    expect(n).toBeGreaterThan(20);
    expect(all('2002-05-20').filter((f) => f.chong).every((f) => dayGz(f.date)[1] === '子')).toBe(true); // 属马冲子日
  });
  it('三件以上缓一缓才算「自己慢半拍」；发出去的图只带属相，不带生日（N08-2、N11-6）', () => {
    const f = all('2002-05-20').find((x) => x.date === '2026-12-24')!;
    expect(mostSlow(f)).toBe(true);
    const c = JSON.stringify(forMeCard(f));
    expect(c).toContain('我属马');
    expect(c).not.toMatch(/2002|5月20/);
  });
});

describe('除夕到初三（N03-5）', () => {
  it('和历法库逐年对；约人吃饭、上香照旧', () => {
    for (let y = 2026; y <= 2060; y++) {
      const s = lunarToSolar(y, 1, 1);
      expect([-2, -1, 0, 2, 3].map((n) => yearEnd('banjia', plus(s, n))), s).toEqual([false, true, true, true, false]);
    }
    expect(yearEnd('yanke', '2027-02-06')).toBe(false);
  });
});

describe('家里的情况', () => {
  const picked = (o: object, info?: object) => { localStorage.setItem('huangli.picked.v1', JSON.stringify(o)); if (info) localStorage.setItem('huangli.picked.info.v1', JSON.stringify(info)); };
  it('做完手术半个月内不推理发、洗头，过了照旧（r10-A）', () => {
    picked({ qiuyi: ['2027-01-18', '2027-01-19'] }, { 'qiuyi|2027-01-18': { n: '近视手术', t: '平' }, 'qiuyi|2027-01-19': { n: '复查', t: '平' } });
    expect(healing('2027-01-21')).toBe('近视手术');
    expect(eventState('titou', '2027-01-21')).toMatchObject({ rest: true, due: false, nurse: true });
    expect(homeNow('2027-01-21').done!('洗头沐浴', '2027-01-21')).toBe(true);
    expect(eventState('titou', '2027-02-20').nurse).toBeUndefined();
  });
  it('点了「办完了」的不再叫人别忘了去（L03-D）', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: Date.UTC(2026, 11, 22, 4) }); // 例子里的日子别等真钟走过去
    picked({ titou: ['2027-01-21'] });
    expect(homeNow('2027-01-21').days.map((x) => x.name)).toEqual(['理发']);
    localStorage.setItem('huangli.after.v1', '{"理发|2027-01-21":"seen"}');
    expect(homeNow('2027-01-21').days).toEqual([]);
  });
  it('开了店隔天说一件店里的事，二十四天不重；放假那天不叫人看店（L06-C、L06-E）', () => {
    const h: Home = { days: [], shop: '2027-02-20', off: (d) => d === '2027-03-01' };
    const tip = { d: '', t: '平常', s: '平常' };
    const ds = Array.from({ length: 24 }, (_, i) => plus('2027-03-02', i)).filter((d) => shopDay(h, d));
    expect(ds).toHaveLength(12);
    expect(new Set(ds.map((d) => homeTip(h, d, '', tip).t)).size).toBe(12);
    expect(homeTip({ days: [], open: '2027-02-20', off: () => true }, '2026-12-25', '', tip).t).toMatch(/陪陪家里人|想想店里|给老客问好|看看街景|翻翻旧账/);
  });
  it('第一天傍晚以前不问昨天过得怎样（N08-1）', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-23T06:15:00'));
    expect(askYesterday('2026-12-23')).toBe(false);
    vi.setSystemTime(new Date('2026-12-24T06:15:00'));
    expect(askYesterday('2026-12-24')).toBe(true);
  });
});

describe('一处一句', () => {
  it('首句和「明天」、「这一周」、提醒说同一件小事，「为什么」说的也是它（L01-E）', () => {
    for (let i = 0; i < 40; i++) {
      const f = leafAnswer(plus('2026-12-22', i)), s = dayLead(f);
      if (s) expect(s, f.date).not.toMatch(/适合[^：；。]*(钓鱼|拍照|种花)/);
      const x = digestOf(f.date, 1)[0];
      if (s && !x.yi.length) expect(s, f.date).toContain(talkOf(x, undefined).tip!.t);
      expect(whyDay(f, '今天', f.tiers)).not.toMatch(/另有说好/);
    }
  });
  it('今天胎神在厨房，宜里不举修厨房；在床，不举安床（L05-A）', () => {
    expect(taishenOff('辛未', ['修厨房', '安床', '理发剃头'])).toEqual(['修厨房']);
    expect(taishenOff('癸酉', ['修厨房', '安床', '安门', '理发剃头'])).toEqual(['安床', '安门']); // 房床门
  });
  it('今天和 TA：五天轮五句（N09-5）', () => {
    const f = (date: string, ren: string) => ({ date, items: [{ kind: 'ren', word: ren }, { kind: 'men', word: '照常' }] }) as unknown as ForMe;
    for (const [a, b] of [['缓一缓', '缓一缓'], ['照常', '缓一缓'], ['缓一缓', '照常']]) {
      const xs = Array.from({ length: 5 }, (_, i) => duoSay(f(plus('2027-01-04', i), a), f(plus('2027-01-04', i), b), '小林'));
      expect(new Set(xs).size).toBe(5);
      for (const x of xs) { expect(x.length, x).toBeLessThan(32); expect(x).not.toMatch(/克|凶|不合|合适|见个面|走远/); }
    }
  });
});

describe('宿曜页和今日页同一句', () => {
  it('刚剪过、已定了哪天的，吉利的日子也不说宜理发', () => {
    const f = leafAnswer('2027-01-11');
    expect(dayLead(f)).toMatch(/日子吉利，[^；。]*理发/); // 1.43.0：这天「地宁」算上吉，首句换了一种说法
    expect(dayLead(f, { home: { days: [], done: (l) => l === '理发' } })).not.toMatch(/理发/);
  });
});
it('首页「最近」：头一个逢杨公忌这类的，往后七天有一样好、不逢的给那天；没有的照旧（iPhone 看图 A中6）', () => {
  const xs = [{ d: '2027-01-26', tier: '次吉' }, { d: '2027-01-28', tier: '平' }, { d: '2027-01-30', tier: '次吉' }, { d: '2027-02-01', tier: '上吉' }], shy = (d: string) => d === '2027-01-26';
  expect(nearBest(xs, shy)).toEqual({ d: '2027-01-30', t: '次吉', best: { d: '2027-02-01', t: '上吉' } });
  expect(nearBest(xs.slice(0, 2), shy)?.d).toBe('2027-01-26');
});
