import { expect, it } from 'vitest';
import { plainXz } from '../src/domain/plain';
// 2027-01-01 逐句过时查出：整年的尾句换了说法，坟地那份的替换没跟上，坐乾的坟写成了「在这处房子动土……搬进去住」
it('坟地逢年克山家，整年的、只到冬至的都说坟地，不说房子', () => {
  for (const s of ['房子坐向（乾山）今年逢年克山家（乾，水，到冬至前一天）', '房子坐向（子山）今年逢年克山家']) {
    expect(plainXz(s, false, true)).toMatch(/坟地安葬、修坟的事都降一等/);
    expect(plainXz(s, false, true)).not.toMatch(/房子|搬进去|开业/);
  }
});
