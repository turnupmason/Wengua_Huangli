/** 第十一轮 Q 组：某一天的页面、定日、各事的说法。 */
import { describe, expect, it } from 'vitest';
import { onlyHours, lateHead } from '../src/domain/rank';
import { eventMonth, oftenOf, teaserOf } from '../server/almanac';
import { goodSay, verdictOf } from '../src/ui/common';

describe('只有一两个时辰能用的好日子，和等级写在一起（r20-6）', () => {
  const day = (m: string, ev: Parameters<typeof eventMonth>[1], d: string) => eventMonth(m, ev).days.find((x) => x.date === d)!;
  it('2027-04-05 开业：上吉，但只有下午两小时', () => {
    const j = day('2027-04', 'kaiye', '2027-04-05');
    expect(onlyHours(j, 'kaiye')).toBe('只有 13–15 点能用');
    expect(verdictOf(j, 'kaiye')).toBe('可以办，但只有 13–15 点能用');
    expect(lateHead(j.cautions)).toBe('只有 13–15 点能用');
    // 免费的预告、点哪天看哪天，同一句
    expect(teaserOf('2027-04', 'kaiye').best).toMatchObject({ date: '2027-04-05', late: '只有 13–15 点能用' });
    expect(oftenOf('2027-04-05', 1, [{ e: 'kaiye' }]).days[0].tiers[0].only).toBe('只有 13–15 点能用');
  });
  it('连着的并成一段；跨交节的从交节那一刻算；开席、看病不说；没有能用的时辰另有说法', () => {
    expect(onlyHours({ few: '辰时（7–9 点，早上）、巳时（9–11 点，上午）' })).toBe('只有 7–11 点能用');
    expect(onlyHours({ few: '辰时（7–9 点，早上）、申时（15–17 点，下午）' }, 'jiaqu')).toBe('接亲只有 7–9 点、15–17 点能用');
    expect(onlyHours({ cautions: ['只有北京时间 8:18 以后能用：那时才交清明，交节以前的时辰仍属上个月，不推荐；交节以后 7–19 点里能用的只有辰时后段（8:18 以后，早上）'] })).toBe('只有 8:18–9 点能用');
    expect(onlyHours({ few: '辰时（7–9 点，早上）' }, 'yanke')).toBe('');
    expect(onlyHours({ cautions: ['只有亥时（21–23 点，夜里）能用：这件事一般在 7–19 点办，这段时间里没有能用的时辰'] })).toBe('');
  });
  it('凶日不接这句', () => expect(goodSay('凶', '只有 13–15 点能用', 'kaiye')).toBe('不宜，另挑日子'));
});

describe('日子改不了的事，第一句只说照常去（D-0039；r06-2、r08-2、r08-3、r10-3、r32-10）', () => {
  it('不宜的日子：考试、看病、出行同一处取话；分享、印章照它；好日子不说', async () => {
    const { fixedOf, goAnyway, elseSay } = await import('../src/domain/calendarShare');
    const bad = { cautions: [], level: '忌', zonghe: { tier: '大凶' } } as never;
    const good = { cautions: [], level: '宜', zonghe: { tier: '上吉' } } as never;
    for (const e of ['kaoshi', 'qiuyi', 'chuxing']) { expect(goAnyway(e)).toMatch(/照常/); expect(fixedOf(e, bad)).not.toBe(''); expect(fixedOf(e, good)).toBe(''); }
    expect(fixedOf('qiyue', bad)).toBe('');
    expect(elseSay('凶')).toBe('还能挑日子的看这里：这天凶');
  });
  it('前后三天最好的也是凶，不劝人改过去', async () => {
    const { whichDay } = await import('../src/domain/decisive');
    const ds = eventMonth('2026-12', 'chuxing').days;
    const p = ds.find((d) => d.date === '2026-12-28')!;
    expect(whichDay(ds, p, '2026-12-22')).toMatchObject({ kind: 'none', show: { date: '2026-12-28' } });
  });
});
