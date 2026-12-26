// @vitest-environment node
/** 典籍显示的最后一道（2026-12-25 视觉总监 20）：速记换成话，对应表照旧留箭头，行数不变。 */
import { expect, it } from 'vitest';
import { dianjiPlain } from '../src/domain/dianjiPlain';

const one = (s: string) => { const a = [s]; dianjiPlain(a); return a[0]; };
it('箭头、等号换成话；干支方位之间的照旧', () => {
  expect(one('- 子月→福寿延')).toBe('- 子月：福寿延');
  expect(one('- 论兄弟：纹人叉出 → 兄弟不吉')).toBe('- 论兄弟：纹人叉出，兄弟不吉');
  expect(one('地盘 年干＝父亲')).toBe('地盘的年干是父亲');
  expect(one('（→父早亡）')).toBe('（父早亡）');
  expect(one('- 子→亥')).toBe('- 子→亥');
  expect(one('按五虎遁一年寅→丑十二位')).toBe('按五虎遁一年寅→丑十二位');
  expect(one('- 天任（艮）→ 乾，带丙')).toBe('- 天任（艮）→ 乾，带丙');
  expect(one('| 天太歲 | 年→方 | 凶 |')).toBe('| 天太歲 | 按年查方位 | 凶 |');
  expect(one('51÷6=8 余 3')).toBe('51÷6=8 余 3');
});
it('编号、套话、整理的话去掉，一行还是一行', () => {
  const a = ['## 12. 岁德（始）', '> **白话说明**　这是什么：岁德是吉方。', '- **怎么查**：先找年干。', '查法：每行一条，横读各栏。', '```', '1 → 2', '```'];
  const n = a.length;
  dianjiPlain(a);
  expect(a).toHaveLength(n);
  expect(a).toEqual(['## 岁德', '> 这是什么：岁德是吉方。', '- **怎么查**：先找年干。', '', '```', '1 → 2', '```']);
  const b = ['### 2.4 归忌日', '用五句（见 2.4），看第 3 节。', '见第 9 节'];
  dianjiPlain(b);
  expect(b).toEqual(['### 归忌日', '用五句（见「归忌日」），看第 3 节。', '见第 9 节']); // 去掉了编号，指过去的地方改说名字
  expect(one('宫四（疑漏「乾」）')).toBe('宫四');
});

it('一一对应的、从哪到哪的箭头留着，换成逗号就分不清谁对谁', () => {
  const say = (l: string) => { const o = [l]; dianjiPlain(o); return o[0]; };
  expect(say('對照：笋尖→貪，方峯→巨，覆鐘→武。')).toBe('對照：笋尖→貪，方峯→巨，覆鐘→武。');
  expect(say('| 丁丑水 | 斗十五度 → 十三少度 |')).toBe('| 丁丑水 | 斗十五度 → 十三少度 |');
  expect(say('81. 日时干相生→头胎多为女。')).toBe('81. 日时干相生：头胎多为女。');
});
