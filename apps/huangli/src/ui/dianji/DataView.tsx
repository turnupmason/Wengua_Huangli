/**
 * 机读数据表浏览：JSON（任意层级，可逐层展开）、JSONL、TSV 显示成表，带筛选；TXT／脚本原样显示。
 */
import { useMemo, useState, type ReactNode } from 'react';

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };
const isObj = (v: Json): v is { [k: string]: Json } => !!v && typeof v === 'object' && !Array.isArray(v);
const short = (v: Json) => {
  const s = typeof v === 'string' ? v : JSON.stringify(v);
  return s.length > 240 ? `${s.slice(0, 240)}…` : s;
};
const PAGE = 200;

interface Table { cols: string[]; rows: { key: string | null; cells: Json[] }[] }

/** 把一个 JSON 节点摊成表：对象数组 → 每项一行；值多为对象的对象 → 每键一行；其余 → 键／值两列。 */
function toTable(node: Json): Table {
  if (Array.isArray(node)) {
    if (node.length && node.every(isObj)) {
      const cols = [...new Set(node.flatMap((o) => Object.keys(o as object)))].slice(0, 40);
      return { cols, rows: node.map((o, i) => ({ key: String(i), cells: cols.map((c) => (o as Record<string, Json>)[c] ?? null) })) };
    }
    return { cols: ['值'], rows: node.map((v, i) => ({ key: String(i), cells: [v] })) };
  }
  if (isObj(node)) {
    const vals = Object.values(node);
    const objs = vals.filter(isObj);
    if (vals.length > 1 && objs.length === vals.length) {
      const cols = [...new Set(objs.flatMap((o) => Object.keys(o)))];
      if (cols.length <= 24) return { cols: ['键', ...cols], rows: Object.entries(node).map(([k, o]) => ({ key: k, cells: [k, ...cols.map((c) => (o as Record<string, Json>)[c] ?? null)] })) };
    }
    return { cols: ['键', '值'], rows: Object.entries(node).map(([k, v]) => ({ key: k, cells: [k, v] })) };
  }
  return { cols: ['值'], rows: [{ key: null, cells: [node] }] };
}

function parse(path: string, text: string): { json: Json } | { tsv: string[][] } | { raw: string } {
  try {
    if (path.endsWith('.json')) return { json: JSON.parse(text) as Json };
    if (path.endsWith('.jsonl')) return { json: text.split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l) as Json) };
  } catch {
    return { raw: text };
  }
  if (path.endsWith('.tsv')) return { tsv: text.replace(/\r/g, '').split('\n').filter((l) => l.length).map((l) => l.split('\t')) };
  return { raw: text };
}

export function DataView({ path, text, keys, onKeys }: { path: string; text: string; keys: string[]; onKeys: (k: string[]) => void }) {
  const parsed = useMemo(() => parse(path, text), [path, text]);
  const [q, setQ] = useState('');
  const [shown, setShown] = useState(PAGE);
  let table: Table | null = null;
  let node: Json = null;
  if ('json' in parsed) {
    node = parsed.json;
    for (const k of keys) node = isObj(node) || Array.isArray(node) ? ((node as Record<string, Json>)[k] ?? null) : null;
    table = toTable(node);
  } else if ('tsv' in parsed) {
    const [head, ...rows] = parsed.tsv;
    table = { cols: head, rows: rows.map((r, i) => ({ key: String(i), cells: r })) };
  }
  if (!table) return <pre className="dj-raw">{(parsed as { raw: string }).raw}</pre>;
  const low = q.trim().toLowerCase();
  const rows = low ? table.rows.filter((r) => r.cells.some((c) => short(c).toLowerCase().includes(low))) : table.rows;
  const t = table;
  const single = t.cols.length === 1 || (t.cols.length === 2 && t.cols[0] === '键' && t.cols[1] === '值');
  /** 对象或数组格子可再展开：单列／键值表展开该行，宽表展开该行该列。 */
  const cell = (r: Table['rows'][number], j: number): ReactNode => {
    const c = r.cells[j];
    if (c === null || typeof c !== 'object' || r.key === null || !('json' in parsed)) return short(c);
    const next = single ? [...keys, r.key] : [...keys, r.key, t.cols[j]];
    const n = Array.isArray(c) ? c.length : Object.keys(c).length;
    return (
      <button type="button" className="dj-drill" onClick={() => onKeys(next)} title={short(c)}>
        展开（{n} 项）
      </button>
    );
  };
  return (
    <div className="dj-data">
      {'json' in parsed && (
        <nav className="dj-crumbs" aria-label="数据层级">
          <button type="button" onClick={() => onKeys([])} aria-current={keys.length === 0 ? 'true' : undefined}>根</button>
          {keys.map((k, i) => (
            <span key={i}>
              ›<button type="button" onClick={() => onKeys(keys.slice(0, i + 1))} aria-current={i === keys.length - 1 ? 'true' : undefined}>{k}</button>
            </span>
          ))}
        </nav>
      )}
      <label className="dj-filter">
        <span>筛选</span>
        <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE); }} placeholder="任一格含这几个字" />
        <small>{rows.length} / {table.rows.length} 行</small>
      </label>
      <div className="dj-table">
        <table>
          <thead><tr>{table.cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>
            {rows.slice(0, shown).map((r, i) => (
              <tr key={`${r.key}:${i}`}>
                {r.cells.map((_, j) => <td key={j}>{cell(r, j)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > shown && (
        <button type="button" className="pro-back dj-more" onClick={() => setShown(shown + PAGE)}>
          再显示 {Math.min(PAGE, rows.length - shown)} 行
        </button>
      )}
    </div>
  );
}
