/** 第 15 组：跟着手机转的罗盘（2026-12-24，30 天走查 p04）。 */
import { describe, expect, it } from 'vitest';
import { FANG8, aligned, degOf, fangOf, follow, readingOf, shanOf, turnSay, turnTo, type Orient } from '../src/domain/compass';
import { SHAN_RING, menXiang } from '../src/domain/almanacShared';

const iphone = (h: number, off = 10) => ({ alpha: 0, beta: 0, gamma: 0, absolute: false, webkitCompassHeading: h, webkitCompassAccuracy: off }) as Orient;

/** 另算一遍：真的把一部手机摆成「面朝 h、竖起 p 度、左右歪 r 度、屏幕横过来 screen」，再照 W3C 拆回 alpha、beta、gamma。 */
type M = number[][];
const mul = (a: M, b: M): M => a.map((r) => b[0].map((_, j) => r.reduce((s, x, k) => s + x * b[k][j], 0)));
const R = Math.PI / 180;
const rx = (d: number): M => [[1, 0, 0], [0, Math.cos(d * R), -Math.sin(d * R)], [0, Math.sin(d * R), Math.cos(d * R)]];
const ry = (d: number): M => [[Math.cos(d * R), 0, Math.sin(d * R)], [0, 1, 0], [-Math.sin(d * R), 0, Math.cos(d * R)]];
const rz = (d: number): M => [[Math.cos(d * R), -Math.sin(d * R), 0], [Math.sin(d * R), Math.cos(d * R), 0], [0, 0, 1]];
function android(h: number, p: number, r = 0, screen = 0): Orient {
  const m = mul(mul(mul(rz(-h), rx(p)), ry(r)), rz(screen));
  const s = m[2][2] < 0 ? -1 : 1; // W3C：gamma 只在 ±90 之间，屏幕朝下的那半边由 beta 转过去
  return { absolute: true, alpha: Math.atan2(-s * m[0][1], s * m[1][1]) / R, beta: Math.atan2(m[2][1], s * Math.hypot(m[0][1], m[1][1])) / R, gamma: Math.atan2(-s * m[2][0], s * m[2][2]) / R };
}

describe('手机读数 → 面朝哪边', () => {
  it('iPhone：磁北起顺时针照用；横过来补上屏幕转的角度', () => {
    expect(readingOf(iphone(87))).toEqual({ deg: 87, shaky: false });
    expect(readingOf(iphone(300), 90)!.deg).toBe(30); // 手机往左倒，顶边朝左：面朝的在顶边右手 90°
    expect(readingOf(iphone(60), 270)!.deg).toBe(330);
  });

  it('iPhone 没校准时系统给 0 度、误差 −1：不当成正北；误差过半方的算不稳', () => {
    expect(readingOf(iphone(0, -1))).toEqual({ deg: null, shaky: true });
    expect(readingOf(iphone(-1, 0))).toEqual({ deg: null, shaky: true });
    expect(readingOf(iphone(90, 30))).toEqual({ deg: 90, shaky: true });
  });

  it('安卓：拿平、斜着、竖着、横着，都等于人面朝的方向', () => {
    for (const screen of [0, 90, 180, 270]) for (const p of [0, 10, 35, 52, 60, 68, 75, 85, 90]) for (const h of [0, 37, 92, 181, 268, 359]) {
      const { deg } = readingOf(android(h, p, 0, screen), screen)!;
      expect(Math.abs(turnTo(deg!, h)), `面朝 ${h}、竖起 ${p}、屏幕 ${screen}`).toBeLessThan(0.01);
    }
  });

  it('安卓：拿平时左右歪一点不带偏；只有相对角度、没有磁力计的不算罗盘', () => {
    for (const r of [-25, -10, 10, 25]) expect(Math.abs(turnTo(readingOf(android(92, 20, r))!.deg!, 92))).toBeLessThan(0.01);
    expect(readingOf({ ...android(92, 0), absolute: false })).toBeNull();
    expect(readingOf({ absolute: true, alpha: null, beta: null, gamma: null })).toBeNull();
  });
});

describe('度数 → 方位、怎么转', () => {
  it('八方、二十四山和现成的表对得上', () => {
    expect(FANG8.map((_, i) => fangOf(i * 45))).toEqual([...FANG8]);
    expect([fangOf(22), fangOf(23), fangOf(338), fangOf(-10)]).toEqual(['正北', '东北', '正北', '正北']);
    expect([shanOf(92), shanOf(97.4), shanOf(97.6), shanOf(359)]).toEqual(['卯', '卯', '乙', '子']);
    for (const s of SHAN_RING) expect(shanOf(degOf(s))).toBe(s);
    // 门朝向的细方向（menXiang 收的是坐山）正好在对面
    for (const s of SHAN_RING) expect((menXiang(s).from + 7.5) % 360).toBe((degOf(s) + 180) % 360);
    expect(['正东', '东', '东北', '申'].map(degOf)).toEqual([90, 90, 45, 240]);
  });

  it('平滑：350 转到 20 一路往右过 0，不倒着转；走一阵就到', () => {
    let at = 350, last = -10;
    for (let i = 0; i < 60; i++) {
      at = follow(at, 20, 16);
      const x = turnTo(0, at);
      expect(x).toBeGreaterThanOrEqual(last);
      last = x;
    }
    expect(Math.abs(turnTo(at, 20))).toBeLessThan(0.1);
  });

  it('往哪边转、对上与离开', () => {
    expect([turnTo(50, 90), turnTo(90, 50), turnTo(350, 10), turnTo(10, 350)]).toEqual([40, -40, 20, -20]);
    expect([turnSay(40), turnSay(-42), turnSay(12), turnSay(179), turnSay(-180)]).toEqual(['往右转 40°', '往左转 40°', '往右转一点', '转过身去', '转过身去']);
    // 进 8° 才算对上，出 12° 才算离开：在 10° 上来回抖，不变
    expect([aligned(false, 10), aligned(false, 8), aligned(true, 10), aligned(true, -12), aligned(true, 13)]).toEqual([false, true, true, true, false]);
  });
});
