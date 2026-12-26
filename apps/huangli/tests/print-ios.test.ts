import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('iPhone 打印：整页缩四分之三、页边跟着写，在看不见的框里量高矮时不缩', () => {
  const css = readFileSync('src/app.css', 'utf8'), fit = readFileSync('src/ui/printFit.ts', 'utf8');
  const ios = css.slice(css.indexOf('/* iPhone、iPad 打印'));
  expect(ios).toMatch(/^[^@]*@supports \(-webkit-touch-callout: none\) \{\s*@page \{ margin: 9mm; \}\s*@page hedui \{ margin: 9mm; \}\s*@media print \{ html \{ zoom: \.75; \} \}/);
  expect(fit).toContain("d.documentElement.style.zoom = '1'");
});
