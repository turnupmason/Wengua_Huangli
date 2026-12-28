/**
 * 把界面源码里每颗按钮（button、summary、带 btn 类的链接）上的字拉成一张表：字、几处、在哪。
 * node scripts/button-names.cjs > ../../docs/ui/按钮叫法-全表.tsv
 * 只取写死在源码里的中文；条件两边都列；运行时拼出来的名字写作「…」。
 */
const ts = require('typescript'), fs = require('fs'), path = require('path');
const rows = new Map(), walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.tsx$/.test(e.name) ? [path.join(d, e.name)] : []));
for (const f of walk('src/ui')) {
  const sf = ts.createSourceFile(f, fs.readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  /** 一段 JSX 能露出来的几种字。条件两边分开，别的接在一起。 */
  const says = (n) => {
    const join = (ns) => ns.map(says).reduce((a, b) => (b.length ? a.flatMap((x) => b.map((y) => x + y)).slice(0, 12) : a), ['']);
    if (ts.isJsxText(n)) return [n.text.replace(/\s+/g, ' ').trim()];
    if (ts.isStringLiteralLike(n)) return [n.text];
    if (ts.isTemplateExpression(n)) return [n.head.text + n.templateSpans.map((s) => '…' + s.literal.text).join('')];
    if (ts.isJsxExpression(n)) return n.expression ? says(n.expression) : [''];
    if (ts.isParenthesizedExpression(n)) return says(n.expression);
    if (ts.isConditionalExpression(n)) return [...says(n.whenTrue), ...says(n.whenFalse)];
    if (ts.isBinaryExpression(n)) return n.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken ? ['', ...says(n.right)] : [...says(n.left), ...says(n.right)];
    if (ts.isCallExpression(n)) return n.arguments.length ? says(n.arguments[0]) : ['…'];
    if (ts.isArrayLiteralExpression(n)) return join([...n.elements]);
    if (ts.isJsxElement(n)) return /aria-hidden|className="sr"/.test(n.openingElement.getText()) ? [''] : join([...n.children]);
    if (ts.isJsxFragment(n)) return join([...n.children]);
    return ts.isIdentifier(n) || ts.isPropertyAccessExpression(n) ? ['…'] : [''];
  };
  const visit = (n) => {
    if (ts.isJsxElement(n)) {
      const tag = n.openingElement.tagName.getText(), at = n.openingElement.getText();
      if (tag === 'button' || tag === 'summary' || (tag === 'a' && /btn|className="[^"]*(?:main|go)\b/.test(at))) for (const s of new Set(says(n))) {
        const t = s.replace(/[ ›⌄✓\u200b\u2060]+/g, ' ').trim(); if (!/[\u4e00-\u9fff]/.test(t)) continue;
        const k = `${t}\t${tag}`; rows.set(k, [...(rows.get(k) ?? []), `${path.basename(f)}:${sf.getLineAndCharacterOfPosition(n.getStart()).line + 1}`]);
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
}
console.log('字\t哪种\t几处\t在哪');
for (const [k, v] of [...rows].sort(([a], [b]) => a.localeCompare(b, 'zh'))) console.log(`${k}\t${v.length}\t${v.join(' ')}`);
