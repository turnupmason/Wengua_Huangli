/** 推算那几样原来写在一个 Tools.tsx 里，2026-12-25 各自分成一个文件；按原文核对的测试把它们接起来读。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export const toolsSrc = () => ['ToolRun', 'toolBase', 'tools/DreamTool', 'tools/BookEntries', 'tools/DayTool', 'tools/ZuoqiTool', 'tools/YearTool', 'tools/ZuoxiangTool', 'tools/nwList', 'tools/MenshuiTool', 'tools/dayWords', 'tools/zuoxiangWords']
  .map((f) => readFileSync(resolve(__dirname, `../src/ui/dianji/${f}${/Words$/.test(f) ? '.ts' : '.tsx'}`), 'utf8')).join('\n');
