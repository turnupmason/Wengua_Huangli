import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('iPhone 打印：单子排得比纸宽，整页等比缩到一张；在看不见的框里量高矮时不撑宽', () => {
  const css = readFileSync('src/ui/pro.css', 'utf8'), fit = readFileSync('src/ui/printFit.ts', 'utf8');
  expect(css).toMatch(/@supports \(-webkit-touch-callout: none\) \{\s*@media print \{ html:has\(\.print-sheet\) \{ min-width: 196mm; \} html:has\(\.ps-red\) \{ min-width: 225mm; \}/);
  expect(css).toContain('@media print { html:has(.is-letter .print-sheet) { min-width: 217mm; } html:has(.is-letter .ps-red) { min-width: 237mm; } }'); // 美国信纸
  expect(readFileSync('src/ui/pro.css', 'utf8')).toMatch(/@supports \(-webkit-touch-callout: none\) \{ @media print \{ \.pro-print \.print-sheet\.ps-client:not\(\.ps-long\) \{ display: inline-flex; width: 100%;/); // 一张的不分页，当中不空行
  expect(fit).toContain("d.documentElement.style.minWidth = '0'");
});
