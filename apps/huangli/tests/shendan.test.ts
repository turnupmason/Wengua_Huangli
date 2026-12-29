/**
 * 神诞与斋日：《玉匣记》圣诞（刻本校过的条目）、准提十斋大小月、北斗下降两说、《道门定制》庚申与月晦、《臞仙》益筭与延生醮。
 */
import { describe, expect, it } from 'vitest';
import { findShen, nextDays, shendanDay, shendanMonth, zhaiDays } from '../src/domain/shendan';
import { SHENDAN, YANSHENG } from '../src/domain/shendanData';

describe('神诞与斋日', () => {
  it('表：按刻本改过的几条（定光佛、东华帝君初六、十月九条、十殿阎君）', () => {
    const t = (m: number, d: number) => SHENDAN.filter(([a, b]) => a === m && b === d).map((r) => r[4]).join('');
    expect(t(1, 6)).toContain('定光佛');
    expect(t(2, 6)).toContain('东华帝君');
    expect(t(10, 15)).toContain('下元水官');
    expect(t(9, 15)).toBe('');
    expect(t(3, 8)).toContain('六殿卞城王');
    expect(t(4, 1)).toContain('八殿都市王');
    expect(SHENDAN.filter((r) => r[3])).toHaveLength(10);
    expect(SHENDAN.map((r) => r[4]).join('')).not.toMatch(/十月：|走光|燃灯沸|释迎|释达|前八日|卞城于|入殿/);
  });
  it('2026-02-17 正月初一：弥勒佛圣诞、十斋日', () => {
    const x = shendanDay('2026-02-17');
    expect(x.lunar).toMatchObject({ m: 1, d: 1 });
    expect(x.shen[0].text).toContain('弥勒佛');
    expect(x.zhai).toBe(true);
  });
  it('正月初八到十五持斋一段；九月初一到初九北斗九皇', () => {
    const x = shendanDay('2026-02-24'); // 正月初八
    expect(x.shen.map((s) => s.text).join('')).toMatch(/江东神.*显大神通|显大神通.*江东神/);
    expect(x.shen.find((s) => s.range)!.range).toEqual([8, 15]);
    expect(x.beidou).toEqual(['每月']);
  });
  it('北斗下降两说：八月初三只在八月下一说；初八在每月一说', () => {
    expect(shendanDay('2026-09-13').beidou).toEqual(['八月']); // 2026 八月初三
    expect(shendanDay('2026-09-13').shen[0].text).toContain('灶君圣诞');
  });
  it('准提十斋：月小用廿七、廿八、廿九', () => {
    expect(zhaiDays(30)).toEqual([1, 8, 14, 15, 18, 23, 24, 28, 29, 30]);
    expect(zhaiDays(29)).toEqual([1, 8, 14, 15, 18, 23, 24, 27, 28, 29]);
  });
  it('月视图：2026 七月只有二十九天，地藏王三十圣诞另列；月底灶君上天', () => {
    const r = shendanMonth('2026-08-20');
    expect(r.lunar).toMatchObject({ m: 7, days: 29 });
    expect(r.missed.join('')).toContain('地藏王');
    const last = r.days[r.days.length - 1];
    expect(last.lunar.d).toBe(29);
    expect(last.hui).toBe(true);
    expect(r.days.filter((d) => d.zhai)).toHaveLength(10);
  });
  it('庚申日；《臞仙》延生醮与益筭', () => {
    const x = shendanDay('2026-03-22'); // 二月初四 乙未
    expect(x.gz).toBe('乙未');
    expect(x.yansheng).toBeUndefined();
    expect(Object.keys(YANSHENG)).toHaveLength(45);
    expect(YANSHENG['甲子']).toBe('存亡受福');
    const g = shendanMonth('2026-03-22').days.filter((d) => d.gengshen);
    expect(g.every((d) => d.gz === '庚申')).toBe(true);
    expect(shendanDay('2026-04-02').yisuan.join('')).toContain('太上老君'); // 二月十五
  });
  it('按神名查：观音两处（二月、六月十九）；今年公历日子', () => {
    const r = findShen('观音', 2026);
    expect(r.map((x) => `${x.m}-${x.d}`)).toEqual(['2-19', '6-19']);
    expect(r[0].date).toBe('2026-04-06');
    expect(findShen('地藏王菩萨圣诞', 2026)[0]).toMatchObject({ m: 7, d: 30, date: null });
    expect(findShen('  ', 2026)).toEqual([]);
  });
  it('往后找有神诞或斋日的日子：正月初一之后第一个是初三孙真人，不含当天', () => {
    const r = nextDays('2026-02-17', 4);
    expect(r.map((x) => x.lunar.d)).toEqual([3, 6, 8, 9, 10, 11, 12, 13, 14, 15, 18, 19, 23, 24, 28, 29, 30, 1]); // 满 4 个后，接着列到下个初一、十五（r05-8），中间的神诞、斋日一天不漏（r05-30-2；第三十批：原来这一段漏了初十到十三、十九的神诞）
    expect(r[0].lunar).toMatchObject({ m: 1, d: 3 });
    expect(r.every((x) => x.shen.length > 0 || x.zhai)).toBe(true);
    expect(nextDays('2099-12-31', 3)).toEqual([]);
  });
  it('不在范围报错', () => expect(() => shendanDay('2100-01-01')).toThrow());
});
