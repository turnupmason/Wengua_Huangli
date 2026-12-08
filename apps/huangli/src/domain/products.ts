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
  { id: 'huangli.member.monthly', label: '月度会员', price: 'US$5.99 / 月', trialDays: 3 },
  { id: 'huangli.member.yearly', label: '年度会员', price: 'US$29.99 / 年', perMonth: '折合每月约 US$2.50', trialDays: 3 },
];

const YEARLY = HUANGLI_PRODUCTS[1];
const MONTHLY = HUANGLI_PRODUCTS[0];
/** 价格一句，年度在前（试用报告 L：年度先看到、写明折合每月）。 */
export const PRICE_SHORT = `${YEARLY.price}（${YEARLY.perMonth}）或 ${MONTHLY.price}`;
/**
 * 两种「3 天」是两回事（试用报告 L：读者以为一共 6 天、要不要绑卡、会不会自动扣钱）：
 * 新账号体验按注册时间算（server/almanac.ts wenguaOf），不用付款方式；订阅的免费试用在付款渠道设，过后自动续费（services/store.ts）。
 */
export const TRIAL_NOTE = `新账号登录后自带 3 天会员：不用绑卡，到期自动结束，不扣钱。之后想继续用再订阅；订阅的前 ${YEARLY.trialDays} 天也免费，期间取消不扣款，不取消就按月或按年自动续费。`;
/** 锁上的一句价格说明。 */
export const PRICE_LINE = `会员 ${PRICE_SHORT}；新账号登录先送 3 天会员，不用绑卡。`;
