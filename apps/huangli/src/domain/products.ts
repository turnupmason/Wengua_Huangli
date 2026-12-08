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

// ---------------------------------------------------------------- 「约合」本地货币参考价（第三轮 D-05，D-0020）

/**
 * 网页开通卡价格旁的「约合」参考价：按浏览器地区挑币种，用下面写死的汇率表换算，不接网络汇率接口。
 * 实际按美元扣款，银行或卡组织按当天汇率换算，所以页面写明「以实际扣款为准」。每年核一次，改表要连 FX_DATE 一起改。
 * 汇率（1 美元约合）：人民币、港币、新币、马币、澳门币按中国外汇交易中心 2026-12-04 人民币汇率中间价折算
 * （100 美元 670.5 元；100 港元 85.596 元；100 新元 516.25 元；100 元 62.342 林吉特；100 元 120.39 澳门元）；
 * 新台币没有查到 12 月的数，暂按 2026 年 1 月台北外汇市场收盘约 31.6 元，待核。
 */
export const FX_DATE = '2026-12-04';
const FX: Record<string, { name: string; sign: string; rate: number }> = {
  CN: { name: '人民币', sign: '¥', rate: 6.705 },
  HK: { name: '港币', sign: 'HK$', rate: 7.833 },
  MO: { name: '澳门币', sign: 'MOP$', rate: 8.072 },
  TW: { name: '新台币', sign: 'NT$', rate: 31.6 },
  SG: { name: '新币', sign: 'S$', rate: 1.299 },
  MY: { name: '马币', sign: 'RM', rate: 4.18 },
};
/** 浏览器语言里第一个认得出地区的（zh-Hant 算台湾、zh 算大陆）；认不出给 null。 */
export function fxRegion(langs: readonly string[]): string | null {
  for (const t of langs) {
    try {
      const r = new Intl.Locale(t).maximize().region;
      if (r && FX[r]) return r;
    } catch {
      /* 认不出的语言标签跳过 */
    }
  }
  return null;
}
/** 「US$29.99 / 年」→「约合人民币 ¥201 / 年」；不是美元价、或地区不在表里给 null。 */
export function approxLocal(price: string, region: string | null): string | null {
  const m = /^US\$(\d+(?:\.\d+)?)(.*)$/.exec(price);
  const fx = region ? FX[region] : undefined;
  if (!m || !fx) return null;
  return `约合${fx.name} ${fx.sign}${Math.round(Number(m[1]) * fx.rate)}${m[2]}`;
}
export const APPROX_NOTE = `「约合」按 ${FX_DATE.slice(0, 4)} 年 ${Number(FX_DATE.slice(5, 7))} 月的汇率估算，只作参考；实际按美元扣款，以银行或卡组织的实际扣款为准。`;
