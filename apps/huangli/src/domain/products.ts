/**
 * 问卦•黄历 会员商品（2026-12-06 创始人定：只有包月、包年，价格与问卦•梅花易数大致相同）。
 * 创始人 2026-12-07 改价（D-0017）：$5.99 / 月、$29.99 / 年；再调只改这里与 site/huangli/index.html（App Store／RevenueCat 后台价格由创始人改）。
 * D-0023（创始人 2026-12-09）：试用只有一次——订阅月付或年付先免费试用 7 天，7 天后开始扣款，每个账号一次；不再有「新账号登录送 3 天」。
 * 7 天试用在 App Store Connect（首次优惠）、RevenueCat、Stripe 后台设。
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
  { id: 'huangli.member.monthly', label: '月度会员', price: '5.99 美元 / 月', trialDays: 7 },
  { id: 'huangli.member.yearly', label: '年度会员', price: '29.99 美元 / 年', perMonth: '折合每月约 2.50 美元', trialDays: 7 },
];

const YEARLY = HUANGLI_PRODUCTS[1];
const MONTHLY = HUANGLI_PRODUCTS[0];
/** 价格一句，年度在前（试用报告 L：年度先看到、写明折合每月）。 */
export const PRICE_SHORT = `${YEARLY.price}（${YEARLY.perMonth}）或 ${MONTHLY.price}`;
/** 试用一句，App 开通卡、锁卡、官网、条款同一说法（D-0023）。 */
// 第十一轮 r34-1、D-0039：照实写要先填付款方式、哪天起扣（RevenueCat 网页付款与 App Store 都要先填；到期前不另发邮件提醒 7 天的试用）
export const TRIAL_NOTE = `符合条件的账号可先免费试用 ${YEARLY.trialDays} 天，每个账号限一次。要先填付款方式，第 ${YEARLY.trialDays + 1} 天起扣款，在那之前取消不收钱。试用资格与首次扣款日以付款确认页为准。`;
/** 在哪取消苹果的订阅，App 里各处同一个叫法。 */
export const APPLE_SUBS = 'iPhone「设置」里苹果账户的「订阅」';
/** App 里（苹果内购）的试用一句（D-0047 第 80 条）：苹果在到期前 24 小时内就扣下一期，照它的规矩写「至少提前 24 小时」和在哪取消。网页版一个字不动，还是 TRIAL_NOTE。 */
export const TRIAL_NOTE_APP = `符合条件的账号可先免费试用 ${YEARLY.trialDays} 天，每个账号限一次。要先填付款方式，第 ${YEARLY.trialDays + 1} 天起扣款；试用结束前至少 24 小时取消不收钱，在 ${APPLE_SUBS}里取消。试用资格与首次扣款日以付款确认页为准。`;
/** 锁卡、开通卡、丧事页脚的试用一句都从这里出：App 一句，网页一句。 */
export const trialNote = (native: boolean) => (native ? TRIAL_NOTE_APP : TRIAL_NOTE);
const TRIED = 'huangli.trial.used';
/** 商店查到这个账号能不能试用：试过的（或已是会员的），各处按钮不再写「免费试」。 */
export function noteTrial(left: boolean) {
  try { if (left) localStorage.removeItem(TRIED); else localStorage.setItem(TRIED, '1'); } catch { /* 存不了：按钮照旧写免费试，付款页会说清 */ }
}
/** 打开开通页的按钮（第十一轮 r32-3、D-0039：最大的卖点写在按钮上）；丧葬的事照旧写「开通会员」。 */
const tried = () => { try { return localStorage.getItem(TRIED) === '1'; } catch { return false; /* 读不了：当没试过 */ } };
export function joinLabel(about = ''): string {
  return tried() || /葬|殡|殓|丧|坟|墓|灵|成服|做七|过世/.test(about) ? '开通会员' : `免费试 ${YEARLY.trialDays} 天`;
}
/** 付款方式（第四轮 D-01 u1：写明能用什么付）。网页经 Stripe 收银行卡。 */
// fix16 E-24c 原写银联；D-0024 第 27 条：先不写银联，创始人在 Stripe 后台核实后再加（与介绍页同一句）
export const PAY_NOTE = '网页版用银行卡（信用卡、借记卡）或 Apple Pay、Google Pay 付款，按美元扣款；具体哪些卡能付，以付款页和发卡行为准；暂时不能用微信支付、支付宝。';
/** 退款一句（第十一轮 r34-2）：照使用条款第五条，介绍页、开通页同一说法。 */
export const REFUND_NOTE = '扣款后，已开始的这一期一般不退剩余天数；重复扣、误扣（扣错金额，或取消以后还扣；忘了取消的不算），或因我们的原因用不了的，扣款后 30 天内写信到 support@wengualabs.com，核实后原路退，几天到账看发卡行。';
/** 价钱底下那一句：先试、哪天扣、怎么不扣。没试过的才说；完整的条件在 trialNote（同一张卡里点开看）。 */
export const trialLine = (native: boolean) => `先免费试 ${YEARLY.trialDays} 天，第 ${YEARLY.trialDays + 1} 天起扣款并自动续费${native ? '；至少提前 24 小时取消，不收钱' : '，之前取消不收钱'}。`;
/** 付费卡上那一句，各处都从这里取：能试的说先免费试几天（丧事的按钮不写「免费试」，这一句照说），试过的只说自动续费。 */
export const trialSay = (native: boolean) => (tried() ? '按年或按月自动续费，随时可以取消。' : trialLine(native));
/** 钮上没写「免费试」、其实还能试的（丧事），钮旁边补这一句；别的给空的。 */
export const trialTail = (about: string | undefined, native: boolean) => (tried() || /试/.test(joinLabel(about)) ? '' : trialLine(native));
/** 怎么扣款，点开看的那段。 */
export const chargeNote = (native: boolean) => (tried() ? '按美元扣款，扣款日以付款确认页为准。' : `${trialNote(native)}试用完按年或按月自动续费，随时可以取消。按美元扣款。`);
export const chargeHead = () => (tried() ? '怎么扣款' : '怎么试用、怎么扣款');
/** 价格一句拆成一档一行：[钱数, 「约合」「折合每月」]。锁卡、开通卡都这样排。 */
export const priceRows = (t: string) => t.split(/，?或 /).map((x) => /^([^（，]+)(?:（(.+)）)?/.exec(x)!.slice(1));
/** 年付比按月付十二个月少花多少，照两个标价实算；币种写法不一样、算不出的给 null。 */
export function yearSave(year: string, month: string): string | null {
  const num = /\d[\d,]*(?:\.\d+)?/, a = num.exec(year)?.[0], b = num.exec(month)?.[0], unit = (s: string) => s.replace(num, '#').replace(/\s*\/.*$/, '');
  if (!a || !b || unit(year) !== unit(month) || [a, b].some((x) => /,\d{1,2}$/.test(x) /* 「29,99 €」：逗号当小数点的 */)) return null;
  const n = (x: string) => Number(x.replace(/,/g, '')), less = n(b) * 12 - n(a);
  return less > 0 ? unit(year).replace('#', less.toFixed((a.split('.')[1] ?? '').length)) : null;
}
/** 锁上的一句价格说明。 */
export const PRICE_LINE = `会员 ${PRICE_SHORT}。${TRIAL_NOTE}`;

// ---------------------------------------------------------------- 「约合」本地货币参考价（第三轮 D-05，D-0020）

/**
 * 网页开通卡价格旁的「约合」参考价：按浏览器地区挑币种，用下面写死的汇率表换算，不接网络汇率接口。
 * 实际按美元扣款，银行或卡组织按当天汇率换算，所以页面写明「以实际扣款为准」。每年核一次，改表要连 FX_DATE 一起改。
 * 汇率（1 美元约合）：人民币、港币、新币、马币、澳门币按中国外汇交易中心 2026-12-04 人民币汇率中间价折算
 * （100 美元 670.5 元；100 港元 85.596 元；100 新元 516.25 元；100 元 62.342 林吉特；100 元 120.39 澳门元）；
 * 新台币按台北外汇市场 2026-12-24 收盘 33.043（中央社 focustaiwan.tw/business/202612240012）。
 */
export const FX_DATE = '2026-12-04';
const FX: Record<string, { name: string; sign: string; rate: number }> = {
  CN: { name: '人民币', sign: '¥', rate: 6.705 },
  HK: { name: '港币', sign: 'HK$', rate: 7.833 },
  MO: { name: '澳门币', sign: 'MOP$', rate: 8.072 },
  TW: { name: '新台币', sign: 'NT$', rate: 33.04 },
  SG: { name: '新币', sign: 'S$', rate: 1.299 },
  MY: { name: '马币（令吉）', sign: 'RM', rate: 4.18 },
  // 第四轮 D-09（u4）：加元、澳元、英镑，按 x-rates.com 2026-12-25 的市场价 1.434、1.534、0.782
  CA: { name: '加元', sign: 'CA$', rate: 1.434 },
  AU: { name: '澳元', sign: 'A$', rate: 1.534 },
  GB: { name: '英镑', sign: '£', rate: 0.782 },
  // 官网第二十七轮盲审 i04：欧元区，欧洲央行 2026-12-30 参考价 0.94366
  EU: { name: '欧元', sign: '€', rate: 0.944 },
};
/**
 * 第四轮 D-09：先按所在时区认地区（人在厦门用繁体界面也给人民币，k21；住温哥华给加元，u4），认不出再看浏览器语言。
 */
const TZ_REGION: Record<string, string> = {
  'Asia/Shanghai': 'CN', 'Asia/Chongqing': 'CN', 'Asia/Harbin': 'CN', 'Asia/Urumqi': 'CN', 'Asia/Hong_Kong': 'HK', 'Asia/Macau': 'MO', 'Asia/Taipei': 'TW',
  'Asia/Singapore': 'SG', 'Asia/Kuala_Lumpur': 'MY', 'Asia/Kuching': 'MY', 'Europe/London': 'GB',
  'America/Vancouver': 'CA', 'America/Toronto': 'CA', 'America/Edmonton': 'CA', 'America/Winnipeg': 'CA', 'America/Halifax': 'CA', 'America/Regina': 'CA', 'America/St_Johns': 'CA', 'America/Montreal': 'CA',
};
const EURO_TZ = /^(Asia\/Nicosia|Europe\/(Dublin|Paris|Berlin|Madrid|Rome|Amsterdam|Brussels|Vienna|Lisbon|Athens|Helsinki|Luxembourg|Malta|Vilnius|Riga|Tallinn|Ljubljana|Bratislava|Zagreb|Sofia|Monaco|Andorra|San_Marino|Vatican))$/;
const tzRegion = (tz?: string) => (tz && (TZ_REGION[tz] ?? (tz.startsWith('Australia/') ? 'AU' : EURO_TZ.test(tz) ? 'EU' : undefined))) || null;
/** 美国各时区：标美国假日（services/holidayRegion.ts）、价格不写「约合」（r32-7：在洛杉矶用中文手机，原来默认折成人民币）。 */
export const US_TZ = /^(US\/|Pacific\/Honolulu|America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Juneau|Sitka|Nome|Adak|Menominee|Indiana\/|Kentucky\/|North_Dakota\/))/;
/** 所在时区认得出就按时区；否则浏览器语言里第一个认得出地区的（zh-Hant 算台湾、zh 算大陆）；认不出给 null。 */
export function fxRegion(langs: readonly string[], tz?: string): string | null {
  const byTz = tzRegion(tz);
  if (byTz) return byTz;
  if (US_TZ.test(tz ?? '')) return null;
  for (const t of langs) {
    try {
      // 常见语言标签已经写明地区，跳过首屏加载可能子标签表。别名和扩展仍由 Intl 规范化。
      const tag = /^[a-z]{2,3}(?:-[a-z]{4})?-([a-z]{2})$/i.exec(t)?.[1].toUpperCase();
      if (tag && FX[tag]) return tag;
      const locale = new Intl.Locale(t);
      const r = locale.region ?? locale.maximize().region;
      if (r && FX[r]) return r;
    } catch {
      /* 认不出的语言标签跳过 */
    }
  }
  return null;
}
/** 「29.99 美元 / 年」→「约合人民币 ¥201 / 年」（价格不写 US$，2026-12-16 创始人「不要用英文」）；不是美元价、或地区不在表里给 null。 */
export function approxLocal(price: string, region: string | null): string | null {
  const m = /^(\d+(?:\.\d+)?) 美元(.*)$/.exec(price);
  const fx = region ? FX[region] : undefined;
  if (!m || !fx) return null;
  const n = Number(m[1]) * fx.rate; // 不到十块的留一位零头，四舍五入到整数差得太多（£4.70 写成 £5）
  return `约合${fx.name} ${/[A-Za-z]/.test(fx.sign) ? '' : fx.sign}${n < 10 ? (Math.round(n * 10) / 10).toFixed(2) : Math.round(n)}${m[2]}`; // 「HK$」「RM」这类带字母的符号不写，前面已说是港币、马币
}
// 第十轮复测 p04：手续费那句去掉（看到就关），按美元扣款照说
export const APPROX_NOTE = `「约合」金额仅供参考，实际扣款金额以银行或卡组织为准；按美元扣款。`;
/** 本机的地区（网页）：时区优先，再看浏览器语言。 */
export function localRegion(): string | null {
  if (typeof navigator === 'undefined') return null;
  let tz: string | undefined;
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    /* 取不到时区：只看语言 */
  }
  return fxRegion(navigator.languages?.length ? navigator.languages : [navigator.language], tz);
}
/** 年、月两种价的「约合」一句：「约合人民币 ¥201 / 年、¥40 / 月」；地区不在表里给 null（第四轮 D-04：锁卡、开通卡都写）。 */
export function approxBoth(region: string | null): string | null {
  const y = approxLocal(YEARLY.price, region);
  const m = approxLocal(MONTHLY.price, region);
  return y && m ? `${y}、${noName(m)}` : null;
}
/** 第二次写金额时去掉币名（「¥40」）；加元、港币这类符号带字母、不写符号的，留着币名，不然只剩个数（第八轮 S9：「约 8」）。 */
const noName = (s: string) => (/^约合\S+ \d/.test(s) ? s.replace(/^约合/, '') : s.replace(/^约合\S+ /, ''));
/** 价格半句：美元价，「约合」本地价各跟在年价、月价后面，按美元扣款（第五轮 D-27：括号别乱套）；地区不在表里只给美元价。 */
export const priceText = (region: string | null) => {
  const y = approxLocal(YEARLY.price, region);
  const m = approxLocal(MONTHLY.price, region);
  if (!y || !m) return PRICE_SHORT;
  const short = (s: string) => s.replace(/ \/ .*$/, '');
  return `${YEARLY.price}（${short(y)}，${YEARLY.perMonth}），或 ${MONTHLY.price}（${short(m)}），按美元扣款`;
};
/** 锁卡上的价格一句；开通弹窗用同一个价格半句（第六轮 D-16：两处一个格式）。
 * 第九轮 U6（v5-T1）：写了「约合」本地价的，锁卡上也说发卡行可能另收手续费（开通卡另有 APPROX_NOTE 一行，锁卡原来没有）。 */
export const priceLine = (region: string | null, native = false) => {
  const t = priceText(region);
  return PRICE_LINE.replace(PRICE_SHORT, t).replace(TRIAL_NOTE, trialNote(native));
};
