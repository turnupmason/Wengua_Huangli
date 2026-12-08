/**
 * 出生年干支不用 lunar-javascript 以后（第三轮 M-08），结果必须和原来用 lunar-javascript 算的一模一样。
 */
import { Solar } from 'lunar-javascript';
import { birthGz } from '../src/domain/lichun';

/** 原来的算法（src/domain/pro.ts 旧版 birthGz），留作对照。 */
function viaLunar(birth: string, time?: string): string | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birth);
  if (!m) return undefined;
  const t = time && /^\d{2}:\d{2}$/.test(time) ? time.split(':').map(Number) : null;
  try {
    const l = Solar.fromYmdHms(Number(m[1]), Number(m[2]), Number(m[3]), t ? t[0] : 12, t ? t[1] : 0, 0).getLunar();
    return (t ? l.getYearInGanZhiExact() : l.getYearInGanZhiByLiChun()) as string;
  } catch {
    return undefined;
  }
}
const p2 = (n: number) => String(n).padStart(2, '0');

describe('出生年干支按立春换年（不用 lunar-javascript）', () => {
  it('1901–2099 每年 1 月 30 日到 2 月 8 日，不填时刻、填几个时刻，都与 lunar-javascript 一致', () => {
    for (let y = 1901; y <= 2099; y++) {
      for (const [mo, d] of [[1, 30], [1, 31], ...[1, 2, 3, 4, 5, 6, 7, 8].map((x) => [2, x])]) {
        const b = `${y}-${p2(mo)}-${p2(d)}`;
        for (const t of [undefined, '00:00', '06:30', '12:00', '18:45', '23:59']) expect(birthGz(b, t), `${b} ${t}`).toBe(viaLunar(b, t));
      }
    }
  });
  it('立春那一分钟前后：前一分钟是旧年，那一分钟起是新年', () => {
    for (let y = 1901; y <= 2099; y++) {
      for (let d = 3; d <= 5; d++) {
        const b = `${y}-02-${p2(d)}`;
        if (viaLunar(b, '00:00') === viaLunar(b, '23:59')) continue;
        // 二分找出换年的分钟，前后各比一次
        let lo = 0, hi = 1439;
        while (lo < hi) { const mid = (lo + hi) >> 1; if (viaLunar(b, `${p2(mid / 60 | 0)}:${p2(mid % 60)}`) === viaLunar(b, '00:00')) lo = mid + 1; else hi = mid; }
        for (const x of [lo - 1, lo]) { const t = `${p2(x / 60 | 0)}:${p2(x % 60)}`; expect(birthGz(b, t), `${b} ${t}`).toBe(viaLunar(b, t)); }
      }
    }
  });
  it('平常日子、非法输入', () => {
    for (const b of ['1980-06-15', '2026-12-08', '2000-12-31', '1901-03-01', '2099-11-30']) expect(birthGz(b)).toBe(viaLunar(b));
    for (const b of ['2023-02-30', '2023-13-01', '2023-02-32', '2023-02-00']) expect(birthGz(b), b).toBe(viaLunar(b));
    expect(birthGz('')).toBeUndefined();
    expect(birthGz('1980-6-15')).toBeUndefined();
    expect(birthGz('2026-02-04', '25:00')).toBe(viaLunar('2026-02-04', '25:00'));
  });
});
