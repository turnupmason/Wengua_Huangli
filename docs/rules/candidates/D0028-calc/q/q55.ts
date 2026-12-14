// F3 其余各题（按参数分开跑）：q55 七神解刑害；q64 伐日、制日；q65 庚日贵人寅午；q66 阴干羊刃；q67 天医；q68 求医诸忌。
import { diffT, showT, down, up, IDS, BRIDES, JIAZI, F, DAYS } from './f3';
import { duizhaoOf } from '../app-F3/server/duizhao';
import { classOf } from '../app-F3/server/xiangzhu';
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const WXG: Record<string, string> = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
const WXZ: Record<string, string> = { 子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火', 午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水' };
const KE: Record<string, string> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const xj = (d: string) => duizhaoOf(d, 'qiuyi' as any, F(d)).books.find((b: any) => b.id === 'xieji') as any;
const q = process.argv[2];
const part = process.argv[3];
if (q === 'q55') {
  // B066-B9：天德、月德、天德合、月德合、天赦、天愿、三合（取《协纪》当日吉神）之日，新人生肖相刑（不选）、六害（降一等）都不算
  const QS = ['天德', '月德', '天德合', '月德合', '天赦', '天愿', '三合'];
  const qishen = new Set(DAYS.filter((d) => xj(d).jishen.some((s: string) => QS.includes(s))));
  console.log('七神日', qishen.size);
  const SANXING: Record<string, string> = { 子: '卯', 卯: '子', 寅: '巳申', 巳: '寅申', 申: '寅巳', 丑: '戌未', 戌: '丑未', 未: '丑戌', 辰: '辰', 午: '午', 酉: '酉', 亥: '亥' };
  const CHUAN: Record<string, string> = { 子: '未', 未: '子', 丑: '午', 午: '丑', 寅: '巳', 巳: '寅', 卯: '辰', 辰: '卯', 申: '亥', 亥: '申', 酉: '戌', 戌: '酉' };
  const t = (f: any, _e: any, _z: any, c: any) => qishen.has(f.date) && ((c.bride !== f.zhi && SANXING[c.bride].includes(f.zhi)) || CHUAN[c.bride] === f.zhi);
  showT('Q55-A 婚嫁', diffT(null, { qishen }, ['jiaqu'] as any, t, { couples: BRIDES }), '新娘生肖×日');
  showT('Q55-A 订婚（只填女方生肖）', diffT(null, { qishen }, ['dinghun'] as any, t, { couples: BRIDES }), '女方生肖×日');
}
if (q === 'q64') {
  const fa = (f: any) => KE[WXZ[f.zhi]] === WXG[f.gan];
  const zhi = (f: any) => KE[WXG[f.gan]] === WXZ[f.zhi];
  showT('Q64-C 伐日改大凶（120 件）', diffT({ post: (x: any) => (fa(x.f) ? '大凶' : undefined) }, null, IDS, fa));
  showT('Q64-C 伐日改大凶 婚嫁', diffT({ post: (x: any) => (fa(x.f) ? '大凶' : undefined) }, null, ['jiaqu'] as any, fa, { couples: BRIDES }), '新娘生肖×日');
  showT('Q64-C 制日降一等（120 件）', diffT({ post: (x: any) => down(x.tier) }, null, IDS, zhi));
}
if (q === 'q65') {
  const gui = { 甲: '丑未', 戊: '丑未', 庚: '寅午', 乙: '子申', 己: '子申', 丙: '亥酉', 丁: '亥酉', 壬: '卯巳', 癸: '卯巳', 辛: '午寅' };
  if (part === 'none') showT('Q65-B 不填我家（只有庚日时辰贵人变）', diffT(null, { gui }, IDS, (f: any) => f.gan === '庚'));
  else {
    const evs = IDS.filter((e) => ['命重', '通用'].includes(classOf(e)));
    const sl = evs.slice(Number(part) * 22, Number(part) * 22 + 22);
    const zhus = JIAZI.filter((g) => g[0] === '庚').map((gz) => ({ gz }));
    showT(`Q65-B 庚年生人 命重通用 第${part}段 ${sl.length}件`, diffT(null, { gui }, sl, (f: any) => f.gan === '庚' || '丑未寅午'.includes(f.zhi), { zhus }), '生年×日');
  }
}
if (q === 'q66') {
  const REN: Record<string, string> = { 甲: '卯', 乙: '辰', 丙: '午', 丁: '未', 戊: '午', 己: '未', 庚: '酉', 辛: '戌', 壬: '子', 癸: '丑' };
  const B = { ...REN, 乙: '寅', 丁: '巳', 己: '巳', 辛: '申', 癸: '亥' };
  const C = { ...REN, 乙: '', 丁: '', 己: '', 辛: '', 癸: '' };
  const evs = ['banjia', 'kaiye', 'chuxing', 'qiyue', 'anchuang', 'xiuzao'] as any;
  const zhus = JIAZI.filter((g) => '乙丁己辛癸'.includes(g[0])).map((gz) => ({ gz }));
  const t = (f: any, _e: any, z: any) => f.zhi === REN[z.gz[0]] || f.zhi === (B as any)[z.gz[0]];
  showT('Q66-B 寅巳巳申亥（六件）', diffT(null, { ren: B }, evs, t, { zhus }), '生年×日');
  showT('Q66-C 阴干不判刃（六件）', diffT(null, { ren: C }, evs, (f: any, _e: any, z: any) => f.zhi === REN[z.gz[0]], { zhus }), '生年×日');
}
if (q === 'q67') {
  // B：按《协纪》月表天医（当日吉神有「天医」）作求医之宜（专项：只因不在表而忌的改上吉，吉改上吉）；C：B052 正卯逆行（节气月）升一等
  const ty = (f: any) => xj(f.date).jishen.includes('天医');
  showT('Q67-B 协纪天医作宜', diffT({ judge: (id: string, f: any, r: any) => (id === 'qiuyi' && ty(f) && (r.level === '吉' || (r.level === '忌' && r.ji.every((x: string) => x.includes('不在《')))) ? { ...r, level: '上吉', ji: [] } : undefined) }, null, ['qiuyi'] as any, ty));
  const c = (f: any) => ZHI[(((3 - (f.monthNo - 1)) % 12) + 12) % 12] === f.zhi;
  showT('Q67-C B052 天医升一等', diffT({ post: (x: any) => up(x.tier) }, null, ['qiuyi'] as any, c));
}
if (q === 'q68') {
  const q01 = (f: any) => [6, 15, 18, 22, 24].includes(f.lunarDay) || (f.lunarMonthDays === 29 && f.lunarDay === 29);
  const BA = ['立春', '春分', '立夏', '夏至', '立秋', '秋分', '立冬', '冬至'];
  const nb = (f: any, k: number) => { const d = new Date(Date.parse(f.date) + k * 864e5).toISOString().slice(0, 10); return BA.includes(F(d).jieqi); };
  const q05 = (f: any) => '辰酉未'.includes(f.zhi) || nb(f, 1) || nb(f, -1);
  showT('Q68-B Q01 农历日、小尽日降一等', diffT({ post: (x: any) => down(x.tier) }, null, ['qiuyi'] as any, q01));
  showT('Q68-B Q05 五辰五酉五未、八节先后降一等', diffT({ post: (x: any) => down(x.tier) }, null, ['qiuyi'] as any, q05));
  showT('Q68-B 两条合并', diffT({ post: (x: any) => down(x.tier) }, null, ['qiuyi'] as any, (f) => q01(f) || q05(f)));
}
