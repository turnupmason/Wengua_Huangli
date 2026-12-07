/**
 * 知识稿的 Markdown 显示：标题、段落、列表、引用、表格、代码、分隔线；行内粗体、斜体、代码、链接。
 * 只生成 React 元素，不用 innerHTML（内容不当作 HTML 执行）。没有引入 Markdown 库：知识稿只用这几种写法。
 */
import { Fragment, useEffect, useRef, type ReactNode } from 'react';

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

export function Markdown({ src, path, links, terms = [], line }: { src: string; path: string; links: MdLinks; terms?: string[]; line?: number | null }) {
  const blocks = parseMarkdown(src);
  const ref = useRef<HTMLDivElement>(null);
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
    <div className="dj-md" ref={ref}>
      {blocks.map((b, i) => {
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
            return (
              <div className="dj-table" key={i} {...at}>
                <table>
                  <thead><tr>{b.head.map((c, j) => <th key={j}>{il(c)}</th>)}</tr></thead>
                  <tbody>{b.rows.map((r, j) => <tr key={j}>{r.map((c, n) => <td key={n}>{il(c)}</td>)}</tr>)}</tbody>
                </table>
              </div>
            );
          case 'code':
            return <pre key={i} {...at}><code>{marked(b.text, terms)}</code></pre>;
          default:
            return <hr key={i} {...at} />;
        }
      })}
    </div>
  );
}
