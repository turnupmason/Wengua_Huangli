/**
 * fix14 pk5 K19 升级、K20 补（第七轮 k18、k12）。
 * K19：所有时刻框统一认法（normTime）：「9点」「25:00」「abc」按没填算；存「我家」前规范成 HH:MM，旧数据里已存的非法值读出时去掉。
 * K20 补：满月酒、剃胎头按离满月近排时，「最吉／本月最好」只给等级排第一的那天，且和免费预告的「最好的一天」同一天。
 */
import { pickSource } from './pickSource';
import { afterEach, describe, expect, it } from 'vitest';
import { badTime, cleanJia, loadStore, manyueDay, normTime, putJia, yearGz, type Jia } from '../src/services/jia';
import { okTime, spanOf } from '../src/ui/dianji/Tools';
import { eventMonth, teaserOf } from '../server/almanac';
import { kidOrder, rankMonth } from '../src/domain/rank';
import { tierOf } from '../src/domain/almanacShared';
import { readFileSync } from 'node:fs';

describe('K19 时刻统一校验', () => {
  afterEach(() => localStorage.clear());
  it('normTime：合法的规范成 HH:MM，看不懂的给 undefined', () => {
    expect(normTime('9:30')).toBe('09:30');
    expect(normTime('09:30:00')).toBe('09:30');
    expect(normTime('9：05')).toBe('09:05');
    expect(normTime(' 23:59 ')).toBe('23:59');
    for (const bad of ['9点', '25:00', 'abc', '2027-01-14', '9:5', '24:00', '']) expect(normTime(bad)).toBeUndefined();
    expect(badTime('9点')).toBe(true);
    expect(badTime('')).toBe(false);
    expect(badTime(undefined)).toBe(false);
    expect(badTime('08:30')).toBe(false);
  });
  it('推算工具与「我家」同一个认法；非法时刻按没填算，不抛错（房子朝向配日子白屏）', () => {
    expect(okTime('9点')).toBe(false);
    expect(okTime('25:00')).toBe(false);
    expect(okTime('9:30')).toBe(true);
    for (const t of ['9点', '25:00', 'abc', '2027-01-14']) expect(() => spanOf('2027-01-14', t)).not.toThrow();
  });
  it('存「我家」前规范时刻：大人、妻子、孩子的时刻都规范，看不懂的去掉', () => {
    const j: Jia = { birth: '1992-05-20', time: '9点', nvBirth: '1994-03-08', nvTime: '7:05', kids: [{ name: '李小宝', birth: '2026-11-12', time: '25:00' }, { name: '豆豆', birth: '2026-11-20', time: '8:30' }] };
    const s = putJia({ cur: 0, sets: [] }, j);
    const x = s.sets[0];
    expect(x.time).toBeUndefined();
    expect('time' in x).toBe(false);
    expect(x.nvTime).toBe('07:05');
    expect(x.kids![0].time).toBeUndefined();
    expect(x.kids![1].time).toBe('08:30');
    expect(x.birth).toBe('1992-05-20');
  });
  it('旧数据里已存的「9点」读出时容错（新版多套、旧版单套都管）', () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我们家', birth: '1992-02-04', time: '9点', kids: [{ name: '宝宝', birth: '2026-11-12', time: 'abc' }] }, { name: '表哥', single: true, birth: '1990-02-04', time: '08:30', tz: 'America/Los_Angeles' }] }));
    const s = loadStore();
    expect(s.sets[0].time).toBeUndefined();
    expect(s.sets[0].kids![0].time).toBeUndefined();
    expect(s.sets[1].time).toBe('08:30');
    localStorage.clear();
    localStorage.setItem('huangli.jia.v1', JSON.stringify({ birth: '1992-02-04', time: '25:00' }));
    expect(loadStore().sets[0].time).toBeUndefined();
    // 没有时刻字段的照原样（不多出 undefined 键）
    expect(Object.keys(cleanJia({ birth: '2000-01-01' }))).toEqual(['birth']);
  });
  it('「我家」时刻框下有提示（源码：大人、孩子的时刻框都挂了）', () => {
    const src = readFileSync('src/ui/JiaCard.tsx', 'utf8');
    expect(src.match(/<TimeBad t=\{k\.time\} \/>/g)?.length).toBe(2);
    expect(src).toContain('<TimeBad t={time} />');
  });
});

/** 选日子列表、免费预告各自挑的「最好」。 */
function bests(event: 'manyue' | 'titai', jia: Jia, month: string) {
  const kid = jia.kids![0];
  const from = manyueDay(kid.birth);
  const zhu = { gz: yearGz(kid.birth)! }; // 和选日子 pickArgs 同：宝宝的事按孩子的生年
  const days = eventMonth(month, event, undefined, zhu).days.filter((d) => d.date >= from);
  const good = kidOrder(days, from);
  const byDate = rankMonth(days, false, undefined, { kidFrom: from });
  const tierBest = rankMonth(good, false).best.filter((d) => tierOf(d) !== '平');
  const teaser = teaserOf(month, event, undefined, from, zhu);
  return { good, near: byDate.best[0], tierBest, teaser };
}

describe('K20 补：宝宝的事「最好」只给等级最高那天，免费、会员同一天', () => {
  const k18: Jia = { birth: '1992-05-20', nvBirth: '1994-03-08', shan: '午', kids: [{ name: '李小宝', birth: '2026-11-12', sex: '男', time: '08:30' }] };
  const k12: Jia = { name: '姐姐家', birth: '1990-06-01', nvBirth: '1992-08-15', lead: '妻子', shan: '子', kids: [{ name: '豆豆', birth: '2026-11-20' }] };
  for (const [who, jia] of [['k18 李小宝', k18], ['k12 豆豆', k12]] as const) {
    for (const event of ['manyue', 'titai'] as const) {
      it(`${who} ${event}：最近能用的那天不一定是最好；「最好」是等级最高的，和免费预告同一天`, () => {
        const { good, near, tierBest, teaser } = bests(event, jia, '2026-12');
        expect(good.length).toBeGreaterThan(0);
        const topTier = good.some((d) => tierOf(d) === '上吉') ? '上吉' : '次吉';
        expect(tierBest.length).toBeGreaterThan(0);
        for (const d of tierBest) expect(tierOf(d)).toBe(topTier);
        // 免费预告的「最好的一天」落在会员列表标「最吉／本月最好」的那几天里
        expect(tierBest.map((d) => d.date)).toContain(teaser.best!.date);
        expect(teaser.best!.tier).toBe(topTier);
        // 最近能用的那天等级不如最好的，就不能叫「最好」（k18：12/11 次吉标「本月最好」）
        if (tierOf(near) !== topTier) expect(tierBest.map((d) => d.date)).not.toContain(near.date);
      });
    }
  }
  it('k18 原例：满月酒 12/11 次吉是最近能用，不是最好', () => {
    const { near, tierBest } = bests('manyue', k18, '2026-12');
    expect(near.date).toBe('2026-12-11');
    expect(tierOf(near)).toBe('次吉');
    expect(tierBest.map((d) => d.date)).not.toContain('2026-12-11');
  });
  it('列表标题：按远近排的不说「好的在前」（源码）', () => {
    const src = pickSource;
    // 1.28.0：百日宴从百日那天起（kidMark）
    expect(src).toContain("kidRank ? (flat ? `，从${kidMark}那天起好日子在前，各按日子先后` : `，从${kidMark}那天起按日子先后排`) : urgent ? '，按日子先后排' : '，好的在前'");
    const pro = readFileSync('src/ui/ProView.tsx', 'utf8');
    expect(pro).toMatch(/tierBest\?\.has\(d\.date\) && !guiyueDay\(d\.cautions\) \? <em className="seal is-best">\{tierOf\(d\) === '上吉' \? '最吉' : '最好'\}/); // 第八轮收尾接线组 R8：鬼月的不标「最好」（原断言没有「&& !guiyueDay(d.cautions)」）
  });
});
