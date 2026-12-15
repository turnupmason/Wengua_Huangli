// F4 其余各题：Q33 造曲三伏、Q40 补附葬、Q41 成服、Q42 宴客上朔、Q43 结拜咸池六不成、Q44 飞廉、Q45 罪至、Q46 臞仙宴客两条、
// Q47 祭灶天狗游祸与拆屋成日、Q48 地火忌栽种、Q49 剃头望日、Q56 收养益后续世天喜、Q58 批量（臞仙壬子、历学出行四格、嫁取、荒芜）
import { readFileSync } from 'node:fs';
import { Solar } from 'lunar-javascript';
import { opt, addJi, cover, J } from './f4lib';
import { down, DAYS, F, type DayFacts } from '../lib';
import { phaseMs, localDay } from '../app/server/astro';
import { b050Of } from '../app/server/b050';
import { BRIDES, diff, fmt } from '../lib';
const dn = (p: (f: DayFacts) => boolean) => ({ post: (x: any) => (p(x.f) ? down(x.tier) : undefined) });
const byM = (s: string[] | string) => (f: DayFacts) => [...s][f.monthNo - 1] === f.zhi;
// Q33 三伏（夏至后第三庚日起，至立秋后第一庚日起算十日止；同 r14 B013 s7_impact.cjs、wh-b8 B053 sanfu-impact.cjs）
const FU: [string, string][] = [];
for (let y = 2025; y <= 2028; y++) { const t = Solar.fromYmd(y, 7, 1).getLunar().getJieQiTable(); let d = t['夏至'], n = 0; while (n < 3) { d = d.next(1); if (d.getLunar().getDayGan() === '庚') n++; } let e = t['立秋']; while (e.getLunar().getDayGan() !== '庚') e = e.next(1); FU.push([d.toYmd(), e.next(9).toYmd()]); }
const fu = (f: DayFacts) => FU.some(([a, b]) => f.date >= a && f.date <= b);
console.log('三伏天数', DAYS.filter((d) => fu(F(d))).length, JSON.stringify(FU));
opt('Q33-A补三伏', ['zaojiu'], fu, [['zaojiu', (r) => { const m = r.match; r.match = (f: DayFacts) => m(f) ?? (fu(f) ? { top: false, reason: '三伏日，《造曲吉日》所列' } : null); }]]);
// Q40 安葬密日（补附葬祖坟，同 anzang 判定）
const sx = (f: DayFacts) => '房虚昴星'.includes(f.xiu);
opt('Q40-A综合降一等(含附葬)', ['anzang', 'fuzang'], sx, [], dn(sx));
opt('Q40-B专项加忌(含附葬)', ['anzang', 'fuzang'], sx, [['anzang', addJi(sx, '房虚昴星宿值日')]]);
// Q41 成服补重丧、重复、阴阳错
const ZS = '甲乙戊丙丁己庚辛戊壬癸己', YANG = ['甲寅', '乙卯', '甲辰', '丁巳', '丙午', '丁未', '庚申', '辛酉', '庚戌', '癸亥', '壬子', '癸丑'], YIN = ['庚戌', '辛酉', '庚申', '丁未', '丙午', '丁巳', '甲辰', '乙卯', '甲寅', '癸丑', '壬子', '癸亥'];
const q41 = (f: DayFacts) => ZS[f.monthNo - 1] === f.gan || f.zhi === '巳' || f.zhi === '亥' || YANG[f.monthNo - 1] === f.ganzhi || YIN[f.monthNo - 1] === f.ganzhi;
cover('Q41 成服', 'chengfu', q41, /重丧|重复|阴阳错|阳错|阴错/);
opt('Q41-A专项加忌', ['chengfu'], q41, [['chengfu', addJi(q41, '重丧、重复或阴阳错：成服所忌')]]);
// Q42 宴客上朔（按年干：甲年癸亥……）
const SS: Record<string, string> = { 甲: '癸亥', 乙: '己巳', 丙: '乙亥', 丁: '辛巳', 戊: '丁亥', 己: '癸巳', 庚: '己亥', 辛: '乙巳', 壬: '辛亥', 癸: '丁巳' };
const ss = (f: DayFacts) => SS[f.yearGan] === f.ganzhi;
cover('Q42 宴客上朔', 'yanke', ss, /上朔/);
opt('Q42-A专项入忌', ['yanke', 'manyue', 'bairi'], ss, [['yanke', addJi(ss, '上朔日：铺筵设席所忌')]]);
opt('Q42-参考综合降一等', ['yanke', 'manyue', 'bairi'], ss, [], dn(ss));
// Q43 结拜咸池、六不成（wh-b4 B045-chujun.json；节气月）
const CJ = JSON.parse(readFileSync('/Users/masonliu/Documents/wh-b4/docs/sources/data/B045-chujun.json', 'utf8'))['日'];
const xc = byM(CJ['大败（咸池）']['正月至十二月']), lbc = byM(CJ['六不成（大败）']['正月至十二月']);
const fl = byM(CJ['飞廉大煞']['正月至十二月']), zz = byM(CJ['罪至']['正月至十二月']);
cover('Q43 结拜咸池', 'jiebai', xc, /咸池/);
opt('Q43-A咸池综合降一等', ['jiebai'], xc, [], dn(xc));
opt('Q43-参考咸池专项加忌', ['jiebai'], xc, [['jiebai', addJi(xc, '咸池日：结义所忌')]]);
opt('Q43-A六不成综合降一等', ['jiebai', 'xueyi'], lbc, [], dn(lbc));
// Q44 飞廉（养猫、建猪圈）
cover('Q44 飞廉·猪圈', 'zhujuan', fl, /飞廉|大杀/); cover('Q44 飞廉·养猫', 'namao', fl, /飞廉|大杀/);
opt('Q44-A综合降一等', ['namao', 'zhujuan'], fl, [], dn(fl));
// Q45 罪至（诉讼）
opt('Q45-A综合降一等', ['susong'], zz, [], dn(zz));
// Q46 臞仙宴客两条（r14 B079-baohe.json；节气月）
const BH = JSON.parse(readFileSync('/Users/masonliu/Documents/Wengua_Huangli_r14/docs/sources/data/B079-baohe.json', 'utf8'));
const MN = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const q7 = (f: DayFacts) => BH['会客主破家'].includes(f.ganzhi), q8 = (f: DayFacts) => BH['忌请客往来日'][MN[f.monthNo - 1]] === f.zhi;
opt('Q46-A会客主破家降一等', ['yanke', 'manyue', 'bairi'], q7, [], dn(q7));
opt('Q46-A忌请客往来日降一等', ['yanke', 'manyue', 'bairi'], q8, [], dn(q8));
opt('Q46-A两条都降(同日只降一等)', ['yanke', 'manyue', 'bairi'], (f) => q7(f) || q8(f), [], dn((f) => q7(f) || q8(f)));
// Q47 祭灶天狗游祸：以 b050 祭祀拜神已用的天狗、游祸逐月值为触发，看祭灶已否照三级
const tg = (f: DayFacts) => [...b050Of('jisi', f).veto, ...b050Of('jisi', f).down].some((x) => /天狗|游祸/.test(x));
cover('Q47 祭灶天狗游祸', 'jizao', tg, /天狗|游祸/);
opt('Q47-S05降一等(剩余)', ['jizao'], tg, [], dn(tg));
const cheng = (f: DayFacts) => f.jianchu === '成';
cover('Q47 拆屋成日', 'chaiwu', cheng, /成日|成/);
opt('Q47-S07拆屋成日降一等', ['chaiwu'], cheng, [], dn(cheng));
// Q48 地火（＝月厌，正戌逆行）忌栽种
const yy = byM('戌酉申未午巳辰卯寅丑子亥');
cover('Q48 栽种地火', 'zaizhong', yy, /地火|月厌/);
opt('Q48-A专项加忌', ['zaizhong'], yy, [['zaizhong', addJi(yy, '地火日：栽植所忌')]]);
// Q49 剃头「望日」：A 按天文望所在北京日；B 按《大统历》望在日出前退一日（日出按 NOAA 简式算北京 39.9N 116.4E）
const WANG: number[] = []; for (let k = 300; k <= 360; k++) { const t = phaseMs(k, 2); if (t > Date.UTC(2024, 11, 1) && t < Date.UTC(2029, 1, 1)) WANG.push(t); }
const sunriseMin = (d: string) => { const [y, m, dd] = d.split('-').map(Number); const N = Math.round((Date.UTC(y, m - 1, dd) - Date.UTC(y, 0, 0)) / 864e5); const g = (2 * Math.PI / 365) * (N - 1); const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g)); const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g); const lat = 39.9 * Math.PI / 180; const ha = Math.acos(Math.cos(90.833 * Math.PI / 180) / (Math.cos(lat) * Math.cos(dec)) - Math.tan(lat) * Math.tan(dec)) * 180 / Math.PI; return 720 - 4 * (116.4 + ha) - eq + 480; };
const wA = new Set(WANG.map((t) => localDay(t))), wB = new Set(WANG.map((t) => { const d = localDay(t); const bj = new Date(t + 8 * 36e5); const min = bj.getUTCHours() * 60 + bj.getUTCMinutes(); return min < sunriseMin(d) ? new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8)) - 864e5).toISOString().slice(0, 10) : d; }));
console.log('望 次数', WANG.filter((t) => localDay(t) >= '2025-01-01' && localDay(t) <= '2028-12-31').length, '在十五', DAYS.filter((d) => wA.has(d) && F(d).lunarDay === 15).length, 'B法与A法不同日', [...wA].filter((d) => !wB.has(d)).length);
const aoJi = (set: Set<string>) => ({ dz: (ev: string, f: DayFacts, dz: any) => (ev === 'titou' && set.has(f.date) && f.lunarDay !== 15 ? { ...dz, books: dz.books.map((b: any) => (b.id === 'aotou' && b.verdict !== '忌' ? { ...b, verdict: '忌', hits: ['剃头篇忌望日'] } : b)) } : undefined) });
// 十五：原「望日」也当十五忌，但「每月十五日」照忌，故十五那天票不变（与 B010-01 说明同）
opt('Q49-A按实际望日', ['titou', 'titai'], (f) => wA.has(f.date), [], aoJi(wA) as any);
opt('Q49-B大统退日法', ['titou', 'titai'], (f) => wB.has(f.date), [], aoJi(wB) as any);
// Q56 收养入赘：益后、续世、天喜作宜（节气月）
const YH = '子午丑未寅申卯酉辰戌巳亥', XS = '丑未寅申卯酉辰戌巳亥午子', TX = '戌亥子丑寅卯辰巳午未申酉';
const q56 = (f: DayFacts) => [YH, XS, TX].some((s) => s[f.monthNo - 1] === f.zhi);
opt('Q56-A益后续世天喜作宜', ['yangzi'], q56, [['yangzi', (r) => { const m = r.match; r.match = (f: DayFacts) => m(f) ?? (q56(f) ? { top: false, reason: '益后、续世或天喜，养子所宜' } : null); }]]);
// Q58-1 臞仙六月壬子「人和」按四废记凶（全部入口）
const IDS_ALL = (await import('../lib')).IDS;
const q581 = (f: DayFacts) => f.monthNo === 6 && f.ganzhi === '壬子';
opt('Q58-1臞仙六月壬子记凶', IDS_ALL, q581, [], { dz: (_e: string, f: DayFacts, dz: any) => (q581(f) ? { ...dz, books: dz.books.map((b: any) => (b.id === 'quxian' ? { ...b, grade: '四废' } : b)) } : undefined) } as any);
// Q58-2 历学会通出行四格宜忌同列记「未提」（或从协纪：正月甲午、二月丁丑、五月丙辰记宜）
const L1 = [[1, '甲午'], [2, '丁丑'], [2, '甲申'], [5, '丙辰']] as const;
const q582 = (f: DayFacts) => L1.some(([m, g]) => f.monthNo === m && f.ganzhi === g);
const lx = (v: (f: DayFacts) => string) => ({ dz: (e: string, f: DayFacts, dz: any) => (e === 'chuxing' && q582(f) ? { ...dz, books: dz.books.map((b: any) => (b.id === 'lixue' ? { ...b, verdict: v(f) } : b)) } : undefined) }) as any;
opt('Q58-2出行记未提', ['chuxing'], q582, [], lx(() => '未提'));
opt('Q58-2出行从协纪', ['chuxing'], q582, [], lx((f) => (f.monthNo === 2 && f.ganzhi === '甲申' ? '未提' : '宜')));
// Q58-3 嫁取归一：正月癸丑《鳌头》一票婚嫁记忌（十二生肖只填女方）
const q583 = (f: DayFacts) => f.monthNo === 1 && f.ganzhi === '癸丑';
const r583 = diff({ dz: (e: any, f: DayFacts, dz: any) => (e === 'jiaqu' && q583(f) ? { ...dz, books: dz.books.map((b: any) => (b.id === 'aotou' && b.verdict === '未提' ? { ...b, verdict: '忌', hits: ['嫁取'] } : b)) } : undefined) } as any, ['jiaqu'], q583, { couples: BRIDES });
console.log(`Q58-3嫁取(十二生肖合计)\t${fmt(r583, '生肖×日')}\t${JSON.stringify(r583.dir)}`);
// Q58-5 荒芜按三台起例（孟春巳……），五入口专项加忌
const hw = byM('巳酉丑申子辰亥卯未寅午戌');
opt('Q58-5荒芜', ['jiama', 'ranbu', 'xueyi', 'shoufeng', 'kezhang'], hw, ['jiama', 'ranbu', 'xueyi', 'shoufeng', 'kezhang'].map((id) => [id, addJi(hw, '荒芜日')] as [string, (r: any) => void]));
