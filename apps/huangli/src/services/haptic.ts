/**
 * App 里的轻震（2026-12-23，创始人：使用感觉、反馈也是留人的要紧事）：选中 tick、拿掉 off、撕一页 tear、办成 ok、没成 bad。
 * 系统里关了触感的，系统自己不震；网页没有。原生部分是 ios/App/App/AppleSignIn.swift 的 HapticPlugin。
 * 同一下点出两种的只震重的那种（点「就定这天」既是选中、又是办成）。
 */
const WEIGHT = ['tick', 'off', 'tear', 'ok', 'bad'] as const;
export type Touch = (typeof WEIGHT)[number];
let next: Touch | undefined;
export function haptic(kind: Touch): void {
  const play = (window as { Capacitor?: { nativePromise?: (plugin: string, method: string, o: object) => Promise<unknown> } }).Capacitor?.nativePromise;
  if (!play) return;
  if (!next) setTimeout(() => { const k = next; next = undefined; play('Haptic', 'play', { kind: k }).catch(() => {}); });
  if (!next || WEIGHT.indexOf(kind) > WEIGHT.indexOf(next)) next = kind;
}
