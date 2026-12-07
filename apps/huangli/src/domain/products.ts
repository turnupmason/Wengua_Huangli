/**
 * 问卦•黄历 会员商品（2026-12-06 创始人定：只有包月、包年，价格与问卦 · 梅花易数大致相同）。
 * 数字照搬问卦现行定价（$14.99 / 月、$69.99 / 年，两种都先免费 3 天），确认后若微调只改这里与 site/huangli/index.html。
 * 创始人 2026-12-06：「问卦」是品牌，黄历与问卦 · 梅花易数同一个账号、同一份会员——商品就是问卦的
 * wengua.member.monthly／yearly（同一 RevenueCat 项目、权益 'member'），不另建 huangli.* 商品（D-0007 补记）。
 * 付款见 services/store.ts；会员资格由服务器判定（docs/decisions/0005-entitlement.md）。
 */
export type HuangliProductId = 'wengua.member.monthly' | 'wengua.member.yearly';

export interface HuangliProduct {
  id: HuangliProductId;
  label: string;
  /** App Store 本地化价格读到之前显示（美区，美元）。 */
  price: string;
  perMonth?: string;
  trialDays: number;
}

export const HUANGLI_PRODUCTS: HuangliProduct[] = [
  { id: 'wengua.member.monthly', label: '月度会员', price: '$14.99 / 月', trialDays: 3 },
  { id: 'wengua.member.yearly', label: '年度会员', price: '$69.99 / 年', perMonth: '折合每月约 $5.83', trialDays: 3 },
];

/** 锁上的一句价格说明。 */
export const PRICE_LINE = `会员 ${HUANGLI_PRODUCTS.map((p) => p.price).join(' 或 ')}，前 3 天免费，随时可取消。问卦 · 梅花易数的会员同样可用。`;
