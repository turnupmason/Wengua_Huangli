/**
 * 打开罗盘的那颗钮（「打开罗盘」「用手机量」）。没有方向传感器的（电脑）不出。
 * 盘面点了才下载；iPhone 只认在点按钮那一下里问的许可，所以许可在这里先问，再把结果交给盘面。
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { CompassProps } from './Compass';
import { lazyRetry } from './common';

const Compass = lazyRetry(() => import('./Compass').then((m) => m.Compass), '罗盘', <></>);

export const canCompass = () => 'DeviceOrientationEvent' in window && !!window.matchMedia?.('(pointer: coarse)').matches;

/** from、className：整行就是一颗钮（首页财神那行）。from 是方位的出处在哪：没有罗盘的点了去那儿，有的在罗盘底下留一条过去（D-0047 第 150 条）。 */
/** or：写在句子中间的，给没有罗盘的设备换上的字（「用手机指南针」）；不给的自成一行，带 ›，没有罗盘就不出。 */
export function CompassGo({ children, or, from, className, ...p }: CompassProps & { children: ReactNode; or?: string; from?: () => void; className?: string }) {
  const btn = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState<{ grant: Promise<boolean> | null } | null>(null);
  // 浏览器「返回」（iPhone 右滑）先关罗盘，不退回上一页：同账号页、分享预览，打开时压一条同地址的记录
  useEffect(() => {
    if (!open) return;
    const shut = () => setOpen(null);
    window.addEventListener('popstate', shut);
    return () => window.removeEventListener('popstate', shut);
  }, [open]);
  if (!canCompass()) return from ? <button type="button" className={className} onClick={from}>{children}</button> : or ?? null;
  const close = () => {
    setOpen(null);
    if (history.state?.luopan) history.back();
    btn.current?.focus({ preventScroll: true });
  };
  // 先退掉打开时压的那条记录，再滚过去：反过来的话，返回会把页面拉回原处
  const leave = from && (() => { window.addEventListener('popstate', () => setTimeout(from), { once: true }); close(); });
  const start = () => {
    const D = DeviceOrientationEvent as unknown as { requestPermission?: (absolute: boolean) => Promise<string> };
    setOpen({ grant: D.requestPermission ? D.requestPermission(true).then((r) => r === 'granted', () => false) : null });
    history.pushState({ ...(history.state ?? {}), luopan: 1 }, '', location.href);
  };
  return (
    <>
      <button ref={btn} type="button" className={from ? className : 'dj-inline'} style={from ? undefined : { paddingInline: 0, marginInline: 0, ...(!or && { display: 'block', minHeight: 44, border: 0, background: 'none', textAlign: 'start' }) } /* 自成一行的：和上一行字对齐，不长成表单里的框钮 */} onPointerDown={() => void Compass.preload()} onClick={start}>{children}{!or && !from && <span className="go" aria-hidden="true"> ›</span>}</button>
      {open && <Compass {...p} onFrom={leave} grant={open.grant} onPick={p.onPick && ((deg) => { p.onPick!(deg); close(); })} onClose={close} />}
    </>
  );
}
