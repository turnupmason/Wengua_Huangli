import { useRef, useState, type ComponentProps } from 'react';
import { lazyRetry, Opening } from './common';
import { EmptyJiaHint } from './EmptyJiaHint';

const Card = lazyRetry(() => import('./JiaCard').then(m => m.JiaCard), '我家资料');
export const BirthInput = lazyRetry(() => import('./BirthInput').then(m => m.BirthInput), '生日输入框');

// 已存资料的用户在选日分包解析时就准备完整摘要，使用 HTML 已预取的模块。
const savedJia = () => { try { return !!(localStorage.getItem('huangli.jia.v2') || localStorage.getItem('huangli.jia.v1')); } catch { return false; /* 禁用本地存储时按需加载 */ } };
export const jiaReady = () => (savedJia() ? Card.preload() : undefined);
void jiaReady();

/** 选日子页收着时「我家」是右上角一颗按钮：点开前记下它的宽和高低，点开以后还停在原处（pick.css）。 */
export const keepChip = (s: HTMLElement) => {
  const box = s.parentElement!.parentElement!, r = s.getBoundingClientRect();
  box.style.setProperty('--jia-w', `${r.width}px`); box.style.setProperty('--jia-t', `${r.top - box.getBoundingClientRect().top}px`);
};
// 首次访问只显示原有折叠栏。已存资料需要完整摘要和切换按钮，直接加载。
// 加载过程中仍能收起；一旦接替，保存、切套和未保存草稿均由原表单管理。
export function PickJiaCard({ saved, ...props }: ComponentProps<typeof Card> & { saved: boolean }) {
  const [open, setOpen] = useState(false);
  // 第九轮 D7：整页重载前填到一半的「我家」（JiaCard 的 DRAFT_KEY）要接着开着，不收成折叠栏
  const [hasSaved] = useState(() => { try { return saved || !!sessionStorage.getItem('huangli.jia.draft'); } catch { return saved; } });
  const focused = useRef(false);
  const { Component, error } = Card.useChunk(saved || hasSaved || open);
  // 按下到浏览器切换 open 之间不能替换焦点所在的 summary；收起后迟到的请求也不能把它重新展开。
  if (Component && (open || saved || hasSaved)) return <Component {...props} initialOpen={open} restoreFocus={focused.current} />;
  const kept = saved || hasSaved;
  if (kept && error) return error;
  return (
    <details className={`alm-jia${props.need ? ' is-need' : ''}`} onToggle={e => setOpen(e.currentTarget.open)}>
      <summary onClick={(e) => { if (!open) keepChip(e.currentTarget); }} onFocus={() => { focused.current = true; }} onBlur={() => { focused.current = false; }}
        onPointerDown={() => void Card.preload()} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') void Card.preload(); }}>
        <b>我家</b>
        {!kept /* 存过的，摘要马上就到，不先说「还没填」 */ && <EmptyJiaHint born={props.born} need={props.need} event={props.event} open={open} />}
        <span role="status" />
      </summary>
      {open && (error ?? <Opening name="我家资料" />)}
    </details>
  );
}
