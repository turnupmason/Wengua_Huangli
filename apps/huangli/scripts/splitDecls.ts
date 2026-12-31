import ts from 'typescript';
import { existsSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';
import type { Plugin } from 'vite';

/**
 * 打包时把 src 里一个文件的每个顶层声明各当一个小模块，谁要哪个就直接引哪个：首屏只带真正用得到的那几个函数，不为一个小函数背上整个大文件。源码不用跟着拆。
 * 只动正式构建；开发服务器和测试照原文件跑。顶层有别的语句（登记、监听、样式）的文件不拆，只把它引的换成直接引。
 *
 * 次序：常量在加载时就算，它（隔着函数）用到的同文件声明都要先算好。所以每个小模块把间接用到的也照原文件的先后引一遍。
 * 改写同一个 let 的几个声明必须在一处，合成一个小模块。
 */
const MARK = '?decl=';
interface Unit { names: string[]; at: number; uses: Set<string>; text: string }
interface File { path: string; src: string; sf: ts.SourceFile; units: Unit[]; of: Map<string, Unit>; /** 引进来的名字 → [哪个文件写法, 在那边叫什么] */ from: Map<string, [string, string]>; outs: Map<string, { spec?: string; name: string }>; stars: string[] }

const idOf = (f: File, u: Unit) => `${f.path}${MARK}${u.names[0]}`;
const files = new Map<string, File | null>();
/** 相对写法找到真文件；不是 src 里的 ts 文件给空。 */
function locate(from: string, spec: string): string | null {
  if (!spec.startsWith('.')) return null;
  const p = posix.join(posix.dirname(from), spec);
  return [p, `${p}.ts`, `${p}.tsx`, `${p}/index.ts`].find((x) => /\.tsx?$/.test(x) && existsSync(x)) ?? null;
}
function read(path: string): File {
  const had = files.get(path);
  if (had) return had;
  const src = readFileSync(path, 'utf8'), sf = ts.createSourceFile(path, src, ts.ScriptTarget.Latest, true, path.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const f: File = { path, src, sf, units: [], of: new Map(), from: new Map(), outs: new Map(), stars: [] };
  files.set(path, f);
  const decls: { names: string[]; node: ts.Statement; lets: boolean }[] = [];
  let whole = false;
  for (const s of sf.statements) {
    const out = ts.canHaveModifiers(s) && !!s.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
    if (ts.isImportDeclaration(s)) {
      const c = s.importClause, spec = (s.moduleSpecifier as ts.StringLiteral).text;
      if (!c) whole = true;
      else if (!c.isTypeOnly) {
        if (c.name) f.from.set(c.name.text, [spec, 'default']);
        if (c.namedBindings && ts.isNamespaceImport(c.namedBindings)) f.from.set(c.namedBindings.name.text, [spec, '*']);
        else if (c.namedBindings) for (const e of (c.namedBindings as ts.NamedImports).elements) if (!e.isTypeOnly) f.from.set(e.name.text, [spec, (e.propertyName ?? e.name).text]);
      }
    } else if (ts.isInterfaceDeclaration(s) || ts.isTypeAliasDeclaration(s)) continue;
    else if (ts.isExportDeclaration(s)) {
      if (s.isTypeOnly) continue;
      const spec = s.moduleSpecifier && (s.moduleSpecifier as ts.StringLiteral).text;
      if (!s.exportClause) f.stars.push(spec!);
      else if (ts.isNamedExports(s.exportClause)) for (const e of s.exportClause.elements) { if (!e.isTypeOnly) f.outs.set(e.name.text, { spec, name: (e.propertyName ?? e.name).text }); }
      else whole = true;
    } else if ((ts.isClassDeclaration(s) || (ts.isFunctionDeclaration(s) && s.body)) && s.name && !s.modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword)) {
      decls.push({ names: [s.name.text], node: s, lets: false });
      if (out) f.outs.set(s.name.text, { name: s.name.text });
    } else if (ts.isVariableStatement(s)) {
      const ns = s.declarationList.declarations.map((d) => (ts.isIdentifier(d.name) ? d.name.text : ''));
      if (ns.some((n) => !n)) whole = true;
      decls.push({ names: ns, node: s, lets: !(s.declarationList.flags & ts.NodeFlags.Const) });
      if (out) ns.forEach((n) => f.outs.set(n, { name: n }));
    } else whole = true;
  }
  if (whole || decls.length < 2) return f;
  const own = new Map(decls.flatMap((d, i) => d.names.map((n) => [n, i] as const)));
  const boss = decls.map((_, i) => i), top = (i: number): number => (boss[i] === i ? i : top(boss[i]));
  const uses = decls.map((d, i) => {
    const seen = names(d.node);
    for (const n of seen) { const at = own.get(n); if (at !== undefined && decls[at].lets) boss[top(i)] = top(at); }
    return seen;
  });
  decls.forEach((d, i) => {
    let u = f.units.find((x) => x.at === top(i));
    if (!u) f.units.push(u = { names: [], at: top(i), uses: new Set(), text: '' });
    u.names.push(...d.names);
    u.text += `${d.node.getText().replace(/^export /, '')}\n`;
    uses[i].forEach((n) => u.uses.add(n));
    d.names.forEach((n) => f.of.set(n, u));
  });
  return f;
}
function names(node: ts.Node): Set<string> {
  const seen = new Set<string>();
  const visit = (n: ts.Node) => {
    if (ts.isIdentifier(n) && !(ts.isPropertyAccessExpression(n.parent) && n.parent.name === n) && !(ts.isPropertyAssignment(n.parent) && n.parent.name === n)) seen.add(n.text);
    ts.forEachChild(n, visit);
  };
  visit(node);
  return seen;
}
/** 从 from 引 spec 里的 name，真身在哪个小模块、在那边叫什么。 */
function real(from: string, spec: string, name: string, depth = 0): [string, string] | null {
  const path = locate(from, spec);
  if (!path || name === '*' || depth > 9) return null;
  const f = read(path), out = f.outs.get(name);
  if (!out) { for (const s of f.stars) { const r = real(path, s, name, depth + 1); if (r) return r; } return null; }
  if (out.spec) return real(path, out.spec, out.name, depth + 1) ?? [path, name];
  const u = f.of.get(out.name);
  if (u) return [idOf(f, u), out.name];
  const via = f.from.get(out.name);
  return via ? real(path, via[0], via[1], depth + 1) ?? [path, name] : [path, name];
}
const line = (from: string, local: string, [spec, name]: [string, string]) => {
  if (name === '*') return `import * as ${local} from '${spec}';`;
  const [to, n] = real(from, spec, name) ?? [spec, name];
  return `import { ${n === local ? n : `${n} as ${local}`} } from '${to}';`;
};
function unitCode(f: File, u: Unit): string {
  const all = new Set<Unit>(), go = (x: Unit) => x.uses.forEach((n) => { const y = f.of.get(n); if (y && y !== u && !all.has(y)) { all.add(y); go(y); } });
  go(u);
  const far = [...f.from].filter(([n]) => u.uses.has(n)).map(([n, w]) => line(f.path, n, w));
  const near = [...all].sort((a, b) => a.at - b.at).map((y) => { const ns = y.names.filter((n) => u.uses.has(n)); return `import ${ns.length ? `{ ${ns.join(', ')} } from ` : ''}'${idOf(f, y)}';`; });
  return `${far.join('\n')}\n${near.join('\n')}\n${u.text}\nexport { ${u.names.join(', ')} };\n`;
}
/** 不拆的文件：引别人的换成直接引；拆了的：留一份转口（按需加载整个文件的、`import *` 的用）。 */
function fileCode(f: File): string {
  const split = f.units.length > 0;
  let out = '';
  for (const s of f.sf.statements) {
    if (ts.isImportDeclaration(s) && s.importClause && !s.importClause.isTypeOnly) {
      if (split) continue;
      const c = s.importClause, spec = (s.moduleSpecifier as ts.StringLiteral).text;
      const ns = [...(c.name ? [c.name.text] : []), ...(!c.namedBindings ? [] : ts.isNamespaceImport(c.namedBindings) ? [c.namedBindings.name.text] : c.namedBindings.elements.filter((e) => !e.isTypeOnly).map((e) => e.name.text))];
      out += ns.map((n) => line(f.path, n, f.from.get(n) ?? [spec, n])).join(' ');
      out += '\n';
    } else if (!split && ts.isExportDeclaration(s) && !s.isTypeOnly && s.moduleSpecifier && s.exportClause && ts.isNamedExports(s.exportClause)) {
      const spec = (s.moduleSpecifier as ts.StringLiteral).text;
      for (const e of s.exportClause.elements) if (!e.isTypeOnly) { const n = (e.propertyName ?? e.name).text, [to, name] = real(f.path, spec, n) ?? [spec, n]; out += `export { ${name} as ${e.name.text} } from '${to}';\n`; }
    } else if (!split) out += `${s.getFullText()}\n`;
  }
  if (!split) return out;
  for (const [n, o] of f.outs) {
    const u = !o.spec && f.of.get(o.name), via = !o.spec && !u ? f.from.get(o.name) : undefined;
    const [to, name] = u ? [idOf(f, u), o.name] : real(f.path, o.spec ?? via![0], o.spec ? o.name : via![1]) ?? [o.spec ?? via![0], o.spec ? o.name : via![1]];
    out += `export { ${name} as ${n} } from '${to}';\n`;
  }
  return out + f.stars.map((s) => `export * from '${s}';\n`).join('');
}

export function splitDecls(root: string): Plugin {
  const base = `${root.replace(/\\/g, '/').replace(/\/$/, '')}/src/`;
  return {
    name: 'huangli-split-decls',
    apply: 'build',
    enforce: 'pre',
    buildStart() { files.clear(); },
    resolveId(source, from) {
      if (source.includes(MARK)) return { id: source, moduleSideEffects: false };
      // 小模块里引别的文件，照原文件的位置找
      return from?.includes(MARK) ? this.resolve(source, from.split(MARK)[0], { skipSelf: true }) : null;
    },
    load(id) {
      const [path, name] = id.split(MARK);
      if (!path.startsWith(base) || !/\.tsx?$/.test(path)) return null;
      const f = read(path);
      return name ? { code: unitCode(f, f.of.get(name)!), moduleSideEffects: false } : { code: fileCode(f), ...(f.units.length ? { moduleSideEffects: false } : {}) };
    },
  };
}
