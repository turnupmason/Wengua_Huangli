import { HUANGLI_PRODUCTS, PRICE_LINE } from '../src/domain/products';

it('只有包月与包年，与问卦定价一致', () => {
  expect(HUANGLI_PRODUCTS.map((p) => p.id)).toEqual(['huangli.member.monthly', 'huangli.member.yearly']);
  expect(PRICE_LINE).toContain('US$5.99 / 月'); // 写明美元（第三轮 D-06）
  expect(PRICE_LINE).toContain('$29.99 / 年');
});

it('锁与开通页：年度在前、写折合每月，试用说清不用绑卡与自动续费', async () => {
  const { PRICE_SHORT, TRIAL_NOTE } = await import('../src/domain/products');
  expect(PRICE_SHORT.indexOf('$29.99')).toBeLessThan(PRICE_SHORT.indexOf('$5.99'));
  expect(PRICE_SHORT).toContain('折合每月约 US$2.50');
  expect(TRIAL_NOTE).toContain('不用绑卡');
  expect(TRIAL_NOTE).toContain('自动续费');
});
