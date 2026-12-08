import { describe, expect, it } from 'vitest';
import { splitWhy } from '../src/ui/PickView';

describe('选日子详情的理由分组（第二轮试用 n4）', () => {
  const cons = [
    { mark: '✕', text: '甲' },
    { mark: '✕', text: '乙' },
    { mark: '·', text: '留意：丙', note: true },
  ];
  it('能办的日子先列有利，每组两条，其余收进展开全部，文字不改', () => {
    const w = splitWhy(['一', '二', '三'], cons, true);
    expect(w.shown.map((g) => g.head)).toEqual(['✓ 有利', '✕ 不利']);
    expect(w.shown[0].items.map((x) => x.text)).toEqual(['一', '二']);
    expect(w.shown[1].items.map((x) => x.text)).toEqual(['甲', '乙']);
    expect(w.rest.map((x) => `${x.mark}${x.text}`)).toEqual(['✓三', '·留意：丙']);
  });
  it('不能办的日子先列不利；空组不出标题', () => {
    const w = splitWhy([], cons, false);
    expect(w.shown.map((g) => g.head)).toEqual(['✕ 不利']);
    expect(w.rest).toHaveLength(1);
  });
});
