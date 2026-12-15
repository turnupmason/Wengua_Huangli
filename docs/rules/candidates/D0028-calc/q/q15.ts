// Q15 真暗金伏断（B089-R343）与 Q52 修造、竖柱补判火星天贼地贼四离四绝（B089-R402）——都按《玉匣记》专项加忌（judge 钩子），口径同 B089 yingxiang.ts。
import { diffT, showT, F } from './f3';
import ZZ from '/Users/masonliu/Documents/wh-b3/docs/sources/data/B089-p5311-5345-zaozang.json';
import QZ from '/Users/masonliu/Documents/wh-b3/docs/sources/data/B089-卷六-起造吉凶日.json';
const GAN = '甲乙丙丁戊己庚辛壬癸', ZHI = '子丑寅卯辰巳午未申酉戌亥';
const JIAZI = Array.from({ length: 60 }, (_, i) => GAN[i % 10] + ZHI[i % 12]);
const yearNo = (ygz: string) => 1984 + ((JIAZI.indexOf(ygz) + 60) % 60) + (JIAZI.indexOf(ygz) < 36 ? 60 : 0);
const QIYAO = ['土', '日', '月', '火', '水', '木', '金'];
const ANJIN: Record<string, string> = { 日: '巳', 月: '子未', 火: '寅酉', 水: '辰亥', 木: '午', 金: '丑申', 土: '卯戌' };
const anjin = (f: any) => ANJIN[QIYAO[(((yearNo(f.yearGanzhi) - 1619) % 7) + 7) % 7]].includes(f.zhi);
const addJi = (ids: string[], cond: (f: any) => boolean, name: string) => ({ judge: (id: string, f: any, r: any) => (ids.includes(id) && cond(f) ? { ...r, level: '忌', ji: [...r.ji, name] } : undefined) });
// Q15 C（＝B 的变忌部分）：修造、上梁、动土专项加真暗金伏断忌；修方随修造、室内装修随动土（同一判定）一并列出
const T15 = ['xiuzao', 'shangliang', 'dongtu'];
showT('Q15-C 真暗金变忌', diffT(addJi(T15, anjin, '真暗金伏断'), null, ['xiuzao', 'shangliang', 'dongtu', 'xiufang', 'zhuangxiu'] as any, (f) => anjin(f)));
// Q15 B 放宽部分：《玉匣记》专项里把俗伏断（日支配宿）当忌的五件事去掉这一忌（去后无忌按「吉」，原有宜日、德神、九星能解的按「上吉」）
const SU = ['kezhang', 'fenjia', 'ranbu', 'zaochuan', 'shoufeng'];
const FUD: Record<string, string> = { 子: '虚', 丑: '斗', 寅: '室', 卯: '女', 辰: '箕', 巳: '房', 午: '角', 未: '张', 申: '鬼', 酉: '觜', 戌: '胃', 亥: '壁' };
const su = (f: any) => FUD[f.zhi] === f.xiu;
const relax = { judge: (id: string, f: any, r: any) => {
  if (!SU.includes(id) || !su(f) || r.level !== '忌') return undefined;
  const ji = r.ji.filter((x: string) => !/伏断/.test(x));
  if (ji.length) return { ...r, ji };
  return { ...r, ji, level: r.reasons.some((x: string) => /正合所宜|^值|能解诸凶/.test(x)) ? '上吉' : '吉' };
} };
showT('Q15-B 放宽部分（专项去俗伏断忌）', diffT(relax, null, SU as any, su));
// Q52 A
const HX = (ZZ as any).火星.data as Record<string, string[]>;
const M = (QZ as any)['神煞月表（字串依正月→十二月）']['竖造日凶(¶5301–5309)'];
const hx = (f: any) => HX[Object.keys(HX).find((k) => k.includes(f.monthZhi))!].includes(f.ganzhi);
const tz = (f: any) => M.天贼[f.monthNo - 1] === f.zhi, dz = (f: any) => M.地贼[f.monthNo - 1] === f.zhi, lj = (f: any) => !!f.siLiJue;
const E52 = ['xiuzao', 'shuzhu'];
const EV52 = ['xiuzao', 'shuzhu', 'xiufang'] as any;
for (const [n, c] of [['火星', hx], ['天贼', tz], ['地贼', dz], ['四离四绝', lj]] as const) showT(`Q52 ${n}`, diffT(addJi(E52, c, n), null, EV52, c));
const all = (f: any) => hx(f) || tz(f) || dz(f) || lj(f);
showT('Q52-A 合计', diffT(addJi(E52, all, '火星天贼地贼四离四绝'), null, EV52, all));
void F;
