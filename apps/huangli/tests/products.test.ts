import { HUANGLI_PRODUCTS, PRICE_LINE } from '../src/domain/products';

it('只有包月与包年，与问卦定价一致', () => {
  expect(HUANGLI_PRODUCTS.map((p) => p.id)).toEqual(['huangli.member.monthly', 'huangli.member.yearly']);
  expect(PRICE_LINE).toContain('$5.99 / 月');
  expect(PRICE_LINE).toContain('$29.99 / 年');
});
