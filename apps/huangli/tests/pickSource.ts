import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// 按源码核对选日文案和规则时，范围包含月历及按需加载的当日详情和全年列表。
export const pickSource = ['PickView', 'PickMore', 'SnapCard', 'DayDetail', 'YearResults']
  .map(name => readFileSync(resolve(__dirname, '../src/ui', name + '.tsx'), 'utf8'))
  .join('\n');
