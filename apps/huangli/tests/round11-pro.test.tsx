/** 第十轮第五节余项：日课单的门朝向先点八个方向；排了安灶的，单子上印那一年灶口朝哪边。资料虚构。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { anzao } from '../src/domain/anzao';
import { isYang } from '../src/domain/ganzhi';
import { yearGzOf } from '../src/domain/pro';
import { EIGHT } from '../src/ui/JiaCard';

it('灶口朝向和推算「安灶方位」同一个答案', () => {
  for (const y of [2026, 2027, 2028, 2029]) expect(isYang(yearGzOf(`${y}-06-01`)[1]), String(y)).toBe(anzao('子', y, '').yang);
  // 立春前还算上一年：2027-01 仍是丙午年
  expect(yearGzOf('2027-01-10')).toBe('丙午');
});
it('日课单用「我家」同一组八个方向，24 个细分收起', () => {
  const s = readFileSync(resolve(__dirname, '../src/ui/ProView.tsx'), 'utf8');
  expect(s).toContain('EIGHT.map(([d, s])');
  expect(s).toContain('更细：24 个方向');
  expect(EIGHT).toHaveLength(8);
});
