/**
 * 问卦•黄历 会员商品（2026-12-06 创始人定：只有包月、包年，价格与问卦 · 梅花易数大致相同）。
 * 创始人 2026-12-07 改价（D-0017）：$5.99 / 月、$29.99 / 年，两种都先免费 3 天；再调只改这里与 site/huangli/index.html（App Store／RevenueCat 后台价格由创始人改）。
 * D-0009（2026-12-07）：黄历会员只开黄历——RevenueCat 权益 huangli_member，只挂这两个商品，放在黄历自己的 Offering；
 * 梅花易数会员（权益 member）也能用黄历。付款见 services/store.ts；会员资格由服务器判定（server/almanac.ts membershipOf）。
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
  { id: 'huangli.member.monthly', label: '月度会员', price: '$5.99 / 月', trialDays: 3 },
  { id: 'huangli.member.yearly', label: '年度会员', price: '$29.99 / 年', perMonth: '折合每月约 $2.50', trialDays: 3 },
];

/** 锁上的一句价格说明。 */
export const PRICE_LINE = `会员 ${HUANGLI_PRODUCTS.map((p) => p.price).join(' 或 ')}，前 3 天免费，随时可取消。`;
