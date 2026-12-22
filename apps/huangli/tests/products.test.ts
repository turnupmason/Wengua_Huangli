import { HUANGLI_PRODUCTS, PRICE_LINE } from '../src/domain/products';

it('只有包月与包年，与问卦定价一致', () => {
  expect(HUANGLI_PRODUCTS.map((p) => p.id)).toEqual(['huangli.member.monthly', 'huangli.member.yearly']);
  expect(PRICE_LINE).toContain('5.99 美元 / 月'); // 写明美元（第三轮 D-06）；不写 US$（2026-12-16）
  expect(PRICE_LINE).toContain('29.99 美元 / 年');
});

it('锁与开通页：年度在前、写折合每月；试用只一次 7 天（D-0023）', async () => {
  const { PRICE_SHORT, TRIAL_NOTE } = await import('../src/domain/products');
  expect(PRICE_SHORT.indexOf('29.99 美元')).toBeLessThan(PRICE_SHORT.indexOf('5.99 美元'));
  expect(PRICE_SHORT).toContain('折合每月约 2.50 美元');
  expect(HUANGLI_PRODUCTS.map((p) => p.trialDays)).toEqual([7, 7]);
  expect(TRIAL_NOTE).toBe('符合条件的账号可先免费试用 7 天，每个账号限一次。要先填付款方式，第 8 天起扣款，在那之前取消不收钱。试用资格与首次扣款日以付款确认页为准。');
  expect(PRICE_LINE).toContain(TRIAL_NOTE);
  expect(PRICE_LINE).not.toMatch(/新账号|3 天/);
});
