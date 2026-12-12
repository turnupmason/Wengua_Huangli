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
    // 第六轮 F-59：只提醒的（注了不碍事的黑道日等）另起「留意」，不放在「✕ 不利」下
    expect(w.shown.map((g) => g.head)).toEqual(['✓ 有利', '✕ 不利', '· 留意']);
    expect(w.shown[0].items.map((x) => x.text)).toEqual(['一', '二']);
    expect(w.shown[1].items.map((x) => x.text)).toEqual(['甲', '乙']);
    expect(w.shown[2].items.map((x) => x.text)).toEqual(['丙']); // fix16 B3-21：「· 留意」标题下不再以「留意：」开头
    expect(w.rest.map((x) => `${x.mark}${x.text}`)).toEqual(['✓三']);
  });
  it('不能办的日子先列不利；空组不出标题', () => {
    const w = splitWhy([], cons, false);
    expect(w.shown.map((g) => g.head)).toEqual(['✕ 不利', '· 留意']);
    expect(w.rest).toHaveLength(0);
  });
});
