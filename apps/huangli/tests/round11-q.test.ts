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
    expect(verdictOf(j, 'kaiye')).toBe('可以办，但白天只有 13–15 点能用');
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

describe('习俗定的日子，第一句照习俗办（r18-2、r18-6、r19-4）', () => {
  it('尾牙、做牙、清明立碑：会员判语和免费撕页同一个名目；初一十五不重复；今日页也说', async () => {
    const { jielingOf } = await import('../src/ui/common');
    const { folkLead } = await import('../src/domain/plain');
    const { dayFacts } = await import('../server/yuxiaji');
    const { leafOf, folkNotes } = await import('../server/almanac');
    for (const [ev, d, name] of [['jisi', '2027-01-23', '尾牙'], ['jisi', '2027-03-09', '头牙'], ['libei', '2027-04-05', '清明']] as const) {
      const cautions = folkNotes(ev, dayFacts(d));
      expect(cautions.filter((c) => c.startsWith(`这天是${name}：按节令`))).toHaveLength(1);
      expect(jielingOf(ev, { cautions })).toBe(name);
      expect(jielingOf(ev, null, leafOf(d))).toBe(name);
    }
    expect(jielingOf('libei', null, leafOf('2027-04-06'))).toBe('');
    expect(folkLead('正月初八')).toContain('照常开');
    expect(folkLead('腊月十六')).toContain('尾牙');
    expect(folkLead('正月初九')).toBe('正月初九：拜天公照常。'); // 盲审七 y16f-10
  });
});

describe('《剋择讲义》那句说人话（r17-3、r17-4）', () => {
  it('一个人既当主事人又当女主人：同一条只说一次；定等级的先说', async () => {
    const { sameShu, downWhy } = await import('../src/domain/plain');
    expect(sameShu(['属羊的你本命三杀日又相刑', '属羊的你的女主人本命三杀日又相刑'])).toEqual(['属羊的人本命三杀日又相刑']);
    expect(sameShu(['属羊的你本命三杀', '属马的她本命三杀'])).toHaveLength(2);
    const j = eventMonth('2026-12', 'anchuang', undefined, { gz: '辛未', nv: '辛未', one: '1', shan: '午' } as never).days.find((x) => x.date === '2026-12-26')!;
    expect(downWhy(j.zonghe!, { ji: j.ji })).toMatch(/^老通书说这天逢「三杀」/);
  });
});

describe('坏消息的说法（r19-1、r19-2、r31-1、r02-5）', () => {
  it('坟的坐向整年犯忌：免费给原因、这个月相对好的一天、往后最早能办的一天，后一天和会员「最早要到」同一天', () => {
    const zhu = { fen: '子' } as never;
    const now = teaserOf('2026-12', 'fuzang', undefined, '2026-12-22', zhu, undefined, false, '2026-12-22', undefined, 'now');
    expect(now.none).toMatch(/^坟的坐向2026年犯了整年的忌，叫「岁破」「三煞」，/);
    expect(now.least).toMatchObject({ date: '2026-12-24' });
    const y = teaserOf('2026-12', 'fuzang', undefined, '2026-12-22', zhu, undefined, false, '2026-12-22', undefined, 'year').year!;
    expect([y.first, y.next]).toEqual([null, { date: '2028-05-12', tier: '平' }]);
    // 十二个月里有日子的不多算
    expect(teaserOf('2026-12', 'libei', undefined, '2026-12-22', undefined, undefined, false, '2026-12-22', undefined, 'year').year!.next).toBeUndefined();
  });
  it('同级里说不宜的书更少却排在后面的，说清输在哪', async () => {
    const { leadWhy, compareWith } = await import('../src/domain/rank');
    const { isGood, noHourDay } = await import('../src/domain/almanacShared');
    const ds = eventMonth('2027-01', 'qiyue').days.filter((d) => isGood(d) && !noHourDay(d)).sort(compareWith());
    expect(leadWhy(ds[0], ds)).toContain('1月11日说不宜的书虽然少，但');
  });
  it('剪头发、洗澡这类小事只写「不宜」；别的事照写等级，好日子不变', async () => {
    const { tierWord } = await import('../src/domain/almanacShared');
    expect([tierWord('大凶', 'titou'), tierWord('凶', 'muyu'), tierWord('次吉', 'titou'), tierWord('大凶', 'jiaqu'), tierWord('大凶')]).toEqual(['不宜', '不宜', '次吉', '大凶', '大凶']);
    expect(goodSay('大凶', '', 'titou')).toBe('改天就行');
    expect(goodSay('大凶', '', 'jiaqu')).toBe('很不宜，另挑日子');
  });
});

it('合并后（D-0039）：各处不再写「婚凶年」，电脑上月历下那颗「就定这天」收起，两颗同一个条件', async () => {
  const { readFileSync } = await import('node:fs');
  const { plainLine } = await import('../src/domain/plain');
  for (const who of ['虎的新郎不宜娶亲', '鸡的新娘不宜出嫁']) expect(plainLine(`今年（未年）是属${who}的年份（合婚说的婚凶年），只提醒（等级不变）`)).toBe('今年（未年）有老讲究说新人宜缓，讲究的先问长辈');
  expect(plainLine('今年是新人的婚凶年（男厄、女产年）：《剋择讲义》说逢三德、三奇、贵人登天门可化，这天值天德（只说明）')).toBe('介意「新人宜缓」的，这天有化解：《剋择讲义》说逢三德、三奇、贵人登天门可化，这天值天德');
  expect(readFileSync('src/ui/pick.css', 'utf8')).toMatch(/min-width: 1000px\) \{ .*\.app \.pick-now-row > button \{ display: none/);
  expect(readFileSync('src/ui/PickView.tsx', 'utf8')).toMatch(/const canFix = !!pickRow &&/);
});

describe('续活：同一屏不打架，坏消息有原因', () => {
  it('出远门要避开的时辰，好处里不说「利出门」；不用避的照说', async () => {
    const { hourWhy } = await import('../src/domain/hourSay');
    const h = (notes: string[]) => ({ zhi: '巳', range: '9–11 点', dao: '玉堂', huang: true, verdict: '大吉', good: ['天乙贵人', '驿马'], bad: [], notes }) as unknown as Parameters<typeof hourWhy>[0];
    expect(hourWhy(h([]))).toBe('黄道，又有贵人、利出门。');
    expect(hourWhy(h(['出门注意：截路空亡']))).toBe('黄道，又有贵人；只是坐车、开车出远门的避开。');
    expect(hourWhy(h(['嫁娶、上任、修造注意：旬中空亡']))).not.toContain('利出门');
  });
  it('只差几条旧讲究的，先说书里点名的那一条；没有点名的不接「还有」（免费动土 1/23、立碑 3/6）', async () => {
    const { dayReason } = await import('../src/domain/decisive');
    const why = (d: string, e: 'dongtu' | 'libei') => dayReason(oftenOf(d, 1, [{ e }], undefined, true).days[0].tiers[0].j!);
    expect(why('2027-01-23', 'dongtu')).toMatch(/^这天在「土王用事」期间.*古书说不宜动土兴造.*；另有 2 条旧书讲究说这天不宜（日干休囚、日游神在屋里）/);
    expect(why('2027-03-06', 'libei')).toContain('差在有 2 条旧讲究说这天不太好');
  });
});
