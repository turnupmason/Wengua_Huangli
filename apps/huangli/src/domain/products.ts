/**
 * 问卦•黄历 会员商品（2026-12-06 创始人定：只有包月、包年，价格与问卦 · 梅花易数大致相同）。
 * 数字照搬问卦现行定价（$14.99 / 月、$69.99 / 年，两种都先免费 3 天），确认后若微调只改这里与 site/huangli/index.html。
 * 商品尚未在 App Store Connect / RevenueCat 建立（docs/RELEASE.md R9）；这里只用于显示。
 * 老问卦会员：过渡期黄历会员功能继续按问卦会员资格开放（docs/decisions/0005-entitlement.md）。
 */
export type HuangliProductId = 'huangli.member.monthly' | 'huangli.member.yearly';

export interface HuangliProduct {
  id: HuangliProductId;
  label: string;
  /** App Store 本地化价格读到之前显示（美区，美元）。 */
  price: string;
  perMonth?: string;
  trialDays: number;
}

export const HUANGLI_PRODUCTS: HuangliProduct[] = [
  { id: 'huangli.member.monthly', label: '月度会员', price: '$14.99 / 月', trialDays: 3 },
  { id: 'huangli.member.yearly', label: '年度会员', price: '$69.99 / 年', perMonth: '折合每月约 $5.83', trialDays: 3 },
];

/** 锁上的一句价格说明。 */
export const PRICE_LINE = `会员 ${HUANGLI_PRODUCTS.map((p) => p.price).join(' 或 ')}，前 3 天免费，随时可取消。问卦 · 梅花易数的会员同样可用。`;
