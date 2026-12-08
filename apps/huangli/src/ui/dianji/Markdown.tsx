/**
 * 知识稿的 Markdown 显示：标题、段落、列表、引用、表格、代码、分隔线；行内粗体、斜体、代码、链接。
 * 只生成 React 元素，不用 innerHTML（内容不当作 HTML 执行）。没有引入 Markdown 库：知识稿只用这几种写法。
 */
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

type Block =
  | { t: 'h'; level: number; text: string; line: number }
  | { t: 'p'; text: string; line: number }
  | { t: 'quote'; text: string; line: number }
  | { t: 'list'; ordered: boolean; items: string[]; line: number }
  | { t: 'table'; head: string[]; rows: string[][]; line: number }
  | { t: 'code'; text: string; line: number }
  | { t: 'hr'; line: number };

const cells = (l: string) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));
const isSep = (l: string) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l);
const LIST = /^\s*([-*+]|\d+[.)])\s+/;
/** 缩进子项的记号（显示时不编号）。 */
const SUB = '\u0001';

export function parseMarkdown(src: string): Block[] {
  const lines = src.replace(/\r/g, '').split('\n');
  const out: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    const line = i + 1;
    if (!l.trim()) {
      i++;
    } else if (l.startsWith('```')) {
      const buf: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++]);
      i++;
      out.push({ t: 'code', text: buf.join('\n'), line });
    } else if (/^#{1,6}\s/.test(l)) {
      out.push({ t: 'h', level: l.match(/^#+/)![0].length, text: l.replace(/^#+\s*/, ''), line });
      i++;
    } else if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) {
      out.push({ t: 'hr', line });
      i++;
    } else if (l.trim().startsWith('|') && i + 1 < lines.length && isSep(lines[i + 1])) {
      const head = cells(l);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith('|')) rows.push(cells(lines[i++]));
      out.push({ t: 'table', head, rows, line });
    } else if (l.startsWith('>')) {
      const buf: string[] = [];
      while (i < lines.length && lines[i].startsWith('>')) buf.push(lines[i++].replace(/^>\s?/, ''));
      out.push({ t: 'quote', text: buf.join('\n'), line });
    } else if (LIST.test(l)) {
      const ordered = /^\s*\d/.test(l);
      const items: string[] = [];
      while (i < lines.length && (LIST.test(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && items.length))) {
        if (LIST.test(lines[i])) items.push(lines[i].replace(LIST, (m) => (/^\s{2,}/.test(m) ? SUB : '')));
        else items[items.length - 1] += ` ${lines[i].trim()}`;
        i++;
      }
      out.push({ t: 'list', ordered, items, line });
    } else {
      const buf: string[] = [];
      while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|```|>|\s*\|)/.test(lines[i]) && !LIST.test(lines[i])) buf.push(lines[i++]);
      if (!buf.length) buf.push(lines[i++]);
      out.push({ t: 'p', text: buf.join('\n'), line });
    }
  }
  return out;
}

export interface MdLinks {
  /** 相对链接（已解析成 docs/ 下的路径）→ 应用内地址；null 表示不在书目中，显示为普通文字。 */
  resolve(path: string): string | null;
}

function marked(text: string, terms: string[]): ReactNode {
  if (!terms.length) return text;
  const re = new RegExp(`(${terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  return text.split(re).map((s, i) => (i % 2 ? <mark key={i}>{s}</mark> : s));
}

/** 行内：`代码`、**粗体**、*斜体*、[文字](链接)。 */
function inline(text: string, base: string, links: MdLinks, terms: string[]): ReactNode {
  const out: ReactNode[] = [];
  const re = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)|(?<![*\w])\*([^*\s][^*]*)\*/g;
  let last = 0;
  let k = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) out.push(<Fragment key={k++}>{marked(text.slice(last, m.index), terms)}</Fragment>);
    if (m[1] !== undefined) out.push(<code key={k++}>{marked(m[1], terms)}</code>);
    else if (m[2] !== undefined) out.push(<b key={k++}>{inline(m[2], base, links, terms)}</b>);
    else if (m[3] !== undefined) {
      const href = m[4];
      const ext = /^https?:\/\//.test(href);
      const target = ext ? href : links.resolve(resolvePath(base, href.split('#')[0]));
      out.push(target ? <a key={k++} href={target} {...(ext ? { target: '_blank', rel: 'noreferrer noopener' } : {})}>{marked(m[3], terms)}</a> : <span key={k++} className="dj-deadlink">{marked(m[3], terms)}</span>);
    } else out.push(<em key={k++}>{marked(m[5], terms)}</em>);
    last = re.lastIndex;
  }
  if (last < text.length) out.push(<Fragment key={k++}>{marked(text.slice(last), terms)}</Fragment>);
  return out;
}

/** base 为当前文件路径（相对 docs/）。 */
export function resolvePath(base: string, href: string): string {
  const parts = base.split('/').slice(0, -1);
  for (const seg of decodeURIComponent(href).split('/')) {
    if (seg === '..') parts.pop();
    else if (seg && seg !== '.') parts.push(seg);
  }
  return parts.join('/');
}

const PAGE_BLOCKS = 250;
const TABLE_ROWS = 200;

/** 长表先显示前 200 行，点「展开全部」再显示其余（手机上也不卡）。 */
function Table({ head, rows, il, line, hit }: { head: string[]; rows: string[][]; il: (t: string) => ReactNode; line: number; hit: boolean }) {
  const [all, setAll] = useState(hit);
  const shown = all ? rows : rows.slice(0, TABLE_ROWS);
  return (
    <div className="dj-table" data-line={line}>
      <table>
        <thead><tr>{head.map((c, j) => <th key={j}>{il(c)}</th>)}</tr></thead>
        <tbody>{shown.map((r, j) => <tr key={j}>{r.map((c, n) => <td key={n}>{il(c)}</td>)}</tr>)}</tbody>
      </table>
      {rows.length > shown.length && (
        <button type="button" className="dj-more-rows" onClick={() => setAll(true)}>展开全部 {rows.length} 行</button>
      )}
    </div>
  );
}

/** 标题的可读文字（与书目里的目录同一算法，用来按章节名跳转）。 */
const headText = (s: string) => s.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*`_]/g, '').trim();
interface Head { i: number; level: number; text: string }

/** 本篇目录：桌面（≥1024）在正文右侧常驻；手机、平板用右下角「目录」按钮拉出。另有「回到顶部」。 */
function Toc({ heads, jump }: { heads: Head[]; jump: (i: number) => void }) {
  const [open, setOpen] = useState(false);
  const [far, setFar] = useState(false);
  useEffect(() => {
    const on = () => setFar(window.scrollY > 900);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const list = (
    <ol>
      {heads.map((h) => (
        <li key={h.i} className={h.level > 2 ? 'is-sub' : undefined}>
          <button type="button" onClick={() => { setOpen(false); jump(h.i); }}>{h.text}</button>
        </li>
      ))}
    </ol>
  );
  return (
    <>
      {heads.length > 1 && <nav className="dj-toc" aria-label="本篇目录"><b>本篇目录</b>{list}</nav>}
      <div className="dj-fab">
        {heads.length > 1 && <button type="button" className="dj-fab-toc" aria-expanded={open} onClick={() => setOpen(!open)}>目录</button>}
        {far && <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>回到顶部</button>}
      </div>
      {open && (
        <>
          <div className="dj-toc-mask" onClick={() => setOpen(false)} />
          <div className="dj-toc-sheet" role="dialog" aria-label="本篇目录">
            <header><b>本篇目录</b><button type="button" onClick={() => setOpen(false)}>收起</button></header>
            {list}
          </div>
        </>
      )}
    </>
  );
}

export function Markdown({ src, path, links, terms = [], line, section, toc }: { src: string; path: string; links: MdLinks; terms?: string[]; line?: number | null; section?: string | null; toc?: boolean }) {
  const blocks = useMemo(() => parseMarkdown(src), [src]);
  const heads = useMemo(() => blocks.flatMap((b, i): Head[] => (b.t === 'h' && b.level <= 3 ? [{ i, level: b.level, text: headText(b.text) }] : [])), [blocks]);
  // 长篇分段显示；要跳到的那一行（或那一节）所在的块一定先显示出来
  const secAt = section ? heads.find((h) => h.text === section)?.i ?? -1 : -1;
  const need = Math.max(line ? blocks.findIndex((b, i) => b.line <= line && (blocks[i + 1]?.line ?? Infinity) > line) + 20 : 0, secAt + 20);
  const [limit, setLimit] = useState(Math.max(PAGE_BLOCKS, need));
  const [goto, setGoto] = useState<number | null>(secAt >= 0 ? secAt : null);
  const jump = (i: number) => {
    if (i + 20 > limit) setLimit(i + PAGE_BLOCKS);
    setGoto(i);
  };
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (goto === null || !ref.current) return;
    ref.current.querySelector(`[data-line="${blocks[goto]?.line}"]`)?.scrollIntoView({ block: 'start' });
    setGoto(null);
  }, [goto, limit, blocks]);
  useEffect(() => {
    if (!line || !ref.current) return;
    const els = [...ref.current.querySelectorAll<HTMLElement>('[data-line]')];
    const hit = els.filter((e) => Number(e.dataset.line) <= line).pop();
    if (hit) {
      hit.classList.add('dj-hit');
      hit.scrollIntoView({ block: 'center' });
    }
  }, [src, line]);
  const il = (t: string) => inline(t, path, links, terms);
  return (
    <div className={`dj-doc${toc && heads.length > 1 ? ' has-toc' : ''}`}>
      <div className="dj-md" ref={ref}>
        {blocks.slice(0, limit).map((b, i) => {
          const at = { 'data-line': b.line };
          switch (b.t) {
            case 'h': {
              const H = `h${Math.min(6, b.level + 1)}` as 'h2';
              return <H key={i} {...at}>{il(b.text)}</H>;
            }
            case 'p':
              return <p key={i} {...at}>{b.text.split('\n').map((s, j) => <Fragment key={j}>{j > 0 && <br />}{il(s)}</Fragment>)}</p>;
            case 'quote':
              return <blockquote key={i} {...at}>{b.text.split('\n').map((s, j) => <Fragment key={j}>{j > 0 && <br />}{il(s)}</Fragment>)}</blockquote>;
            case 'list': {
              const L = b.ordered ? 'ol' : 'ul';
              // 缩进的子项不编号
              return <L key={i} {...at}>{b.items.map((s, j) => (s.startsWith(SUB) ? <li key={j} className="dj-sub">{il(s.slice(1))}</li> : <li key={j}>{il(s)}</li>))}</L>;
            }
            case 'table':
              return <Table key={i} head={b.head} rows={b.rows} il={il} line={b.line} hit={!!line && b.line <= line && (blocks[i + 1]?.line ?? Infinity) > line} />;
            case 'code':
              return <pre key={i} {...at}><code>{marked(b.text, terms)}</code></pre>;
            default:
              return <hr key={i} {...at} />;
          }
        })}
        {blocks.length > limit && (
          <button type="button" className="pro-back dj-more-blocks" onClick={() => setLimit(limit + PAGE_BLOCKS)}>
            继续显示（还有 {blocks.length - limit} 段）
          </button>
        )}
      </div>
      {toc && <Toc heads={heads} jump={jump} />}
    </div>
  );
}
