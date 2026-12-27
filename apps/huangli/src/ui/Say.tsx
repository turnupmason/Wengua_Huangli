/**
 * 能打字的一格，都包这一层：打字照常，像求助的当场在格子底下给当地电话，这句不交给外面——存的、印的、发出去的、进日历的都是默认叫法。
 * 限字数也在这里管：判的是他打的整句，不是截剩的半句。认词在 domain/fieldHelp.ts。
 */
import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { hush, loadScore, okay, okayed, settled, tone } from '../domain/fieldHelp';
import { AskFirst, CrisisHelp, HelpLine, Other, PhoneLine, Phones } from './CrisisHelp';
import { tidy, tidyUser, withGo } from './tidy';

export interface Box { value: string; maxLength: number; onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void; onFocus: () => void; onBlur: () => void }
/** 电话一出来就看得全，不用往下翻：先让整张卡露出来，再保证电话那几颗在屏上（卡比屏高的）；都是能不挪就不挪，正在打字的格子不离开屏幕。 */
const seen = (el: HTMLElement | null) => { const tel = el?.querySelector('a[href^="tel:"]')?.parentElement; [tel?.parentElement, tel].forEach((x) => x?.scrollIntoView?.({ block: 'nearest' })); };
/** 以前写下的（那时照存），再打开还在格子里。 */
export const OLD = '这句是以前写下的，只存在这台设备上，别处不翻出来。清空就去掉。';
type Kind = NonNullable<ReturnType<typeof tone>>;
/** 像不像求助。要看口气、表还没到的先等着（wait），到了再判；取不到的当求助给电话（lost），打的字不动。late：等到了，是不是。 */
export function useTone(text: string, skip?: (t: string) => boolean, late?: (sos: boolean) => void): { k: Kind | null; wait: boolean; lost: boolean } {
  const [, again] = useState(0), [miss, setMiss] = useState('');
  const got = skip?.(text) ? null : tone(text), lost = got === undefined && !!miss, done = useRef(late);
  done.current = late;
  useEffect(() => {
    if (got !== undefined) return;
    let on = true;
    void loadScore().then((ok) => {
      const sos = ok && !!tone(text);
      if (sos) hush(text); // 等的时候走开了的，也记着
      if (!on) return;
      if (ok) { setMiss(''); again((n) => n + 1); done.current?.(sos); } else setMiss(text);
    });
    return () => { on = false; };
  }, [got, text]);
  return { k: got ?? (lost ? 'ask' : null), wait: got === undefined && !lost, lost };
}
/** 一屏几个格子的（日课单的理由），也能只要底下这一块。 */
export function SayHelp({ k, text, onPlain, note = '这句不存，也不印、不发出去；这一格照没填的算。' }: { k: Kind; text: string; note?: string; /** 说了是平常事的，照他写的收，不丢掉（盲测九甲） */ onPlain?: () => void }) {
  return <div ref={seen} className="no-print">{k === 'ask' ? <AskFirst key={text} /> : <CrisisHelp kind={k} />}{onPlain && <Other onClick={onPlain}>是平常的事，照样写</Other>}<p style={{ margin: '0 0 12px' }}><small>{tidy(onPlain ? note.replace(/平常的[^。]*换个[^。]*。/, '') : note)}</small></p></div>;
}
/** 日课单里只占一行（平常话认错了也不吓人）：电话照样看得见、按得到，点「这句不印」才摊开整张。 */
function SayRow(p: Parameters<typeof SayHelp>[0]) {
  const [on, setOn] = useState(false);
  return <div className="no-print" role="status"><PhoneLine lead={<button type="button" className="dj-inline" aria-expanded={on} onClick={() => setOn(!on)}>{withGo('这句不印')}</button>} />{on ? <SayHelp {...p} /> : p.onPlain && <Other onClick={p.onPlain}>是平常的事，照样写</Other>}</div>;
}
/** 表还没到就按了「记下」：等到了判完再替他按，最多等三秒；判出来是求助、原话又不该交出去的，不替他按，先看电话。 */
let passing = false;
const holdPress = (box: HTMLElement | null, keep: boolean, sos: () => boolean) => {
  const on = (e: Event) => {
    const b = (e.target as Element | null)?.closest?.('button');
    if (passing || !b || !box?.isConnected || !(box.closest('form, section, [role="dialog"]') ?? document.body).contains(b)) return;
    e.preventDefault(); e.stopPropagation();
    void Promise.race([loadScore(), new Promise((r) => setTimeout(r, 3000))]).then(() => setTimeout(() => { if (!keep && sos()) return; passing = true; try { b.click(); } finally { passing = false; } }, 50));
  };
  document.addEventListener('click', on, true);
  return () => document.removeEventListener('click', on, true);
};
/** 记事、起名的格里写成一句问话、又没认出来的（「从这边下去还是从那边下去快」）：不弹卡，照存，底下那行把电话摆出来。 */
const ASKS = /还是|要不要|([会能行好是])不\1|多少|才[能会不来]|[吗嘛]|怎么|先.+再/;
export function Say({ value, onValue, max = 300, plain = '', keep, skip, note, line, row, children }: {
  value: string; onValue: (v: string) => void; max?: number; /** 像求助的，交给外面的是这个叫法 */ plain?: string;
  /** 打了什么都整句交给外面（长的也不截），外面自己判、自己截、自己收好 */ keep?: boolean; /** 明知是平常的不判：App 自己写好的理由、书里就有的那一条 */ skip?: (t: string) => boolean; note?: string; /** 没认出来的，底下也留一行「找人帮忙」 */ line?: boolean; /** 只占一行（日课单） */ row?: boolean; children: (box: Box, help: ReactNode) => ReactNode;
}) {
  const [, seen1] = useState(0), [typed, setTyped] = useState<{ t: string; out: string } | null>(null); // 屏上的和交出去的不一样时才有；外面换了值就作废
  const text = typed && typed.out === value ? typed.t : value, only = (x: ReturnType<typeof tone>) => (row && x === 'ask' ? null : x) /* 日课单：光是口气像的照存照印，底下留电话；认错了客户单上不能少一句（D-0047 第 258 条） */, judge = (t: string) => (skip?.(t) ? null : only(tone(t))), box = useRef<HTMLElement>(null);
  const put = (t: string) => { const sos = judge(t), out = keep ? t : sos ? plain : t.slice(0, max); if (keep && sos) hush(t); setTyped(out === t ? null : { t, out }); onValue(out); };
  const Help = row ? SayRow : SayHelp;
  const { k: k0, wait, lost } = useTone(text, skip, (sos) => { if (sos && !row) { if (box.current) put(text); /* 一开页就在的旧话不动，他动过的才改 */ window.dispatchEvent(new Event('storage')); /* 先照原样存下的，各处重读 */ } });
  const k = only(k0) ?? null, near = k0 === 'ask' && !k;
  useEffect(() => (wait && !row ? holdPress(box.current, !!keep, () => !!judge(text)) : undefined)); // eslint-disable-line react-hooks/exhaustive-deps
  return <>{children({ value: text, maxLength: 300, onChange: (e) => { box.current = e.target; put(e.target.value); }, onFocus: () => { void loadScore(); }, onBlur: () => { if (!k) setTyped(null); } }, <>
    {k ? <Help k={k} text={text} onPlain={() => { okay(text); okay(text.slice(0, max)); put(text); seen1((n) => n + 1); }} note={lost ? '没连上网，这句没法细看，先照你写的记。' : note ?? (plain ? `这句不存，也不发出去，那里写「${plain}」。平常的话，换个说法就能写。` : undefined)} /> : text.trim().length > 3 && !skip?.(text) && (near || (ASKS.test(text) && !settled(text)) || okayed(text) /* 点错了也看得见号码 */ ? <HelpLine loud /> : line && <HelpLine />)}
    {!k && max < 300 && text.length >= max && <small className="alm-jia-small" role="note">{tidy(`最多 ${max} 个字${text.length > max ? '，后面的不记' : ''}`)}</small>}
  </>)}</>;
}
/** 只收日期、数字的格子：写进来的是求助的话，也在底下给电话。 */
export function Heard({ text }: { text: string }) {
  const { k } = useTone(text);
  return k ? <SayHelp k={k} text={text} note="这一格只收日期、数字，这句没有存。" /> : null;
}
/** 只存在这台设备上的原话：名单里写个平常叫法，点开才看得到，旁边就是电话。 */
export function Hushed({ label, text }: { label: string; text: string }) {
  const [on, setOn] = useState(false);
  return <><button type="button" className="dj-inline" aria-expanded={on} onClick={() => setOn(!on)}>{withGo(label)}</button>{on && <span style={{ display: 'grid', gap: 10 }}><small>{tidyUser(text)}</small><Phones /></span>}</>;
}
