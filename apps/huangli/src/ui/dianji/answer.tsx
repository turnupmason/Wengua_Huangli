/**
 * 推算结果统一的几块（创始人 2026-12-16「排版很乱、东西特别多，不知道看什么；小白要看得懂用得懂」）。
 * 每个推算的结果都按这个次序：
 *   1. Answer：一句话结论（大字）＋一两句白话＋三五行要点（左边是什么，右边是结果）
 *   2. Todo：「可以这样用」，两三条能照着做的事
 *   3. 需要时一张 TagTable（宜／不宜带颜色标签）
 *   4. More：各书说法、推算过程、依据——默认收起
 * 出处只写在页底一处（DianjiView 的 ToolFoot），没出结果、出了结果都是同一行。
 * 不要在结果里堆术语段落；术语只在 More 里出现，并且当场说白话。
 */
import { Fragment, useState, type CSSProperties, type ReactNode } from 'react';
import { bookHref } from '../../domain/dianji';
import { Bits, sayPage, sqMarks, sqPad, sqPiece, tidy, tidyWords, tuck, Zw } from '../tidy';
import { CompassGo } from '../CompassGo';
import { fangOf } from '../../domain/compass';

export type Tone = 'ji' | 'xiong' | 'ping';

/** 宜／不宜、吉／凶的小标签：带底色，一眼分得出。 */
export const Tag = ({ tone, children, className }: { tone: Tone; children: ReactNode; className?: string }) => <span className={`dj-t2 is-${tone}${className ? ` ${className}` : ''}`} data-lv={typeof children === 'string' && (tone === 'xiong' || !children.includes('凶')) ? children : undefined /* 是等级字的，和日历、选日子同一套画法（redesign.css）；解梦故意不标红的「凶」照旧灰 */}>{children}</span>;

/** 结论卡。head：一句话结论；say：一两句白话；rows：要点 [名目, 结果]；tone：整体偏吉偏凶（左边色条）。 */
export function Answer({ head, say, rows, tone }: { head: ReactNode; say?: ReactNode; rows?: [ReactNode, ReactNode][]; tone?: Tone }) {
  return (
    <section className={`dj-ans${tone ? ` is-${tone}` : ''}`}>
      <p className="dj-ans-head">{tidy(typeof head === 'string' ? phrases(head) : Array.isArray(head) ? head.map((h, i) => (typeof h === 'string' ? <span key={i}>{phrases(h)}</span> : h)) : head)}</p>
      {/* 比正文大一号的这句按词折行，不出「老说｜法」；所以各项传来的 say 是没排过的原字 */}
      {say && <p className="dj-ans-say">{tidyWords(say)}</p>}
      {rows && rows.length > 0 && (
        <dl className="dj-ans-rows">
          {rows.map(([k, v], i) => (
            <div key={i}>
              <dt>{tidy(k)}</dt>
              <dd>{typeof v === 'string' && /^[^、，。；：（）\s]{1,7}(?:、[^、，。；：（）\s]{1,7})+$/.test(v) ? <Bits>{sayPage(v)}</Bits> /* 几个短词并列的，一个词不拆在两行 */ : tidy(v)}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

/** 「可以这样用」：两三条照着做的事。 */
export function Todo({ items: all, title = '可以这样用' }: { items: ReactNode[]; title?: string }) {
  const items = all.filter((x) => x !== '' && x !== null && x !== undefined && x !== false);
  if (!items.length) return null;
  return (
    <section className="dj-todo">
      <h3>{tidy(title)}</h3>
      <ul>{items.map((x, i) => <li key={i}>{tidy(x)}</li>)}</ul>
    </section>
  );
}

/** 一列标签＋说明的表：方位、时辰、日子逐行，左边宜／不宜标签。 */
export function TagTable({ rows, caption, className }: { rows: { tone: Tone; tag: string; main: ReactNode; sub?: ReactNode; on?: boolean }[]; caption?: string; className?: string }) {
  // 标签列按这张表里最长的标签定宽（只有「吉」「平」一个字时不留一大片空）
  const w = Math.max(...rows.map((r) => r.tag.length), 1);
  return (
    <ul className={`dj-tt${className ? ` ${className}` : ''}`} aria-label={caption} style={{ '--tagw': `${w + 1.4}em` } as CSSProperties}>
      {rows.map((r, i) => (
        <li key={i} className={r.on ? 'is-on' : undefined} aria-current={r.on || undefined}>
          <Tag tone={r.tone}>{r.tag}</Tag>
          <span>
            <b>{tidy(r.main)}</b>
            {r.sub && <small>{tidy(r.sub)}</small>}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** 收起的一段（各书说法、推算过程、依据）。打印时展开。 */
export function More({ title, children, open }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details className="dj-more2 dj-print-open" open={open}>
      <summary>{tidy(title)}</summary>
      <div className="dj-more2-body">{children}</div>
    </details>
  );
}

/** 正文里说「写在下面」的，点一下就把那一块展开、带过去（iPhone 实拍 App-78）。title：那一块标题的开头。 */
export const OpenMore = ({ title, children }: { title: string; children: ReactNode }) => (
  <button type="button" className="dj-inline" onClick={(e) => {
    const box = [...e.currentTarget.closest('.dj-result')!.querySelectorAll<HTMLDetailsElement>('details.dj-more2')].find((d) => d.firstElementChild!.textContent!.startsWith(title));
    if (box) { box.open = true; box.scrollIntoView?.({ block: 'start' }); }
  }}>{children}</button>
);

/** 大字结论只在标点后断行：每个短语成一块，整块放不下才换行（窄屏不再断成「和和气｜气」）。 */
export function phrases(t: string): ReactNode[] {
  // 顿号隔开的短并列（「搬家、开业等别选这天，」）连着排，不在「、」后另起；十二字以上的才逐项断
  return (t.match(/[^：，；。！？]+[：，；。！？]?/g) ?? [t]).flatMap((p) => (p.length > 12 ? p.match(/[^、]+、?/g) ?? [p] : p)).map((p, i) => <span key={i} className="dj-ph">{tidyWords(p)}</span>);
}

/** 一句话里的书名：书库收了的，点开就是那本（结论有依据可点）；连着前面的开括号、后面的标点不拆。标点按整句收。 */
export function bookLinks(s: string): ReactNode {
  const sm = sqMarks(s);
  let at = 0;
  return <span className="tw">{tuck(s.split(/([（「]?《[^》]+》[。，、；：）]*)/).flatMap((x, i, all) => {
    const p = at;
    at += x.length;
    if (!x) return [];
    if (i % 2 === 0) return i < all.length - 1 ? [<Fragment key={`t${p}`}>{sqPiece(x, p, sm)}</Fragment>] : x.length < 6 ? [<Zw key="z" />, <span key="end" className="alm-nw">{sqPiece(x, p, sm, true)}</span>] /* 「所录）。」不剩一个字 */ : [<Fragment key={`t${p}`}>{tidy(x, 6, true)}</Fragment>];
    const a = x.indexOf('《'), b = x.indexOf('》'), href = bookHref(x.slice(a, b + 1)), cut = (from: number, to?: number) => sqPiece(x.slice(from, to), p + from, sm, true);
    // 线只画在书名底下：连着几本时一本是一本，折到行首的「《」顶到左边线，线不伸出去
    return [sqPad(sm, p) ?? (p > 0 && <Zw key={`w${p}`} />), <span key={p} className="alm-nw">{href ? <>{cut(0, a)}<a href={href}>{cut(a, a + 1)}<u>{x.slice(a + 1, b)}</u>{cut(b, b + 1)}</a>{cut(b + 1)}</> : cut(0)}</span>];
  }))}</span>;
}

/** 宫：八方各三山（罗盘次序），上北下南、左西右东画成九宫格时用。 */
export const GONG8: [string, string, string][] = [
  ['西北', '戌乾亥', 'nw'], ['北', '壬子癸', 'n'], ['东北', '丑艮寅', 'ne'],
  ['西', '庚酉辛', 'w'], ['', '', 'c'], ['东', '甲卯乙', 'e'],
  ['西南', '未坤申', 'sw'], ['南', '丙午丁', 's'], ['东南', '辰巽巳', 'se'],
];

/**
 * 房子平面九宫格（上北下南、左西右东；站在房子正中看）。每格三行，是这一方的三个细方位（罗盘上的三个字）。
 * spot(c)：这个细方位的标签与色；center：正中那格写什么。
 */
export function PlanGrid({ spot, center = '房子正中', caption }: { spot: (c: string) => { tone: Tone; tag: string; className?: string } | undefined; center?: ReactNode; caption: string }) {
  return (
    <figure className="dj-plan9">
      <div className="dj-plan9-grid" role="table" aria-label={caption}>
        {GONG8.map(([name, cs, k]) =>
          k === 'c' ? (
            <div key={k} className="dj-plan9-c" role="row"><span role="cell">{center}</span></div>
          ) : (
            <div key={k} role="row" aria-label={name}>
              <b role="rowheader">{tidy(name.length === 1 ? `正${name}` : name) /* 设计复审 g5：和出行、本命的八方图同一写法 */}</b>
              {[...cs].map((c, i) => {
                const v = spot(c);
                const pos = i === 1 ? '正' : sideOf(name, i);
                return (
                  <span key={c} role="cell" className={v ? `is-${v.tone}` : ''}>
                    <i>{pos}</i>
                    {v ? <Tag tone={v.tone} className={v.className}>{v.tag}</Tag> : <em>—</em>}
                  </span>
                );
              })}
            </div>
          ),
        )}
      </div>
      <figcaption>{tidy(`${caption}。上北下南、左西右东，人站在房子正中看。每格三行：这一方的正中，和往两旁各偏一点的地方。`)}</figcaption>
    </figure>
  );
}
/** 一方三个位置合成一句：全一样就一个结论；不一样的先说多数，再说偏哪边不同（第十轮 p17-9）。 */
export function fangSay(name: string, spot: (c: string) => { tone: Tone; tag: string } | undefined, none = '没有特别讲究'): { tone: Tone; tag: string; say: string } {
  const cs = [...GONG8.find(([n]) => n === name)![1]];
  const vs = cs.map((c) => spot(c) ?? { tone: 'ping' as Tone, tag: none });
  const hit = vs.find((v) => vs.filter((x) => x.tag === v.tag).length >= 2);
  if (vs.every((v) => v.tag === vs[0].tag)) return { tone: vs[0].tone, tag: vs[0].tag, say: `${name}边整块都一样。` };
  const each = vs.map((v, i) => `${i === 1 ? '正中' : sideOf(name, i)}：${v.tag}`).join('；');
  return hit ? { tone: hit.tone, tag: `多半${hit.tag}`, say: `${name}边分三段，${each}。` } : { tone: 'ping', tag: '三段不同', say: `${name}边分三段，${each}。` };
}
const EIGHT = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
/** 几个方位一起说时，从北起顺着转一圈排。 */
export const round = (xs: string[]) => EIGHT.filter((d) => xs.includes(d));
/** 第十轮 p22-7、p17-9：二十四个小格手机上看不进去——先问东西在哪一边，只答这一边；整张图折在下面。 */
export function AskFang({ ask, spot, none, now, mid, also, tell = fangSay }: { /** 一方三段不一样时，这一项另有说法的 */ tell?: typeof fangSay; /** 答完这一句，再添的一句（大门水路：先答开门，再答来水） */ also?: (name: string) => string; /** 房子正中的答案：给了，正中那一格也能点 */ mid?: { tone: Tone; tag: string; say: string }; /** 上面正在看的那一边，按钮上标出来 */ now?: string; ask: string; spot: (c: string) => { tone: Tone; tag: string } | undefined; none?: string }) {
  const [at, setAt] = useState('');
  const r = at === '中' ? mid : at ? tell(at, spot, none) : undefined;
  return (
    <section className="dj-ask no-print">
      <h3 className="dj-h">{tidy(ask)}</h3>
      <p className="dj-scope">{tidy(['站在房子正中，', <CompassGo key="c" or="用手机指南针看" title="量它在哪一边" how="站在房子正中，面朝它。" say={(d) => `它在${fangOf(d).replace('正', '')}边`} pick="就是这一边" onPick={(d) => setAt(fangOf(d).replace('正', ''))}>用罗盘量</CompassGo>, '它在哪个方向，点一下：'])}</p>
      <div className="alm-jia-eight" data-at={mid ? undefined : '房子正中'} role="group" aria-label={ask}>
        {EIGHT.map((d) => <button key={d} type="button" className={d === now ? 'is-now' : undefined} aria-pressed={at === d} onClick={() => setAt(d)}>{d}{d === now && <small>正在看</small>}</button>)}
        {mid && <button type="button" className={now === '中' ? 'mid is-now' : 'mid'} aria-pressed={at === '中'} onClick={() => setAt('中')}>房子正中{now === '中' && <small>正在看</small>}</button>}
      </div>
      {r && <p className="dj-ask-a" role="status"><Tag tone={r.tone}>{r.tag}</Tag><span>{tidy(r.say)}{also && at !== '中' && <><br />{tidy(also(at))}</>}</span></p>}
    </section>
  );
}
/** 三山的左右：按罗盘顺时针，第一个偏逆时针一侧，第三个偏顺时针一侧。 */
function sideOf(name: string, i: number): string {
  const SIDE: Record<string, [string, string]> = { 北: ['偏西', '偏东'], 东北: ['偏北', '偏东'], 东: ['偏北', '偏南'], 东南: ['偏东', '偏南'], 南: ['偏东', '偏西'], 西南: ['偏南', '偏西'], 西: ['偏南', '偏北'], 西北: ['偏西', '偏北'] };
  return SIDE[name][i === 0 ? 0 : 1];
}
