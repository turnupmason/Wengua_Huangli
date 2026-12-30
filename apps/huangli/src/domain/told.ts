/**
 * 对方发来、签过名的那一天（r12h-1：两台手机两个说法）：他那边算出来的等级、最好的一段钟点、按谁算的。
 * 只从链接那一串里读；签名对不对由服务器核（services/api.ts verifyLink），核过才用。链接里只有生肖，没有生日。
 */
import { hourLabel, zhiRange } from './hourLabels';

export interface Told { /** 链接里那一串，再转给别人原样用 */ q: string; tier: string; /** 「钟点挑酉时（17–19 点，傍晚）」，和他手机上那张「已定」卡同一句；没有给空 */ hour: string; /** 「按两人生日算过」；没按谁算的给空 */ by: string; /** 他那边的时差（分钟），和这台手机不同的写明是办事当地的钟点 */ off: number }
export function toldOf(q: string): Told | null {
  const p = new URLSearchParams(q), tier = p.get('v') ?? '', b = p.get('b'), g = p.get('g'), j = p.get('j'), born = p.get('bd') === '1';
  if (!['上吉', '次吉', '平', '凶', '大凶'].includes(tier)) return null;
  const hs = [...(p.get('hs') ?? '')].filter((z) => '子丑寅卯辰巳午未申酉戌亥'.includes(z)).slice(0, 3);
  return {
    q, tier, off: Number(p.get('off') ?? NaN),
    hour: hs.length ? `钟点挑${hs.map((zhi) => hourLabel({ zhi, range: zhiRange(zhi) }).replace(/^(午时.*)）$/, p.get('e') === 'jiaqu' ? '$1，宜取 11–12 点）' : '$&') /* 同发的人那张卡 */).join('、')}` : '',
    by: b && g ? `按两人${born ? '生日' : '生肖'}算过` : b || g ? `按${b ? '新娘' : '新郎'}的生肖算过` : !j ? '' : born ? '按生日算过' : `按家里人的生日${j === '2' ? '和房子朝向' : ''}算过`,
  };
}
/** 已定那张卡上的一句：「按两人生日算过：次吉。钟点挑酉时（17–19 点，傍晚）」；「平」不写等级，和发的人那张卡一样（D-0039）。off：这台手机那天的时差，两边不同的写明是哪里的钟点。 */
export const toldSay = (t: Told, off = t.off): string => {
  const tier = /吉/.test(t.tier) ? t.tier : '', who = t.by ? `${t.by}${tier && `：${tier}`}` : tier && `这天是${tier}`;
  const hour = t.hour && `${t.hour}${off !== t.off && !Number.isNaN(t.off) ? '，说的是办事当地的时间' : ''}`;
  return who && hour ? `${who}${tier ? '。' : '，'}${hour}` : who || hour;
};
