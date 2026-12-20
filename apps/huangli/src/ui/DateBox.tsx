import { useLayoutEffect, useRef, useState, type InputHTMLAttributes } from 'react';

/**
 * 设计复审（g2、g3、g4，2026-12-20）：原生日期、月份、时刻框按系统语言显示（英文系统是「mm/dd/yyyy」「December 2026」「--:-- --」），
 * 中文页面里很扎眼。这里照用原生框（手机上照样弹滚轮、读屏照读），只在没点进去时把框里的字盖成中文；点进去编辑时露出原生的。
 */
const show = (type: string | undefined, v: string) =>
  type === 'time' ? (/^\d{2}:\d{2}/.test(v) ? v.slice(0, 5) : '')
  : type === 'month' ? (/^\d{4}-\d{2}$/.test(v) ? `${Number(v.slice(0, 4))}年${Number(v.slice(5, 7))}月` : '')
  : /^\d{4}-\d{2}-\d{2}$/.test(v) ? `${Number(v.slice(0, 4))}年${Number(v.slice(5, 7))}月${Number(v.slice(8))}日` : '';
const EMPTY: Record<string, string> = { date: '年　月　日', month: '年　月', time: '时：分' };

export function DateBox({ type = 'date', ...p }: InputHTMLAttributes<HTMLInputElement> & { type?: 'date' | 'month' | 'time' }) {
  const [own, setOwn] = useState(String(p.defaultValue ?? ''));
  const v = p.value !== undefined ? String(p.value) : own;
  const inp = useRef<HTMLInputElement>(null);
  const out = useRef<HTMLSpanElement>(null);
  // 盖字和框里原来的字对齐：照抄框的左右留白和字体（各页框的内边距不一样，字号随「字号」设置变）
  useLayoutEffect(() => {
    const i = inp.current, o = out.current;
    if (!i || !o) return;
    const fit = () => {
      const c = getComputedStyle(i);
      Object.assign(o.style, { paddingLeft: `calc(${c.paddingLeft} + ${c.borderLeftWidth})`, paddingRight: `calc(${c.paddingRight} + ${c.borderRightWidth})`, fontSize: c.fontSize, fontFamily: c.fontFamily, fontWeight: c.fontWeight });
    };
    fit();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
    ro?.observe(i);
    return () => ro?.disconnect();
  }, []);
  const text = show(type, v);
  return (
    <span className={`zh-in${text ? '' : ' is-empty'}`}>
      <input ref={inp} type={type} {...p} onChange={(e) => { setOwn(e.target.value); p.onChange?.(e); }} />
      <span ref={out} className="zh-in-show" aria-hidden="true">{text || EMPTY[type]}</span>
    </span>
  );
}
