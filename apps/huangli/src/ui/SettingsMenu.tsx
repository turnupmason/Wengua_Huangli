/** 右上角「设置」点开的那张单子：字号、字形、深浅色、打开先看哪页、办事地时区。点了才要，不占首屏（App.tsx Display）。 */
import { useEffect, useRef, useState } from 'react';
import { hasNativeBridge } from '../services/platform';
import { FS, load, save } from './App';
import { ZoneSelect } from './shell';

/** 深浅色：和官网同一个本机记录，改样式在 index.html data-theme-switch（第十轮 p32-7）。 */
const THEME = 'wengua.web.theme';
const readTheme = () => { try { return localStorage.getItem(THEME) ?? ''; } catch { return ''; } };
export function SettingsMenu({ i, setI, l, pickLang, finish }: { i: number; setI: (i: number) => void; l: 'jian' | 'fan'; pickLang: (l: 'jian' | 'fan') => void; finish: () => void }) {
  const [theme, setTheme] = useState(readTheme);
  const [start, setStart] = useState(() => load('huangli.start', '')); // 图标点开先看哪一页（r36e；index.html data-boot-settings 照着走）
  const pickTheme = (t: string) => {
    try { if (t) localStorage.setItem(THEME, t); else localStorage.removeItem(THEME); } catch { /* 存不了就跟随系统 */ }
    setTheme(readTheme());
    window.dispatchEvent(new Event('huangli:theme'));
    // App 里由苹果那层换：状态栏、键盘、日期框一起变（AppleSignIn.swift LookPlugin）
    void (window as { Capacitor?: { nativePromise?: (plugin: string, method: string, o: object) => Promise<unknown> } }).Capacitor?.nativePromise?.('Look', 'set', { look: t }).catch(() => {});
  };
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => { menu.current?.focus({ preventScroll: true }); }, []); // 读屏：框一开就念到（盲审三 t20m）
  return (
    <div ref={menu} tabIndex={-1} style={{ outline: 'none' }} className="app-fs-menu" role="dialog" aria-modal="true" aria-label="设置" onKeyDown={(e) => { // 外接键盘按 Tab 在窗里转圈，不跑到后面那页（盲审七 y20m）
      if (e.key !== 'Tab') return;
      const all = e.currentTarget.querySelectorAll<HTMLElement>(':is(button, select):not(:disabled), a[href]'), first = all[0], end = all[all.length - 1];
      if (e.target === e.currentTarget || e.target === (e.shiftKey ? first : end)) { e.preventDefault(); (e.shiftKey ? end : first).focus(); }
    }}>
      <p className="is-two">字号</p>
      <span role="group" aria-label="字号" className="app-seg-row">
        {FS.map((t, k) => (
          <button key={t} type="button" aria-pressed={k === i} onClick={() => setI(k)}>{t}</button>
        ))}
      </span>
      <p className="is-two">字形</p>
      <span role="group" aria-label="简繁" className="app-seg-row">
        <button type="button" aria-pressed={l === 'jian'} onClick={() => pickLang('jian')}>简体</button>
        <button type="button" aria-pressed={l === 'fan'} onClick={() => pickLang('fan')}>繁體</button>
      </span>
      <p className="is-two">深浅色</p>
      <span role="group" aria-label="深浅色" className="app-seg-row">
        {([['', '自动'], ['light', '浅色'], ['dark', '深色']] as const).map(([k, t]) => (
          <button key={t} type="button" aria-pressed={theme === k} onClick={() => pickTheme(k)}>{t}</button>
        ))}
      </span>
      <p className="is-two">打开先看</p>
      <span role="group" aria-label="打开先看" className="app-seg-row">
        {([['', '今日'], ['month', '整月']] as const).map(([k, t]) => <button key={t} type="button" aria-pressed={start === k} onClick={() => { save('huangli.start', k); setStart(k); }}>{t}</button>)}
      </span>
      <ZoneSelect />
      <span className="app-fs-links">{/* 三个去处摆一行：iPhone 上整张不用滚，「完成」不盖住哪一行（r01h-P2、N34h-P3、p04h-排7） */}
        <a className="app-fs-link" href="#/tixing">{hasNativeBridge() ? '提醒与小组件' : '日历提醒'}<span className="go" aria-hidden="true"> ›</span></a>
        <a className="app-fs-link" href="#/cunfen">存一份资料<span className="go" aria-hidden="true"> ›</span></a>
        <a className="app-fs-link" href="#/fankui">告诉我们<span className="go" aria-hidden="true"> ›</span></a>
      </span>
      <button type="button" className="app-fs-done" onClick={finish}>完成</button>
    </div>
  );
}
