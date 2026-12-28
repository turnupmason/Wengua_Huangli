import { useLayoutEffect, useRef, useState, type InputHTMLAttributes } from 'react';
import { late } from './shell';
import { tidy } from './tidy';
const Heard = late(() => import('./Say').then((m) => m.Heard));

/**
 * 设计复审（g2、g3、g4，2026-12-20）：原生日期、月份、时刻框按系统语言显示（英文系统是「mm/dd/yyyy」「December 2026」「--:-- --」），
 * 中文页面里很扎眼。这里照用原生框（手机上照样弹滚轮、读屏照读），只在没点进去时把框里的字盖成中文；点进去编辑时露出原生的。
 */
type Kind = 'date' | 'month' | 'time';
const show = (type: Kind, v: string) =>
  type === 'time' ? (/^\d{2}:\d{2}/.test(v) ? v.slice(0, 5) : '')
  : type === 'month' ? (/^\d{4}-\d{2}$/.test(v) ? `${Number(v.slice(0, 4))}年${Number(v.slice(5, 7))}月` : '')
  : /^\d{4}-\d{2}-\d{2}$/.test(v) ? `${Number(v.slice(0, 4))}年${Number(v.slice(5, 7))}月${Number(v.slice(8))}日` : '';
const EMPTY: Record<Kind, string> = { date: '年　月　日', month: '年　月', time: '时：分' };
const LIKE: Record<Kind, string> = { date: '2027年3月5日', month: '2027年3月', time: '9:30' };

/**
 * N40-1：没有选择器的浏览器（电脑 Safari 的月份框等）是一格普通文字框，打一个字报一次，「2」就存进了单子。
 * 认手打的字：没打完整给空；sure＝再打一个字也不会变成别的日子（「2027-1」后面可能还有「2」，先不报，离开时再报）。
 */
export function readTyped(type: Kind, raw: string): { v: string; sure: boolean } | null {
  const s = raw.normalize('NFKC').trim();
  const p2 = (x: string | number) => String(x).padStart(2, '0');
  if (type === 'time') {
    const m = /^(\d{1,2})(?::|点|时)(?:(\d{2})分?|(\d)分)?$/.exec(s);
    if (!m || Number(m[1]) > 23 || Number(m[2] ?? m[3] ?? 0) > 59 || (/:$/.test(s))) return null;
    return { v: `${p2(m[1])}:${p2(m[2] ?? m[3] ?? 0)}`, sure: !!(m[2] ?? m[3]) };
  }
  const m = /^(\d{4})(\d{2})(\d{2})?$/.exec(s) ?? /^(\d{4})\s*[-/.年]\s*(\d{1,2})(?:\s*[-/.月]\s*(?:(\d{1,2})\s*日?)?)?$/.exec(s);
  if (!m || Number(m[1]) < 1000) return null;
  const [y, mo, d] = [m[1], Number(m[2]), m[3] === undefined ? undefined : Number(m[3])];
  if (mo < 1 || mo > 12 || (d !== undefined && (d < 1 || d > new Date(Date.UTC(Number(y), mo, 0)).getUTCDate()))) return null;
  if (type === 'month') return { v: `${y}-${p2(mo)}`, sure: d !== undefined || mo > 1 || !/\d$/.test(s) || m[2].length === 2 };
  return d === undefined ? null : { v: `${y}-${p2(mo)}-${p2(d)}`, sure: d > 3 || m[3].length === 2 || s.endsWith('日') };
}
const lacks = (type: Kind) => { const i = document.createElement('input'); i.type = type; return i.type !== type; };

export function DateBox({ type = 'date', value, defaultValue, onChange, ...p }: Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'> & { type?: Kind; onChange?: (e: { target: { value: string } }) => void }) {
  const [own, setOwn] = useState(String(defaultValue ?? ''));
  const v = value !== undefined ? String(value) : own;
  const [bare] = useState(() => lacks(type));
  const [draft, setDraft] = useState<string | null>(null); // 还没报给页面的那几个字
  const [bad, setBad] = useState<string | null>(null); // 认不出时框里回到的那个日子；原来就空着的是 ''，才标红
  const [odd, setOdd] = useState(''); // 打进来的原话：不是日期、像求助的，底下给电话，离开这格也还在
  const text = show(type, v);
  const inp = useRef<HTMLInputElement>(null);
  const out = useRef<HTMLSpanElement>(null);
  const tell = (x: string) => { setOwn(x); if (x !== v) onChange?.({ target: { value: x } }); };
  const typed = (raw: string) => {
    setBad(null); setOdd(raw);
    if (bare) {
      setDraft(raw);
      const r = readTyped(type, raw);
      if (!raw.trim()) tell('');
      else if (r?.sure) tell(r.v);
    } else if (/^0/.test(raw) && type !== 'time') setDraft(raw); // 有选择器的：年份才打到「0002」「0202」，也算没打完
    else { setDraft(null); tell(raw); }
  };
  /** 离开、按回车：打完整的报上去；没打完整的回到原来的，说一句。 */
  const settle = () => {
    if (draft === null) return;
    const r = readTyped(type, draft);
    if (r) tell(r.v);
    setBad(r || !draft.trim() ? null : show(type, v));
    setDraft(null);
  };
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
  return (
    <>
      <span className={`zh-in${text ? '' : ' is-empty'}`}>
        <input ref={inp} {...p} type={bare ? 'text' : type} {...(bare ? { placeholder: p.placeholder ?? `如 ${LIKE[type]}`, autoComplete: 'off' } : {})} aria-invalid={(bad === '' && !text) || p['aria-invalid']} value={draft ?? v}
          onChange={(e) => typed(e.target.value)} onBlur={(e) => { settle(); p.onBlur?.(e); }} onKeyDown={(e) => { if (e.key === 'Enter') settle(); p.onKeyDown?.(e); }} />
        <span ref={out} className="zh-in-show" aria-hidden="true">{text || EMPTY[type]}</span>
      </span>
      <Heard text={odd} />
      {bad === text && <small className={`zh-in-bad${bad ? ' is-back' : type === 'time' ? ' is-soft' : ''}`} role="alert">{tidy(bad ? `刚才写的没认出来，已改回${bad}` : `没认出来，照 ${p.placeholder?.replace(/^如[：\s]*/, '') || LIKE[type]} 这样写` /* 框里举的是哪个例子就说哪个：生日不举明年 */)}</small>}
    </>
  );
}
