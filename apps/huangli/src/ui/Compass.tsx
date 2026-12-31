/**
 * 跟着手机转的罗盘（2026-12-24，30 天走查 p04）。两种用法一个盘：找方向（财神、文昌……，给 aims）、量方向（大门、灶……，给 onPick）。
 * 盘面是一张不变的图，每帧只改它的 transform；数字和那句话一秒最多换十次。
 * 颜色照 D-0046：绿只给宜吉、红只给忌凶，所以指北、记号、对上都用金和墨。
 */
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { SHAN_RING } from '../domain/almanacShared';
import { FANG8, aligned, degOf, fangOf, follow, readingOf, shanOf, turnSay, turnTo, type Orient } from '../domain/compass';
import { dimBar } from './AccountFrame';
import { haptic } from '../services/haptic';
import { tidy, withGo } from './tidy';
import './Compass.css';

/** 要找的一方。mark：盘边记号上的一个字；at：「正东」或二十四山的一个字；where：给人看的方向（默认就是 at）；done：对上以后接着说的。 */
export interface Aim { mark: string; name: string; at: string; where?: string; done?: string }
export interface CompassProps {
  title: string;
  /** 站在哪、面朝什么：量方向的一定要给；换行照写 */
  how?: string;
  aims?: Aim[];
  /** 量方向：按下「就是这个朝向」时面朝的度数；say 写当时会填成什么 */
  onPick?: (deg: number) => void;
  say?: (deg: number) => string;
  pick?: string;
}

const spin = (a: number) => `rotate(${a})`;
const at = (r: number, a: number) => `${r * Math.sin((a * Math.PI) / 180)} ${-r * Math.cos((a * Math.PI) / 180)}`;
const arc = (r: number, w: number, back = 0) => `A${r} ${r} 0 0 ${back ? 0 : 1} ${at(r, back ? -w : w)}`;
/** 一圈刻度：n 条，从 r 往里 len 长，w 粗。 */
const ticks = (r: number, len: number, n: number, w: number, from = 0) => {
  const one = (2 * Math.PI * (r - len / 2)) / n;
  return <circle r={r - len / 2} strokeWidth={len} strokeDasharray={`${w} ${one - w}`} strokeDashoffset={w / 2} transform={spin(from - 90)} />;
};
/** 后天八卦，从正北（坎）起顺时针；每卦从外往里：上爻、中爻、初爻，1 是阳爻。 */
const GUA = ['010', '100', '001', '110', '101', '000', '011', '111'];
const CELL = `M${at(139, -7.5)}${arc(139, 7.5)}L${at(113, 7.5)}${arc(113, 7.5, 1)}Z`;
const DIAL = (
  <>
    <circle className="luo-lac" r="159" />
    <circle className="luo-paper" r="112" />
    <g className="luo-ticks">{ticks(158, 5, 360, 0.5)}{ticks(158, 9, 72, 0.9)}</g>
    <g className="luo-line">{ticks(139, 26, 24, 0.7, 7.5)}<circle r="139" /></g>
    <g className="luo-shan">{SHAN_RING.map((s, i) => <text key={s} y="-126" className={i % 3 ? undefined : 'is-main'} transform={spin(i * 15)}>{s}</text>)}</g>
    {FANG8.map((f, i) => (
      <g key={f} className={i ? 'luo-fang' : 'luo-fang is-bei'} transform={spin(i * 45)}>
        <path d={[...GUA[i]].map((x, k) => `M-9 ${k * 4.6 - 106}H${x === '1' ? 9 : `-2M2 ${k * 4.6 - 106}H9`}`).join('')} />
        <text y={f[0] === '正' ? -83 : -79 /* 斜着的两个字宽，往里收，不贴着卦（盲审七 y23m-14） */}>{f.replace('正', '')}</text>
      </g>
    ))}
    <circle className="luo-well" r="66" />
  </>
);

type State = /** 等人点「允许」 */ 'ask' | /** 等第一下读数 */ 'wait' | 'on' | /** 有读数，不太准 */ 'shaky' | /** 没校准，给不出读数 */ 'lost' | /** 没有传感器 */ 'none' | /** 点了不允许 */ 'no';

/** grant：系统答不答应（iPhone 要在点按钮那一下里问，见 CompassGo）；不用问的给 null。 */
export function Compass({ title, how, aims = [], onPick, say, pick = '就是这个朝向', grant, onClose, onFrom }: CompassProps & { grant: Promise<boolean> | null; onClose: () => void; /** 关掉罗盘，去看方位怎么来的 */ onFrom?: () => void }) {
  const id = useId();
  const box = useRef<HTMLElement>(null);
  const disc = useRef<SVGSVGElement>(null);
  const [state, setState] = useState<State>(grant ? 'ask' : 'wait');
  const [deg, setDeg] = useState(0);
  const [which, setWhich] = useState(0);
  const [hit, setHit] = useState(false);
  const aim = aims[which] as Aim | undefined;
  const live = state === 'on' || state === 'shaky';
  const off = aim ? turnTo(deg, degOf(aim.at)) : 0;

  useEffect(() => {
    box.current?.focus();
    document.documentElement.classList.add('acct-open');
    const lit = dimBar();
    return () => { lit(); document.documentElement.classList.remove('acct-open'); };
  }, []);
  useEffect(() => {
    let here = true;
    void grant?.then((ok) => here && setState(ok ? 'wait' : 'no'));
    return () => { here = false; };
  }, [grant]);

  // 安卓的 deviceorientation 只有相对角度，绝对的另有一个事件；iPhone 没有这个事件，航向在 deviceorientation 里
  const type = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
  const listen = state !== 'ask' && state !== 'no';
  useEffect(() => {
    if (!listen) return;
    let frame = 0, last = 0, now = -1, to = 0, shown = -1, said = 0, good = performance.now();
    const none = setTimeout(() => setState('none'), 1500);
    const turn = (t: number) => {
      now = follow(now, to, t - last);
      last = t;
      if (disc.current) disc.current.style.transform = `rotate(${-now}deg)`;
      // 差过 0.7 度才换数字：停在两度中间时不来回跳
      const stale = Math.abs(turnTo(shown, now)) > 0.7;
      if (stale && t - said > 100) { said = t; setDeg((shown = Math.round(now) % 360)); }
      frame = stale || Math.abs(turnTo(now, to)) > 0.05 ? requestAnimationFrame(turn) : 0;
    };
    const on = (e: Event) => {
      const r = readingOf(e as unknown as Orient, screen.orientation?.angle ?? window.orientation ?? 0);
      if (!r) return;
      clearTimeout(none);
      const t = performance.now();
      // 刚打开的头几下常常还没校准，满一秒还没有才说
      if (r.deg === null) return void (t - good > 1000 && setState('lost'));
      good = t;
      to = r.deg;
      if (now < 0) { now = to; setDeg((shown = Math.round(to) % 360)); } // 头一下就写对，不先闪一下 0 度
      setState(r.shaky ? 'shaky' : 'on');
      if (!frame) { last = t; frame = requestAnimationFrame(turn); }
    };
    const sync = () => {
      good = performance.now(); // 切回来重新算那一秒
      if (document.hidden) window.removeEventListener(type, on); else window.addEventListener(type, on);
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => {
      clearTimeout(none);
      cancelAnimationFrame(frame);
      window.removeEventListener(type, on);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [listen, type]);

  useEffect(() => { if (live && aim) setHit((was) => aligned(was, off)); }, [live, aim, off]);
  useEffect(() => { if (hit) haptic('off'); }, [hit]); // 'off' 是轻轻一下；'ok' 是两下，留给办成了的事

  const where = aim && (aim.where ?? aim.at);
  const done = aim && `这边就是${where}${aim.done ? `，${aim.done}` : ''}`;
  const line = live ? (onPick ? say?.(deg) : hit ? done : aim && `${aim.name}在${where}，${turnSay(off)}`)
    : state === 'none' ? (aim ? `这台设备读不到方向，${aim.name}在${where}` : '这台设备读不到方向')
    : state === 'no' ? '没让用方向，罗盘转不了'
    : state === 'lost' ? '还读不准方向' : '正在读方向…';
  // 读不稳时先说画 8 字，拿平、离铁器远一点那句照旧在
  const tip = state === 'ask' ? '手机会问能不能用「动作与方向」，点「允许」。'
    // iPhone 把答复记到浏览器关掉为止，刷新不会再问；安卓记在网站设置里
    : state === 'no' ? (type === 'deviceorientation' ? '想再开：把浏览器从后台划掉，重新打开这一页，再点一次，它会再问，选「允许」。' : '想再开：在浏览器的网站设置里，允许这个网站用传感器，再点一次。')
    : state === 'none' ? (onPick ? '用手机自带的指南针量，再点对应的方向。' : '拿手机自带的指南针对一下就知道。')
    : `${state === 'shaky' || state === 'lost' ? '读数不稳，拿着手机在空中画几个 8 字。' : ''}手机拿平，离开铁器一米以上。`;
  // 读不到的给上北下南的小图：盘没转过，正中写要找的那一方
  const still = state === 'none' || state === 'no';
  return createPortal(
    <div className="acct-backdrop" onTouchStart={(e) => e.stopPropagation() /* 别让盘上的滑动传到底下那页去翻天 */} onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) onClose(); }} onKeyDown={(e) => {
      e.stopPropagation();
      if (e.key === 'Escape') return onClose();
      if (e.key !== 'Tab') return;
      const all = box.current!.querySelectorAll<HTMLElement>('button:not(:disabled)');
      const first = all[0], end = all[all.length - 1];
      if (e.target === box.current || e.target === (e.shiftKey ? first : end)) { e.preventDefault(); (e.shiftKey ? end : first).focus(); }
    }}>
      <section ref={box} tabIndex={-1} className="acct luo" role="dialog" aria-modal="true" aria-labelledby={id}>
        <header className="acct-head">
          <h2 id={id}>{title}</h2>
          <button type="button" className="acct-x" onClick={onClose} aria-label="关闭">✕</button>
        </header>
        <div className="acct-body">
          {how && <p className="luo-how">{tidy(how)}</p>}
          {aims.length > 1 && (
            <div className="luo-aims" role="group" aria-label="找哪一方">
              {aims.map((a, i) => <button key={i} type="button" aria-pressed={i === which} onClick={() => { setWhich(i); setHit(false); }}>{a.name}{a.where ?? a.at}</button>)}
            </div>
          )}
          <div className={`luo-dial${live || still ? '' : ' is-off'}${hit && live ? ' is-hit' : ''}`}>
            {!still && <i className="luo-ptr" /> /* 读不到方向的，不指着北（盲审六 x31m-13） */}
            <svg ref={disc} viewBox="-160 -160 320 320" aria-hidden="true">
              {DIAL}
              {live && <g className="luo-now" transform={spin(SHAN_RING.indexOf(shanOf(deg)) * 15)}><path d={CELL} /><text y="-126">{shanOf(deg)}</text></g>}
              {aims.map((a, i) => (i === which || degOf(a.at) !== degOf(aim!.at)) && (
                <g key={i} className={i === which ? 'luo-aim is-now' : 'luo-aim'} transform={spin(degOf(a.at))}>
                  {i === which && <path d={`M${at(157.5, -8)}${arc(157.5, 8)}`} />}
                  <circle cy="-148.5" r="11" /><text y="-148.5">{a.mark}</text>
                </g>
              ))}
            </svg>
            <p className="luo-mid"><b>{live ? fangOf(deg) : still ? where ?? '上北下南' : '…'}</b><span>{live ? `${shanOf(deg)} · ${deg}°` : still && where ? '上北下南' : ''}</span></p>
          </div>
          <div className="luo-foot">
            <p className={`luo-say${hit && live ? ' is-hit' : ''}`} aria-hidden={hit && live}>{tidy(line ?? '')}</p>
            {onPick && (still ? <button type="button" className="luo-go" onClick={onClose}>关掉，自己点方向</button> /* 读不到的，灰着的主按钮没用（盲审六 x37m-L17） */ : <button type="button" className="luo-go" disabled={!live} onClick={() => onPick(deg)}>{pick}</button>)}
            <p className="luo-tip">{tidy(tip)}</p>
            {onFrom && <button type="button" className="luo-from" onClick={onFrom}>{withGo('看方位怎么来的')}</button>}
            {/* 读屏：对上时说一次，转的时候不念 */}
            <p className="sr" role="status">{hit && live ? done : ''}</p>
          </div>
        </div>
      </section>
    </div>,
    document.querySelector('.app') ?? document.body,
  );
}
