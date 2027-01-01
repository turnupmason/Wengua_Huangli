/**
 * 「本命与流年」（2026-12-15）：一个人的生年干支，看某一年（立春起的干支年）里书上怎么说。全部在手机上算，不上传。
 * - 九曜值年星（《玉匣记》上卷值年星辰、九曜星君；docs/knowledge/minsu/B018-玉匣记-杂占与星命.md:17–32，表 docs/sources/data/B018-zazhan.json zhinian）
 * - 本命落宫与命杀（年的、月的）：《造命宗镜集》（docs/knowledge/zeri/B089/02-¶1731-4233-卷三卷四卷五上.md:327–328）、
 *   《永吉通书》论竖造第 5 步（docs/knowledge/zeri/B078-永吉通书.md:263，丙寅生人壬戌年九月修离宫例）
 * - 本命真禄、真马、真贵人今年、各月飞到哪一宫（《协纪辨方书》卷三十三；src/domain/benmingFei.ts，与选日子同一实现）
 * - 本命忌日（《永宁通书》地集二「花甲本命忌日立成」，docs/sources/data/B012-dj2-benming-jiri.json）
 * 犯太岁（值、冲、刑、害、破）用 src/services/jia.ts 的 fanTaisui、taisuiLight，不在这里另算。
 * 依据与取舍：docs/sources/tools/benming.md。AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import { LunarUtil, Solar } from 'lunar-javascript';
import { FEI } from './diaogong';
import { GAN, JIAZI, ZHI, jiaziIndex } from './ganzhi';
import { feiGong, wuhu, zhenLuMaGui } from './benmingFei';

// ---------------------------------------------------------------- 九曜值年星（B018-玉匣记-杂占与星命.md:17–32）
/** 11 岁起九年一周（男、女两序，md:19）。 */
const NAN = ['土星', '水星', '金星', '太阳', '火星', '计都', '太阴', '木星', '罗睺'];
const NV = ['火星', '木星', '太阴', '土星', '罗睺', '太阳', '金星', '水星', '计都'];
export interface Star {
  name: string;
  /** 吉凶要点（照 md:22–32 表意，用白话、语气放缓）：say 男命，nv 女命（书上男女分说的只给本人看）。 */
  say: string;
  nv: string;
  /** 每月农历下界日、牌位纸色、灯数、祭向（md:22–32）。 */
  day: string;
  paper: string;
  lamps: number;
  face: string;
  /** 白话是取意的那两颗星，把刻本原话带上（D-0047：金星那句贴着原文说，原话点得开）；别的星原话里有「产难血光」这类吓人的字，不上页面。 */
  yuan?: string;
}
export const STARS: Record<string, Star> = {
  太阳: { name: '太阳', say: '吉利，出远门有财。', nv: '不太顺心，书上说宜祈福。', day: '廿七', paper: '黄', lamps: 12, face: '正西' },
  太阴: { name: '太阴', say: '办手续、和人讲理站得住脚，事事遂心。', nv: '办手续、和人讲理站得住脚；多留心身体和生养。', day: '廿六', paper: '黄', lamps: 7, face: '正西' },
  木星: { name: '木星', say: '留心眼睛；婚事顺当，不碍事。', nv: '留心磕碰小伤；婚事顺当，不碍事。', day: '廿五', paper: '青', lamps: 20, face: '正西' },
  火星: { name: '火星', say: '凡事谨慎些，别惹上官司。', nv: '凡事谨慎些，多留心生养。', day: '廿九', paper: '红', lamps: 15, face: '正西' },
  土星: { name: '土星', say: '多留心家里的安宁，夜里容易多梦；少出远门。', nv: '多留心家里的安宁，夜里容易多梦；少出远门。', day: '十九', paper: '黄', lamps: 5, face: '正西' },
  水星: { name: '水星', say: '书上叫「福禄星」：有福禄，出远门有财；不宜过河涉水。', nv: '书上叫「福禄星」：防口舌；不宜过河涉水。', day: '廿一', paper: '皂（黑）', lamps: 7, face: '正西', yuan: '男子福禄至，女子口舌侵。名曰福禄星，大人见喜，远行有财，添人进口；女人不利，无灾难，不宜渡河' /* 刻本 PDF045 */ },
  罗睺: { name: '罗睺', say: '书上叫「口舌星」：防口角、官司，也留心眼睛。', nv: '书上叫「口舌星」：防口角、官司，也留心眼睛；多留心生养。', day: '初八', paper: '黄', lamps: 9, face: '正北' },
  计都: { name: '计都', say: '家中长辈不太顺心；出远门有财。', nv: '家中长辈不太顺心，防口舌；出远门有财。', day: '十八', paper: '黄', lamps: 20, face: '正西' },
  金星: { name: '金星', say: '凡事多些耐心；有贵人、有喜事，也防着小人；这一年办婚事的，要留心肚腹上的毛病。', nv: '凡事多些耐心，书上说女子更要多留心；有贵人、有喜事，也防着小人；这一年办婚事的，要留心肚腹上的毛病。', day: '十五', paper: '白', lamps: 8, face: '正西', yuan: '贵人见喜，添人进口，婚姻嫁娶恐有肚腹之灾' /* 刻本 PDF044；前面「名曰朗阳星」的「朗」字刻形存疑，不引 */ },
};
/**
 * 值年星那几句按平常过日子的事分开（第十一轮 r04-2、r24-5：租房的人看这一页只有动土）。[男, 女]，字句全出自上面 STARS 的来源（B018 md:22–32），书里没提的事不写。
 */
type Life = Partial<Record<'工作' | '感情' | '钱' | '出门' | '身体' | '家里' | '整年', string>>;
export const LIFE: Record<string, [Life, Life]> = {
  太阳: [{ 整年: '吉利', 钱: '出远门有财' }, { 整年: '老书说不太顺心；稳着来，放宽心' }],
  太阴: [{ 整年: '事事遂心', 工作: '办手续、和人讲理站得住脚' }, { 工作: '办手续、和人讲理站得住脚', 身体: '多留心，有身孕的更要仔细' }],
  木星: [{ 感情: '婚姻和合', 身体: '留心眼睛' }, { 感情: '婚姻和合', 身体: '留心磕碰小伤' }],
  火星: [{ 整年: '凡事谨慎些', 工作: '守规矩，别惹官司' }, { 整年: '凡事谨慎些', 身体: '有身孕的多仔细' }],
  土星: [{ 家里: '互相多照应，图个安稳', 身体: '夜里容易多梦', 出门: '少出远门' }, { 家里: '互相多照应，图个安稳', 身体: '夜里容易多梦', 出门: '少出远门' }],
  水星: [{ 整年: '有福禄', 钱: '出远门有财', 出门: '别过河涉水' }, // 刻本 PDF045「大人見喜遠行有財」（第三十批补，原来页面说「钱书里没提到」）
    { 工作: '少争口舌', 出门: '别过河涉水' }],
  罗睺: [{ 工作: '说话留心，防口舌官司', 身体: '留心眼睛' }, { 工作: '说话留心，防口舌官司', 身体: '留心眼睛；有身孕的多仔细' }],
  计都: [{ 钱: '出远门有财', 家里: '多关心长辈' }, { 钱: '出远门有财', 工作: '防口舌', 家里: '多关心长辈' }],
  金星: [{ 整年: '多些耐心', 工作: '有贵人，也防小人' }, { 整年: '多些耐心', 工作: '有贵人，也防小人' }],
};
/** 刻本 PDF044「婚姻嫁娶恐有肚腹之災」：只对办婚事的人说，放在「想结婚的」那行，不当「感情」的答案（r24h-6）。贴着原文说「肚腹」，不收窄成肠胃（D-0047）。 */
export const WED_NOTE: Record<string, string> = { 金星: '书上说这年有贵人、添人口，办婚事的顺带留心肚腹' };
export const lifeOf = (star: string, sex: string): [string, string][] => Object.entries(LIFE[star]?.[sex === '女' ? 1 : 0] ?? {});
/** 虚岁 age（11–99）的值年星；书上只列 11 到 99 岁，其余返回 null。 */
export function starOf(age: number, sex: '男' | '女'): string | null {
  if (!Number.isInteger(age) || age < 11 || age > 99) return null;
  return (sex === '男' ? NAN : NV)[(age - 11) % 9];
}

// ---------------------------------------------------------------- 宫与方位
export const GONG_FANG: Record<string, string> = { 坎: '正北', 坤: '西南', 震: '正东', 巽: '东南', 中: '房子正中', 乾: '西北', 兑: '正西', 艮: '东北', 离: '正南' };
export const GONG_SHAN: Record<string, string> = { 坎: '壬子癸', 坤: '未坤申', 震: '甲卯乙', 巽: '辰巽巳', 中: '', 乾: '戌乾亥', 兑: '庚酉辛', 艮: '丑艮寅', 离: '丙午丁' };
const NAYIN = (LunarUtil as unknown as { NAYIN: Record<string, string> }).NAYIN;
const KE: Record<string, string> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const wx = (gz: string) => NAYIN[gz].slice(-1);
/** 月建入中顺飞，到某宫的干支（中宫就是月建本身；《永吉》例：庚戌入中，甲寅到离）。 */
const arriveAt = (zhong: string, gong: string) => JIAZI[(jiaziIndex(zhong) + FEI.indexOf(gong)) % 60];
/** 十二个节气月的名字与起头的节。 */
export const MONTH_NAME = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
export const MONTH_JIE = ['立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪', '小寒'];

// ---------------------------------------------------------------- 本命忌日（《永宁通书》地集二）
/** 天比地冲：同干、对冲支。 */
export const biChong = (gz: string) => gz[0] + ZHI[(ZHI.indexOf(gz[1]) + 6) % 12];
/** 天克地冲（表）：克本命天干、阴阳相同的干＋对冲支。 */
export const keChong = (gz: string) => GAN[(GAN.indexOf(gz[0]) + 6) % 10] + ZHI[(ZHI.indexOf(gz[1]) + 6) % 12];
/** 反过来本命天干克日干的那一天（表里没有；选日子的天克地冲两头都算）。 */
export const keChong2 = (gz: string) => GAN[(GAN.indexOf(gz[0]) + 4) % 10] + ZHI[(ZHI.indexOf(gz[1]) + 6) % 12];

export interface Benming {
  gz: string;
  year: number;
  yearGz: string;
  /** 这一年立春、下一年立春前一天。 */
  from: string;
  to: string;
  /** 虚岁（按农历年）；不知道就 null。 */
  age: number | null;
  star: Star | null;
  /** 年的：太岁入中顺飞，本命落的宫。 */
  nianDe: string;
  months: {
    name: string;
    jie: string;
    gz: string;
    /** 《造命宗镜集》月的：月建入中顺飞，本命落的宫。 */
    zongjing: string;
    /** 《永吉通书》月的：月建入中，飞到年的那一宫的干支，纳音克本命纳音为 true。 */
    yongji: { arrive: string; ke: boolean };
    /** 真禄马贵人本月到的宫（与 zhen 同序）。 */
    zhen: string[];
  }[];
  /** 真禄、真马、真贵人（两位）的干支与今年到的宫。 */
  zhen: { name: string; gz: string; gong: string }[];
  /** 本命忌日：这一年里的公历日子。 */
  jiri: { kind: '本命日' | '天比地冲' | '天克地冲' | '天克地冲（反）'; gz: string; dates: string[] }[];
}
const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (s: { getYear(): number; getMonth(): number; getDay(): number }) => `${s.getYear()}-${pad(s.getMonth())}-${pad(s.getDay())}`;
/** 某年立春（公历日）。 */
export const lichunOf = (y: number) => ymd(Solar.fromYmd(y, 3, 1).getLunar().getJieQiTable()['立春'] as never);

/** gz：生年干支；year：看哪一年（立春起）；lunarBirthYear：出生的农历年（算虚岁），不知道传 null；sex 不知道就不排值年星。 */
export function benming(gz: string, year: number, lunarBirthYear: number | null, sex?: '男' | '女'): Benming {
  if (jiaziIndex(gz) < 0) throw new Error(`生年干支不对：${gz}`);
  const yearGz = JIAZI[(((year - 4) % 60) + 60) % 60];
  const from = lichunOf(year);
  const next = lichunOf(year + 1);
  const to = ymd(Solar.fromYmd(...(next.split('-').map(Number) as [number, number, number])).next(-1) as never);
  const age = lunarBirthYear === null ? null : year - lunarBirthYear + 1;
  const name = age === null || !sex ? null : starOf(age, sex);
  const nianDe = feiGong(yearGz, gz);
  const zl = zhenLuMaGui(gz);
  const months = MONTH_NAME.map((n, i) => {
    const mgz = wuhu(yearGz[0], ZHI[(i + 2) % 12]);
    const arrive = arriveAt(mgz, nianDe);
    return { name: n, jie: MONTH_JIE[i], gz: mgz, zongjing: feiGong(mgz, gz), yongji: { arrive, ke: KE[wx(arrive)] === wx(gz) }, zhen: zl.map(([, x]) => feiGong(mgz, x)) };
  });
  // 这一年里逢某干支的日子：日干支每天进一位
  const [fy, fm, fd] = from.split('-').map(Number);
  const start = Solar.fromYmd(fy, fm, fd);
  const g0 = jiaziIndex(start.getLunar().getDayInGanZhi());
  const days = Math.round((Date.parse(`${next}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 864e5);
  const datesOf = (x: string) => {
    const out: string[] = [];
    for (let k = (jiaziIndex(x) - g0 + 60) % 60; k < days; k += 60) out.push(ymd(start.next(k) as never));
    return out;
  };
  const jiri = ([['本命日', gz], ['天比地冲', biChong(gz)], ['天克地冲', keChong(gz)], ['天克地冲（反）', keChong2(gz)]] as const).map(([kind, x]) => ({ kind, gz: x, dates: datesOf(x) }));
  return {
    gz, year, yearGz, from, to, age, star: name ? { ...STARS[name], say: sex === '女' ? STARS[name].nv : STARS[name].say } : null, nianDe, months,
    zhen: zl.map(([n, x]) => ({ name: n, gz: x, gong: feiGong(yearGz, x) })),
    jiri,
  };
}
