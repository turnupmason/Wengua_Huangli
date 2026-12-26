/**
 * 干支、五行基础（六壬、奇门、合婚共用；后续八字、六壬 App 可直接搬走，不依赖黄历其他模块）。
 */
export const GAN = '甲乙丙丁戊己庚辛壬癸';
export const ZHI = '子丑寅卯辰巳午未申酉戌亥';
export const JIAZI = Array.from({ length: 60 }, (_, i) => GAN[i % 10] + ZHI[i % 12]);

/**
 * 天德、月德（按节气月的月支；选日子 server/yuxiaji.ts 和推算「小儿关煞」同用这一份，原在 yuxiaji.ts，第三十批挪来）。
 * 天德：《协纪辨方书》卷五引《堪舆经》「正月丁，二月坤，三月壬，四月辛，五月乾，六月甲，七月癸，八月艮，九月丙，十月乙，十一月巽，十二月庚」
 * （docs/knowledge/zeri/B007/05-卷五-义例三.md；坤、乾、艮、巽在干支里是申、亥、寅、巳）。
 * 月德二、六、十月（卯、未、亥月）取甲：《协纪辨方书》卷五引《历例》「二、六、十月在甲」，月表同；
 * 《玉匣记》正表作「申」，书内月德歌、月德合表都指向甲，「申」为误字（docs/sources/books/B018.md、B007.md 5.1）。
 */
export const TIANDE: Record<string, string> = { 寅: '丁', 卯: '申', 辰: '壬', 巳: '辛', 午: '亥', 未: '甲', 申: '癸', 酉: '寅', 戌: '丙', 亥: '乙', 子: '巳', 丑: '庚' };
export const YUEDE: Record<string, string> = { 寅: '丙', 午: '丙', 戌: '丙', 亥: '甲', 卯: '甲', 未: '甲', 申: '壬', 子: '壬', 辰: '壬', 巳: '庚', 酉: '庚', 丑: '庚' };

export type Xing = '木' | '火' | '土' | '金' | '水';
const GAN_XING: Xing[] = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];
const ZHI_XING: Xing[] = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水'];
const SHENG: Record<Xing, Xing> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const KE: Record<Xing, Xing> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };

export const zi = (z: string) => ZHI.indexOf(z);
export const gi = (g: string) => GAN.indexOf(g);
export const zhiAt = (n: number) => ZHI[((n % 12) + 12) % 12];
/** 干或支的五行。 */
export const xing = (c: string): Xing => (GAN.includes(c) ? GAN_XING[gi(c)] : ZHI_XING[zi(c)]);
export const sheng = (a: Xing, b: Xing) => SHENG[a] === b;
export const ke = (a: Xing, b: Xing) => KE[a] === b;
/** 阳干阳支（甲丙戊庚壬、子寅辰午申戌）。 */
export const isYang = (c: string) => (GAN.includes(c) ? gi(c) : zi(c)) % 2 === 0;
export const jiaziIndex = (gz: string) => JIAZI.indexOf(gz);
/** 本旬旬首（甲子、甲戌……）与空亡二支。 */
export function xun(gz: string): { head: string; kong: [string, string] } {
  const i = jiaziIndex(gz);
  const head = i - (i % 10);
  const z = zi(JIAZI[head][1]);
  return { head: JIAZI[head], kong: [zhiAt(z + 10), zhiAt(z + 11)] };
}
/** 六亲：以「我」的五行看对方（生我父母、我生子孙、克我官鬼、我克妻财、同类兄弟）。 */
export function liuqin(me: string, other: string): '父母' | '子孙' | '官鬼' | '妻财' | '兄弟' {
  const a = xing(me);
  const b = xing(other);
  if (a === b) return '兄弟';
  if (sheng(b, a)) return '父母';
  if (sheng(a, b)) return '子孙';
  if (ke(b, a)) return '官鬼';
  return '妻财';
}
export const CHONG = (z: string) => zhiAt(zi(z) + 6);
/** 属相的害、破、刑（生年地支 → 对方）：「我家」犯太岁和典籍里答「犯太岁」同用。 */
export const SHU_HAI: Record<string, string> = { 子: '未', 未: '子', 丑: '午', 午: '丑', 寅: '巳', 巳: '寅', 卯: '辰', 辰: '卯', 申: '亥', 亥: '申', 酉: '戌', 戌: '酉' };
export const SHU_PO: Record<string, string> = { 子: '酉', 酉: '子', 丑: '辰', 辰: '丑', 寅: '亥', 亥: '寅', 卯: '午', 午: '卯', 巳: '申', 申: '巳', 未: '戌', 戌: '未' };
export const SHU_XING: Record<string, string> = { 寅: '巳申', 巳: '寅申', 申: '寅巳', 丑: '戌未', 戌: '丑未', 未: '丑戌', 子: '卯', 卯: '子' };
/** 公历某天（YYYY-MM-DD）的日干支：2026-12-08 是丙辰日（六十甲子第 53 个），往前往后按天数推。 */
export const dayGz = (date: string) => JIAZI[((52 + Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse('2026-12-08T00:00:00Z')) / 86400000)) % 60 + 60) % 60];
/** 财神方位按日干，同今日页「财神」（今通行历书；测试逐日对过 lunar-javascript）。 */
const CAI_FANG: Record<string, string> = { 甲: '东北', 乙: '东北', 丙: '西南', 丁: '西南', 戊: '正北', 己: '正北', 庚: '正东', 辛: '正东', 壬: '正南', 癸: '正南' };
export const caiFang = (date: string) => CAI_FANG[dayGz(date)[0]];
/** 五行的摆法（起名、合婚数八字缺什么用）。 */
export const WX5 = ['金', '木', '水', '火', '土'] as const;
/** 从 1970 年起第几天：一天一天轮着说用。 */
export const dayNo = (d: string) => Date.parse(`${d}T00:00:00Z`) / 864e5;
