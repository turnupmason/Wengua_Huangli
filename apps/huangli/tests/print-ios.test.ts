import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('iPhone 打印：单子排得比纸宽，整页等比缩到一张；在看不见的框里量高矮时不撑宽', () => {
  const css = readFileSync('src/app.css', 'utf8'), fit = readFileSync('src/ui/printFit.ts', 'utf8');
  expect(css).toMatch(/@supports \(-webkit-touch-callout: none\) \{\s*@media print \{ html:has\(\.print-sheet\) \{ min-width: 196mm; \} html:has\(\.ps-red\) \{ min-width: 225mm; \}/);
  expect(css).toMatch(/@media print and \(min-aspect-ratio: 76\/100\) \{ html:has\(\.print-sheet\) \{ min-width: 217mm; \} html:has\(\.ps-red\) \{ min-width: 236mm; \} \}\s*@media print and \(min-aspect-ratio: 80\/100\) \{ html:has\(\.ps-red\) \{ min-width: 246mm; \} \}/); // 美国信纸
  expect(fit).toContain("d.documentElement.style.minWidth = '0'");
});
