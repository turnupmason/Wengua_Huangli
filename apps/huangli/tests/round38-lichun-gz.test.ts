// 立春当天、交节前出生又填了时刻的：各页按同一个属相（第三十批第 3 组报：今日页、选日子说孩子属龙，本命说属兔）
import { describe, expect, it } from 'vitest';
import { familyGz, gzFor, yearGz, zhuOf, type Jia } from '../src/services/jia';
import { forMe, forMeCard } from '../src/domain/forMe';
import { dayGz } from '../src/domain/ganzhi';

// 2024 年立春 2 月 4 日 16:27 交节：09:00 生的还算癸卯年（兔），没填时刻的按当天起算甲辰年（龙）
const D = '2024-02-04';
describe('立春当天出生的，带时刻算', () => {
  it('孩子：家里人那一串按填的时刻；没填的照旧按当天', () => {
    const j: Jia = { birth: '1990-06-15', single: true, kids: [{ name: '早早', birth: D, time: '09:00' }, { name: '晚晚', birth: D }] };
    const m = new Map(familyGz(j, '2026-12-24'));
    expect(m.get('早早')).toBe('癸卯');
    expect(m.get('晚晚')).toBe('甲辰');
    expect(gzFor(j, D)).toBe('癸卯'); // 认生日：头一个对上的
  });
  it('大人：今天对你冲不冲、图上「我属」和选日子同一个属相', () => {
    const j: Jia = { birth: D, time: '09:00', single: true };
    expect(zhuOf(j)!.gz).toBe('癸卯');
    expect(gzFor(j, D)).toBe('癸卯');
    expect(yearGz(D)).toBe('甲辰');
    // 找一个酉日（冲卯）、一个戌日（冲辰）
    const day = (zhi: string) => Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(2026, 11, 24 + i)).toISOString().slice(0, 10)).find((d) => dayGz(d)[1] === zhi)!;
    const gz = gzFor(j, D)!;
    expect(forMe(D, day('酉'), {}, { gz })!.chong).toBe(true);
    expect(forMe(D, day('戌'), {}, { gz })!.chong).toBe(false);
    expect(forMe(D, day('戌'), {})!.chong).toBe(true); // 不带时刻的老算法：按属龙
    expect(forMeCard(forMe(D, day('酉'), {}, { gz })!).sub).toMatch(/我属兔$/);
  });
  it('两口子各认各的；不是家里人的生日按当天', () => {
    const j: Jia = { birth: '1990-06-15', nvBirth: D, nvTime: '09:00' };
    expect(gzFor(j, D)).toBe('癸卯');
    expect(gzFor(j, '1990-06-15')).toBe('庚午');
    expect(gzFor({}, D)).toBe('甲辰');
    expect(gzFor(j, undefined)).toBeUndefined();
  });
});
