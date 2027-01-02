/**
 * 本命真禄、真马、真贵人与九宫飞宫（2026-12-15 从 server/xiangzhu.ts 原样移出，服务器再引回来；「本命与流年」工具在手机上直接用）。
 * 依据：《协纪辨方书》卷三十三「本命飞遁真禄、真贵、真马，以太岁入中宫遁到山向中宫」、卷七引《造命宗镜集》；《永吉通书》《鳌头通书》《选择求真》同。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import { FEI } from './diaogong';
import { jiaziIndex } from './ganzhi';

const GAN = '甲乙丙丁戊己庚辛壬癸';
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
/** 禄（十干临官）。 */
export const LU: Record<string, string> = { 甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子' };
/** 天乙贵人（甲戊庚牛羊，乙己鼠猴，丙丁猪鸡，壬癸兔蛇，六辛马虎）。 */
export const GUI: Record<string, string> = { 甲: '丑未', 戊: '丑未', 庚: '丑未', 乙: '子申', 己: '子申', 丙: '亥酉', 丁: '亥酉', 壬: '卯巳', 癸: '卯巳', 辛: '午寅' };
/** 驿马（申子辰马在寅，寅午戌在申，巳酉丑在亥，亥卯未在巳）。 */
const YIMA: Record<string, string> = { 申: '寅', 子: '寅', 辰: '寅', 寅: '申', 午: '申', 戌: '申', 巳: '亥', 酉: '亥', 丑: '亥', 亥: '巳', 卯: '巳', 未: '巳' };
/** 五虎遁：某年干之下某地支的干支（甲年寅为丙寅）。 */
export const wuhu = (gan: string, z: string) => GAN[([2, 4, 6, 8, 0][GAN.indexOf(gan) % 5] + (ZHI.indexOf(z) - 2 + 12) % 12) % 10] + z;
/** 真三杀（《剋择讲义》：生年干五虎遁到三杀墓支——申子辰未、巳酉丑辰、寅午戌丑、亥卯未戌）。 */
export const zhenSansha = (gz: string) => wuhu(gz[0], '未辰丑戌'[ZHI.indexOf(gz[1]) % 4]);
/** 真禄（《铅弹子》卷七书页 418–419）：命干五虎遁取禄支（辛命丁酉）。 */
export const zhenLu = (mingGan: string) => wuhu(mingGan, LU[mingGan]);
/** 本命真禄、真马、真贵人：都以生年干五虎遁取「支干俱全」的干支。 */
export function zhenLuMaGui(gz: string): [string, string][] {
  const g = gz[0];
  return [['真禄', zhenLu(g)], ['真马', wuhu(g, YIMA[gz[1]])], ...[...GUI[g]].map((z) => ['真贵人', wuhu(g, z)] as [string, string])];
}
/** 某干支入中宫顺飞，目标干支落哪一宫：按六十甲子数步数，除以九的余数（《协纪》卷七按语；不是只数头九步）。 */
export const feiGong = (zhong: string, x: string) => FEI[((jiaziIndex(x) - jiaziIndex(zhong) + 60) % 60) % 9];
