/**
 * 能打字的一格，都包这一层：打字照常。词义明确的求助（有人要死、要伤人、正被伤害）当场在格子底下给当地电话，这句不交给外面——存的、印的、发出去的、进日历的都是默认叫法；
 * 别的（口气像的、有字不认得的）照存照写，底下留一行号码（D-0047 第 267 条起）。限字数也在这里管：判的是他打的整句，不是截剩的半句。认词在 domain/fieldHelp.ts。
 */
import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { fieldHelp, loadScore, okay, okayed, plainDay, settled, tone } from '../domain/fieldHelp';
import { cutText } from '../domain/cutText';
import { commonAsk, type HelpKind } from '../domain/qiuzhu';
import { CARD_LEFT, CrisisHelp, HelpLine, Other, PhoneLine, Phones } from './CrisisHelp';
import { tidy, tidyUser, withGo } from './tidy';

export interface Box { value: string; maxLength: number; onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void; onFocus: () => void; onBlur: () => void }
/** 电话一出来就看得全，不用往下翻：先让整张卡露出来，再保证电话那几颗在屏上（卡比屏高的）；都是能不挪就不挪，正在打字的格子不离开屏幕。 */
const seen = (el: HTMLElement | null) => { const a = el?.querySelector('a[href^="tel:"]'), tel = a?.closest('[role="group"]') ?? a?.parentElement /* 一行的，边距在整行上，底栏不压着 */; [tel?.parentElement, tel, a?.closest('[role="alert"]')?.firstElementChild /* 卡比屏高的，头一句也露着 */].forEach((x) => x?.scrollIntoView?.({ block: 'nearest' })); };
/** 以前写下的（那时照存），再打开还在格子里。 */
export const OLD = '这句是以前写下的，只存在这台设备上，别处不翻出来。清空就去掉。';
/** 像不像求助：明确的给哪一样，口气像的给 'ask'。要看口气、表还没到的先当平常；取不到表的留一行号码。 */
export function useTone(text: string, skip?: (t: string) => boolean): HelpKind | 'ask' | null {
  const [, again] = useState(0), [miss, setMiss] = useState(false);
  const got = skip?.(text) ? null : tone(text);
  useEffect(() => {
    if (got !== undefined) return;
    let on = true;
    void loadScore().then((ok) => { if (on) { setMiss(!ok); again((n) => n + 1); } });
    return () => { on = false; };
  }, [got, text]);
  return got === undefined ? (miss ? 'ask' : null) : got;
}
/** 一看就是平常事的（fieldHelp.ts plainDay）：底下不摆那行「心里撑不住」。认整句的那张表到了再认一回。 */
export function usePlain(text: string): boolean {
  const [, again] = useState(0), plain = plainDay(text);
  useEffect(() => { let on = true; if (text && !plain) void loadScore().then(() => { if (on) again((n) => n + 1); }); return () => { on = false; }; }, [text, plain]);
  return plain;
}
const NOT_KEPT = '这句不存，也不印、不发出去；这一格照没填的算。';
/** 一屏几个格子的（日课单的理由），也能只要底下这一块。 */
export function SayHelp({ k, onPlain, note = NOT_KEPT }: { k: HelpKind; note?: string; /** 说了是平常事的，照他写的收，不丢掉（盲测九甲） */ onPlain?: () => void }) {
  return <div ref={seen} className="no-print"><CrisisHelp kind={k} />{onPlain && <Other onClick={onPlain}>是平常的事，照样写</Other>}<p style={{ margin: '0 0 12px' }}><small>{tidy(onPlain ? note.replace(/平常的[^。]*换个[^。]*。/, '') : note)}</small></p></div>;
}
/** 日课单里只占一行（平常话认错了也不吓人）：电话照样看得见、按得到，点「这句不印」才摊开整张。 */
function SayRow(p: Parameters<typeof SayHelp>[0]) {
  const [on, setOn] = useState(false);
  return <div ref={seen} className={`no-print${p.onPlain ? ' say-held' : ''}`} role="status"><PhoneLine lead={<button type="button" className="dj-inline" aria-expanded={on} onClick={() => setOn(!on)}>{withGo('这句不印')}</button>} />{on ? <SayHelp {...p} /> : p.onPlain && <><Other onClick={p.onPlain}>是平常的事，照样写</Other><p style={{ margin: '0 0 12px' }}><small>{tidy('点了「照样写」，这句才写进单子。')}</small></p></> /* 不点就定稿，字还在框里、单子上却没有（第七轮 y35f-1） */}</div>;
}
/**
 * 按了「记下」「保存」，格子清空、收起、跳走，电话不跟着没（盲测十甲、十二甲）：交给页面最上头那一处接着摆（App 的 LeftCard），自己点「收起」才走。明确的给整张卡，口气像的给一行。
 * 判的是他打的整句（不是存剩的半句），用的是格子底下同一个 tone；口气表还没到的，等到了再判。
 * 只认最后一下按的是同一张表里的钮（不掐时间，慢机器保存要好几秒）；从底下几页切走的不算。
 */
function useCardStays(text: string, box: { current: HTMLElement | null }, note?: string, who?: boolean) {
  const at = useRef(false), said = useRef(''), hint = useRef(note); hint.current = note;
  const pass = () => {
    const t = said.current; said.current = '';
    if (!t || !at.current) return;
    const tell = (kind: HelpKind | 'ask' | null | undefined) => kind && window.dispatchEvent(new CustomEvent(CARD_LEFT, { detail: { kind, note: hint.current } })), k = who && nameLike(t) ? fieldHelp(t) : tone(t);
    if (k === undefined) void loadScore().then((ok) => tell(ok ? tone(t) : 'ask')); else tell(k);
  };
  useEffect(() => { if (!text) pass(); }); // 存好了，格子清空
  useEffect(() => {
    const form = () => box.current?.closest('form, section, [role="dialog"]');
    const on = (e: Event) => {
      const b = (e.target as Element | null)?.closest?.('button'), el = box.current; at.current = !!b && !!el?.isConnected && (form() ?? document.body).contains(b);
      if (at.current && said.current) [60, 500].forEach((ms) => setTimeout(() => { if (el?.isConnected && said.current) seen([form(), form()?.parentElement].map((x) => x?.querySelector<HTMLElement>('[role="alert"], [role="group"]:has(a[href^="tel:"])')).find(Boolean) ?? null); }, ms)); // 没存成、还在原处的，那张卡滚回眼前
    };
    const shut = (e: Event) => { const d = e.target as HTMLDetailsElement; if (!d.open && box.current && d.contains(box.current)) pass(); }; // 「我家」存完是折起来，格子还在里面
    document.addEventListener('click', on, true); document.addEventListener('toggle', shut, true);
    return () => { document.removeEventListener('click', on, true); document.removeEventListener('toggle', shut, true); pass(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return said;
}
/** 日课单点了「定稿」就换到「已定稿」那屏，格子底下的号码跟着没了（盲测十二甲第 9 节）：定稿时把手写的几句再看一遍，说得明白的摆整张卡，口气像的留一行。 */
export async function heardIn(texts: (string | undefined)[], note?: string): Promise<void> {
  const ts = texts.filter((t): t is string => !!t?.trim()), hit = ts.map(fieldHelp).find(Boolean) ?? ((await loadScore()) ? ts.map(tone).find((k) => k === 'ask') : undefined);
  if (hit) window.dispatchEvent(new CustomEvent(CARD_LEFT, { detail: { kind: hit, note: hit === 'ask' ? undefined : note } }));
}
/** 记事、起名的格里写成一句问话、又没认出来的（「从这边下去还是从那边下去快」）：不弹卡，照存，底下那行把电话摆出来。 */
const ASKS = /还是|要不要|([会能行好是])不\1|多少|才[能会不来]|[吗嘛]|怎么|先.+再/;
/** 十二个字以内、中间不断开的，才是个称呼；写成一句话的照平常格子听口气 */
export const nameLike = (t: string) => /^[^\s，。,.！!？?；;]{0,12}$/.test(t.trim());
export function Say({ value, onValue, max = 300, plain = '', keep, skip, note, line, row, who: name, children }: {
  value: string; onValue: (v: string) => void; max?: number; /** 求助的，交给外面的是这个叫法 */ plain?: string;
  /** 打了什么都整句交给外面（长的也不截），外面自己判、自己截、自己收好 */ keep?: boolean; /** 明知是平常的不判：App 自己写好的理由、书里就有的那一条 */ skip?: (t: string) => boolean; note?: string; /** 没认出来的，底下也留一行「找人帮忙」 */ line?: boolean; /** 只占一行（日课单） */ row?: boolean; /** 称呼、人名、店名：只认说得明白的求助话，口气像不像不看（「我先生那边大伯」「不在了的姥姥」，盲审七 y38f-1；D-0047 第 242 条） */ who?: boolean; children: (box: Box, help: ReactNode) => ReactNode;
}) {
  const [, seen1] = useState(0), [typed, setTyped] = useState<{ t: string; out: string } | null>(null); // 屏上的和交出去的不一样时才有；外面换了值就作废
  const text = typed && typed.out === value ? typed.t : value, who = !!name && nameLike(text), box = useRef<HTMLElement>(null), soft = useRef<HTMLDivElement>(null);
  const put = (t: string) => { const out = keep ? t : !skip?.(t) && fieldHelp(t) ? plain : cutText(t, max); setTyped(out === t ? null : { t, out }); onValue(out); };
  const Help = row ? SayRow : SayHelp, heard = useTone(text, who ? () => true : skip), k0 = who ? fieldHelp(text) : heard, near = k0 === 'ask' && text.trim().length > 3, k = k0 === 'ask' ? null : k0;
  useEffect(() => { if (near) seen(soft.current); }, [near]);
  const told = note ?? (plain ? `这句不存，也不发出去，那里写「${plain}」。平常的话，换个说法就能写。` : NOT_KEPT), said = useCardStays(text, box, told, name);
  return <>{children({ value: text, maxLength: 300, onChange: (e) => { box.current = e.target; said.current = skip?.(e.target.value) ? '' : e.target.value; put(e.target.value); }, onFocus: () => { void loadScore(); }, onBlur: () => { if (!k) setTyped(null); [60, 500].forEach((ms) => setTimeout(() => seen(soft.current), ms)); /* 「记下了」那行插在上面、键盘收走，把号码顶到底栏后面的 */ } }, <>
    {k ? <div ref={soft} style={{ display: 'contents' }}><Help k={k as HelpKind} onPlain={() => { okay(text); okay(cutText(text, max)); put(text); seen1((n) => n + 1); }} note={told} /></div> : text.trim().length > 3 && !skip?.(text) && (near ? <div ref={soft}><HelpLine loud /></div> : (!who && ASKS.test(text) && !settled(text) && !commonAsk(text)) || okayed(text) /* 点错了也看得见号码 */ ? <HelpLine loud /> : line && <HelpLine />)}
    {!k && (max < 300 || row) && text.length >= max && <small className={`alm-jia-small${text.length > max ? ' say-over' : ''}`} role="note">{tidyUser(`最多 ${max} 个字${text.length > max ? `${/\p{Extended_Pictographic}/u.test(text) ? '，一个表情算好几个' : ''}，后面的「${((r) => ((t) => `${t}${t === r ? '' : '…'}`)(cutText(r, 12)))(text.slice(cutText(text, max).length))}」不记` /* 写明丢的是哪几个字（盲审五 w38m-M1） */ : ''}`)}</small>}
  </>)}</>;
}
/** 只收日期、数字的格子：写进来的是求助的话，也在底下给电话。 */
export function Heard({ text }: { text: string }) {
  const k = useTone(text);
  return k === 'ask' ? <HelpLine loud /> : k ? <SayHelp k={k} note="这一格只收日期、数字，这句没有存。" /> : null;
}
/** 只存在这台设备上的原话：名单里写个平常叫法，点开才看得到，旁边就是电话。 */
export function Hushed({ label, text }: { label: string; text: string }) {
  const [on, setOn] = useState(false);
  return <><button type="button" className="dj-inline" aria-expanded={on} onClick={() => setOn(!on)}>{withGo(label)}</button>{on && <span style={{ display: 'grid', gap: 10 }}><small>{tidyUser(text)}</small><Phones /></span>}</>;
}
