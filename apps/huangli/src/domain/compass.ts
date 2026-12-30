/**
 * 罗盘的换算（2026-12-24，30 天走查 p04：在牌桌上不知道哪边是正东，要去翻手机自带的指南针）：
 * 手机的方向读数 → 人面朝哪边 → 八方、二十四山，还要往哪边转多少。不碰页面，不听事件。
 * 度数一律磁北起顺时针（D-0012 W10：用默认的磁北，只定到哪一山）。
 */
import { SHAN_RING } from './almanacShared';

export const FANG8 = ['正北', '东北', '正东', '东南', '正南', '西南', '正西', '西北'] as const;
export type Fang = (typeof FANG8)[number];

const mod = (x: number) => ((x % 360) + 360) % 360;
const sin = (d: number) => Math.sin((d * Math.PI) / 180);
const cos = (d: number) => Math.cos((d * Math.PI) / 180);

export const fangOf = (deg: number): Fang => FANG8[Math.round(mod(deg) / 45) % 8];
export const shanOf = (deg: number) => SHAN_RING[Math.round(mod(deg) / 15) % 24];
/** 大门朝向的度数 → 坐山（背后那一山）。 */
export const shanFromFacing = (deg: number) => shanOf(deg + 180);
/** 量的大门度数离两个朝向的界线不到 2 度：给两边的坐山；不压线不给（盲审五 w28m-9：22.4 和 22.5 度结果全变，一句提醒都没有）。 */
export const edgeOf = (deg: number): [string, string] | undefined => {
  const [a, b] = [shanFromFacing(deg - 2), shanFromFacing(deg + 2)];
  return a === b ? undefined : [a, b];
};
/** 「正东」「东」「东北」或二十四山的一个字 → 度数。 */
export function degOf(at: string): number {
  const i = FANG8.findIndex((f) => f === at || f === `正${at}`);
  return i < 0 ? SHAN_RING.indexOf(at) * 15 : i * 45;
}

/** 方向事件里用到的几项：iPhone 给 webkit 开头的两项，安卓给绝对的 alpha、beta、gamma。 */
export type Orient = Pick<DeviceOrientationEvent, 'alpha' | 'beta' | 'gamma' | 'absolute'> & { webkitCompassHeading?: number; webkitCompassAccuracy?: number };
/** deg：人面朝的度数，没校准、给不出时是 null；shaky：读数不稳，要拿着手机画 8 字。 */
export interface Reading { deg: number | null; shaky: boolean }

/**
 * 一次方向事件 → 人面朝哪边；不是罗盘读数（没有磁力计、只有相对角度）给 null。
 * screen：屏幕横过来多少（screen.orientation.angle，手机往左倒是 90）。
 */
export function readingOf(e: Orient, screen = 0): Reading | null {
  if (typeof e.webkitCompassHeading === 'number') {
    const off = e.webkitCompassAccuracy ?? 0;
    // 没校准时系统给的是 0 度、误差 −1：不能当成正北
    if (off < 0 || e.webkitCompassHeading < 0) return { deg: null, shaky: true };
    // 系统的度数永远按竖拿时的顶边算，横过来要补上；误差过半方（22.5°）就可能说错一方
    return { deg: mod(e.webkitCompassHeading + screen), shaky: off > 22.5 };
  }
  if (!e.absolute || e.alpha === null || e.beta === null || e.gamma === null) return null;
  // W3C DeviceOrientation：依次绕 Z、X′、Y″ 转 alpha、beta、gamma；地面坐标 x 朝东、y 朝北、z 朝天
  const [sa, ca, sb, cb, sg, cg] = [sin(e.alpha), cos(e.alpha), sin(e.beta), cos(e.beta), sin(e.gamma), cos(e.gamma)];
  const [s, c] = [sin(screen), cos(screen)];
  // 屏幕上边那个方向（拿平时人就面朝它）
  const up = [(ca * cg - sa * sb * sg) * s - cb * sa * c, (cg * sa + ca * sb * sg) * s + ca * cb * c];
  // 手机背面那个方向（竖着拿时人就面朝它）
  const back = [-(cg * sa * sb + ca * sg), ca * cg * sb - sa * sg];
  // 竖起来的程度：53° 以下只看上边（左右歪一点不影响），74° 以上只看背面，中间慢慢换，不跳
  const w = Math.min(1, Math.max(0, (Math.abs(sb * c - cb * sg * s) - 0.8) / 0.16));
  const mix = (i: number) => ((1 - w) * up[i]) / (Math.hypot(up[0], up[1]) || 1) + (w * back[i]) / (Math.hypot(back[0], back[1]) || 1);
  return { deg: mod((Math.atan2(mix(0), mix(1)) * 180) / Math.PI), shaky: false };
}

/** 从 from 到 to 走近的那边：往右（顺时针）为正，往左为负。 */
export const turnTo = (from: number, to: number) => mod(to - from + 180) - 180;
/** 低通：一次只走一部分，约 0.12 秒跟上；359° 到 1° 走近的那边，不倒着转一大圈。 */
export const follow = (from: number, to: number, ms: number) => mod(from + turnTo(from, to) * (1 - Math.exp(-Math.max(0, ms) / 120)));
/** 对上没有：差 8° 以内算对上，对上以后偏出 12° 才算又没对上，不在边上一闪一闪。 */
export const aligned = (was: boolean, off: number) => Math.abs(off) <= (was ? 12 : 8);
/** 「往右转 40°」：五度一档，手抖不跳字；正在背后时左右都行，说「转过身去」。 */
export function turnSay(off: number): string {
  const n = Math.round(Math.abs(off) / 5) * 5;
  return n >= 165 ? '转过身去' : `往${off < 0 ? '左' : '右'}转${n <= 15 ? '一点' : ` ${n}°`}`;
}
