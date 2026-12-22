import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { expect, it } from 'vitest';

// 第十轮 p22-1：JSX 里的 /* 备注 */ 没包花括号，会原样印给用户
const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.tsx') ? [path.join(d, e.name)] : []));
it('页面文字里没有漏出来的代码备注', () => {
  const bad: string[] = [];
  for (const f of walk(path.resolve(__dirname, '../src'))) {
    const s = ts.createSourceFile(f, readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const visit = (n: ts.Node): void => {
      if (ts.isJsxText(n) && /\/\*|\*\/|\/\/ /.test(n.text)) bad.push(`${path.basename(f)}:${s.getLineAndCharacterOfPosition(n.getStart()).line + 1} ${n.text.trim().slice(0, 60)}`);
      ts.forEachChild(n, visit);
    };
    visit(s);
  }
  expect(bad).toEqual([]);
});
