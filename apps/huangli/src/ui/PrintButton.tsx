import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { hasNativeBridge } from '../services/platform';
import { ios, safariWeb, standalone } from '../services/stays';

const pause = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
/** 叫出打印。Safari 在页面还有东西下载时（字体、后台取的栏目）会把 window.print() 悄悄丢掉，下载完也不补（2026-12-26 iPhone 模拟器实测）：先等字体，没动静再叫，最多八秒。叫出来了回 true。 */
export async function printPage(): Promise<boolean> {
  if (!safariWeb() && !(ios() && standalone() && !hasNativeBridge())) { window.print(); return true; }
  let shown = false;
  const on = () => { shown = true; }, end = Date.now() + 8000;
  addEventListener('beforeprint', on); addEventListener('blur', on);
  try {
    if (document.fonts?.status === 'loading') await Promise.race([document.fonts.ready, pause(1500)]);
    do { window.print(); if (!shown) await pause(1500); /* 弹出来了，beforeprint 会晚到 0.6 秒，别急着叫第二回 */ } while (!shown && Date.now() < end);
  } finally { removeEventListener('beforeprint', on); removeEventListener('blur', on); }
  return shown;
}

/** 打印的按钮都用它：点了马上变「正在准备…」，不许没反应。 */
export function PrintButton({ children, ...rest }: ComponentProps<'button'>) {
  const [at, setAt] = useState<'' | 'busy' | 'fail'>(''), live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  const go = async () => {
    if (at === 'busy') return;
    setAt('busy');
    const ok = await printPage().catch(() => false);
    if (live.current) setAt(ok ? '' : 'fail');
  };
  return <button type="button" {...rest} aria-busy={at === 'busy'} onClick={() => void go()}><span aria-live="polite">{at === 'busy' ? '正在准备…' : at ? '没弹出来，再点一次' : children}</span></button>;
}
