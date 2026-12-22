/** 页面文字里不出现程序注释：JSX 里写在大括号外面的注释会原样印到页面上（2026-12-22：「哪年哪月动工」印过一段）。 */
import { readFileSync, readdirSync } from 'node:fs';
import ts from 'typescript';
import { expect, it } from 'vitest';

it('JSX 文字里没有注释', () => {
  const bad: string[] = [];
  for (const f of readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((x) => x.endsWith('.tsx'))) {
    const s = ts.createSourceFile(f, readFileSync(`src/${f}`, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const walk = (n: ts.Node) => {
      if (ts.isJsxText(n) && /\/\*|\*\/|^\s*\/\/ /.test(n.text)) bad.push(`${f}:${s.getLineAndCharacterOfPosition(n.pos).line + 1} ${n.text.trim().slice(0, 40)}`);
      ts.forEachChild(n, walk);
    };
    walk(s);
  }
  expect(bad).toEqual([]);
});
