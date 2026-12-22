import { describe, expect, it } from 'vitest';
import { Solar } from 'lunar-javascript';
import { dayGz, JIAZI } from '../src/domain/ganzhi';
import { nextGzDay } from '../src/ui/dianji/Markdown';

describe('典籍逐月吉日表', () => {
  it('十二个月的全部干支链接与逐日查原历法一致，含跨年、闰日和深夜交节', () => {
    const from = '2026-12-22';
    const first = new Map<string, string>();
    // 按时间顺序逐日核对，避免测试本身为每个格子反复跨年。
    for (let offset = 0; offset < 61 * 60; offset++) {
      const date = new Date(Date.parse(from) + offset * 86400000).toISOString().slice(0, 10);
      const [y, m, d] = date.split('-').map(Number);
      const zhi = Solar.fromYmdHms(y, m, d, 23, 0, 0).getLunar().getMonthZhiExact();
      const key = dayGz(date) + zhi;
      if (!first.has(key)) first.set(key, date);
    }
    for (const gz of JIAZI) for (const zhi of '子丑寅卯辰巳午未申酉戌亥') {
      expect(nextGzDay(gz, from, zhi), gz + zhi).toBe(first.get(gz + zhi) ?? nextGzDay(gz, from));
    }
  }, 30000);
});
