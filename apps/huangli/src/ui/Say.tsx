/**
 * 能打字的一格，都包这一层：打字照常，像求助的当场在格子底下给当地电话，这句不交给外面——存的、印的、发出去的、进日历的都是默认叫法。
 * 限字数也在这里管：判的是他打的整句，不是截剩的半句。认词在 domain/fieldHelp.ts。
 */
import { useState, type ChangeEvent, type ReactNode } from 'react';
import { fieldHelp } from '../domain/fieldHelp';
import { AskFirst, CrisisHelp, HelpLine, Phones } from './CrisisHelp';
import { tidy, tidyUser, withGo } from './tidy';

export interface Box { value: string; maxLength: number; onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void; onBlur: () => void }
/** 电话一出来就看得见，不用往下翻；只挪到电话那一行，正在打字的格子不离开屏幕。 */
const seen = (el: HTMLElement | null) => el?.querySelector('a[href^="tel:"]')?.parentElement?.scrollIntoView?.({ block: 'nearest' });
/** 一屏几个格子的（日课单的理由），也能只要底下这一块。 */
export function SayHelp({ text, person, note = '这句不存，也不印、不发出去；这一格照没填的算。平常的话，换个说法就能写。' }: { text: string; person?: boolean; note?: string }) {
  const k = fieldHelp(text, person);
  return k && <div ref={seen} className="no-print">{k === 'ask' ? <AskFirst key={text} /> : <CrisisHelp kind={k} />}<p style={{ margin: '0 0 12px' }}><small>{tidy(note)}</small></p></div>;
}
export function Say({ value, onValue, max = 300, person, plain = '', keep, skip, note, line, children }: {
  value: string; onValue: (v: string) => void; max?: number; /** 称呼、名字、店名 */ person?: boolean; /** 像求助的，交给外面的是这个叫法 */ plain?: string;
  /** 打了什么都整句交给外面（长的也不截），外面自己判、自己截、自己收好 */ keep?: boolean; /** 明知是平常的不判：App 自己写好的理由、书里就有的那一条 */ skip?: (t: string) => boolean; note?: string; /** 没认出来的，底下也留一行「找人帮忙」 */ line?: boolean; children: (box: Box, help: ReactNode) => ReactNode;
}) {
  const [typed, setTyped] = useState<{ t: string; out: string } | null>(null); // 屏上的和交出去的不一样时才有；外面换了值就作废
  const text = typed && typed.out === value ? typed.t : value, judge = (t: string) => (skip?.(t) ? null : fieldHelp(t, person)), k = judge(text);
  const put = (t: string) => { const out = keep ? t : judge(t) ? plain : t.slice(0, max); setTyped(out === t ? null : { t, out }); onValue(out); };
  return <>{children({ value: text, maxLength: 300, onChange: (e) => put(e.target.value), onBlur: () => { if (!k) setTyped(null); } }, <>
    {k ? <SayHelp text={text} person={person} note={note ?? (plain ? `这句不存，也不发出去，那里写「${plain}」。平常的话，换个说法就能写。` : undefined)} /> : line && text.trim().length > 3 && <HelpLine />}
    {!k && max < 300 && text.length >= max && <small className="alm-jia-small" role="note">{tidy(`最多 ${max} 个字${text.length > max ? '，后面的不记' : ''}`)}</small>}
  </>)}</>;
}
/** 只存在这台设备上的原话：名单里写个平常叫法，点开才看得到，旁边就是电话。 */
export function Hushed({ label, text }: { label: string; text: string }) {
  const [on, setOn] = useState(false);
  return <><button type="button" className="dj-inline" aria-expanded={on} onClick={() => setOn(!on)}>{withGo(label)}</button>{on && <span style={{ display: 'grid', gap: 10 }}><small>{tidyUser(text)}</small><Phones /></span>}</>;
}
