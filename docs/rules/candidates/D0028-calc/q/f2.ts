// F2：D-0028 涉坐山各题（Q05–Q12、Q19、Q20、Q34、Q53、Q54、Q70-B）按 1.31.0 逐日实算。
// 用私有副本 app-F2（多两处钩子：时辰等第 hours、库山时冲不排除 kuFree；试算时不用时辰缓存）。
// 口径：2025-01-01～2028-12-31；竖造＝修造起房 xiuzao 填房子坐山（zhu.shan）、安葬＝anzang 填坟坐山（zhu.fen），24 山各算；不填生年。
// 「降一等」＝zongheOf 末尾 down()；只重算触发的（山，日）。触发定义照抄各书原影响脚本（出处见各段注）。
// 用法：./run.sh q/f2.ts [题号…]
import { LunarUtil, Solar } from 'lunar-javascript';
import { DAYS, F, TIERS, baseOf, tierWith, down, good, type ZongTier, type EventId } from '../lib-F2';
import { hourGan } from '../app-F2/server/shichen';
import { wuhuangGong } from '../app-F2/server/xiangzhu';
import J12 from '/Users/masonliu/Documents/wh-b3/docs/sources/data/B089-j12-shensha.json';
import B90 from '/Users/masonliu/Documents/wh-b6/docs/sources/data/B090-p041-080.json';
import ECL from '../app-F2/server/data/eclipses.json';

const GAN = '甲乙丙丁戊己庚辛壬癸', ZHI = '子丑寅卯辰巳午未申酉戌亥';
const JIAZI = Array.from({ length: 60 }, (_, i) => GAN[i % 10] + ZHI[i % 12]);
const SHAN = [...'壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'];
const SZ: Record<string, string> = Object.fromEntries(SHAN.map((s, i) => [s, ZHI.includes(s) ? s : SHAN[i + 1]]));
const XIANG: Record<string, string> = Object.fromEntries(SHAN.map((s, i) => [s, SHAN[(i + 12) % 24]]));
const GONG: Record<string, string> = { 壬: '坎', 子: '坎', 癸: '坎', 丑: '艮', 艮: '艮', 寅: '艮', 甲: '震', 卯: '震', 乙: '震', 辰: '巽', 巽: '巽', 巳: '巽', 丙: '离', 午: '离', 丁: '离', 未: '坤', 坤: '坤', 申: '坤', 庚: '兑', 酉: '兑', 辛: '兑', 戌: '乾', 乾: '乾', 亥: '乾' };
const KE: Record<string, string> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const SHENG: Record<string, string> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const ke = (a: string, b: string) => KE[a] === b;
const S = (j: unknown) => j as any;

// ---------- 统计（山×日）
type R = { n: number; up: number; dn: number; out: number; into: number; trig: number; dir: Record<string, number>; ex: string[] };
const EV: [EventId, 'shan' | 'fen', string][] = [['xiuzao', 'shan', '竖造'], ['anzang', 'fen', '安葬']];
function run(name: string, evs: ('xiuzao' | 'anzang' | 'banjia')[], hit: (f: any, shan: string, ev: string) => boolean, h: any = (hitFn: any) => ({ post: (x: any) => (hitFn(x.f, (x.zhu?.shan ?? x.zhu?.fen), x.event) ? down(x.tier) : undefined) }), shans = SHAN) {
  const line: string[] = [];
  let tot = { n: 0, up: 0, dn: 0, out: 0 };
  for (const ev of evs) {
    const key = ev === 'anzang' ? 'fen' : 'shan';
    const r: R = { n: 0, up: 0, dn: 0, out: 0, into: 0, trig: 0, dir: {}, ex: [] };
    const hk = typeof h === 'function' ? h(hit) : h;
    for (const shan of shans) for (const d of DAYS) {
      const f = F(d);
      if (!hit(f, shan, ev)) continue;
      r.trig++;
      const zhu = { [key]: shan } as any;
      const a = baseOf(ev as EventId, d, undefined, zhu), b = tierWith(hk, ev as EventId, d, undefined, zhu);
      if (a === b) continue;
      r.n++; TIERS.indexOf(b) > TIERS.indexOf(a) ? r.dn++ : r.up++;
      if (good(a) && !good(b)) r.out++; if (!good(a) && good(b)) r.into++;
      r.dir[`${a}→${b}`] = (r.dir[`${a}→${b}`] ?? 0) + 1;
      if (r.ex.length < 3) r.ex.push(`${shan}山 ${d} ${a}→${b}`);
    }
    tot = { n: tot.n + r.n, up: tot.up + r.up, dn: tot.dn + r.dn, out: tot.out + r.out };
    line.push(`${{ xiuzao: '竖造', anzang: '安葬', banjia: '入宅' }[ev]} ${r.n}（升 ${r.up}、降 ${r.dn}；跌出可用 ${r.out}${r.into ? `、进入可用 ${r.into}` : ''}；触发 ${r.trig}）${JSON.stringify(r.dir)} 例：${r.ex.join('，')}`);
  }
  console.log(`## ${name}\n合计 综合 ${tot.n} 山×日（升 ${tot.up}、降 ${tot.dn}；其中跌出可用 ${tot.out}）\n  ${line.join('\n  ')}`);
}

// ---------- 纳音、山家墓运（照 B090 s7_impact.py；纳音取 lunar-javascript，与书表三十组同）
const nayin = (gz: string) => (LunarUtil.NAYIN as Record<string, string>)[gz].slice(-1);
const HF: Record<string, string> = Object.fromEntries(S(B90)['五家五行']['表'].map((r: any) => [r['山'], r['洪範五行']]));
const MU: Record<string, string> = S(B90)['山家墓運']['墓'];
const WUHU: Record<string, string> = S(B90)['山家墓運']['五虎遁'];
const WUSHU: Record<string, string> = Object.fromEntries([...GAN].map((g, i) => [g, '甲丙戊庚壬'[i % 5]]));
const JQ = new Map<number, Record<string, string>>();
const jq = (y: number, n: string) => { if (!JQ.has(y)) { const t = Solar.fromYmd(y, 6, 1).getLunar().getJieQiTable(); JQ.set(y, Object.fromEntries(Object.entries(t).map(([k, v]: any) => [k, v.toYmd()]))); } return JQ.get(y)![n]; };
const afterDz = (ds: string) => { const y = +ds.slice(0, 4); return ds >= jq(y, 'DONG_ZHI') || ds < jq(y, '立春'); };
const muyun = (shan: string, ygan: string, dza: boolean) => {
  const m = MU[HF[shan]];
  if (m === '丑' && !dza) return GAN[(GAN.indexOf(WUSHU[ygan]) + 1) % 10] + '丑';
  return GAN[(GAN.indexOf(WUHU[ygan]) + ((ZHI.indexOf(m) - 2 + 12) % 12)) % 10] + m;
};
console.assert(muyun('乾', '癸', true) === '乙丑' && muyun('子', '甲', false) === '戊辰', '墓运例');
const muNy = (f: any, shan: string) => nayin(muyun(shan, f.yearGan, afterDz(f.date)));
const yueKe = (f: any, shan: string) => ke(nayin(f.monthGanzhi), muNy(f, shan));
const riKe = (f: any, shan: string) => ke(nayin(f.ganzhi), muNy(f, shan));
const shiKe = (f: any, shan: string) => [...ZHI].map((hz, i) => ke(nayin(hourGan(f.gan, i) + hz), muNy(f, shan)));

// ---------- B091 卷七紫白、三煞、官鬼、吊替、消灭（照 wh-b3 B091 yingxiang.ts）
const FEI = ['中', '乾', '兑', '艮', '离', '坎', '坤', '震', '巽'];
const WUSHI_STAR: Record<string, number> = { 甲辰: 3, 乙巳: 2, 丙午: 1, 丁未: 9, 戊申: 8, 己酉: 7 }; // shortcut: 只列 2024–2029
const STAR_WX = ['', '水', '土', '木', '木', '土', '金', '金', '土', '火'];
const GONG_WX: Record<string, string> = { 乾: '金', 兑: '金', 艮: '土', 坤: '土', 离: '火', 坎: '水', 震: '木', 巽: '木' };
const BENGONG: Record<number, string> = { 1: '坎', 2: '坤', 3: '震', 4: '巽', 6: '乾', 7: '兑', 8: '艮', 9: '离' };
const zibaiOf = (yg: string, shan: string) => { const c = WUSHI_STAR[yg], g = GONG[shan]; const s = ((c - 1 + FEI.indexOf(g)) % 9) + 1; if (s === 5) return '五黄'; if (BENGONG[c] === g) return '暗建'; const sw = STAR_WX[s], gw = GONG_WX[g]; return sw === gw ? '旺' : SHENG[sw] === gw ? '生' : SHENG[gw] === sw ? '退' : KE[sw] === gw ? '煞' : '死'; };
const SANSHA: Record<string, string> = { 寅午戌: '亥子丑', 申子辰: '巳午未', 亥卯未: '申酉戌', 巳酉丑: '寅卯辰' };
const sanshaOf = (z: string) => SANSHA[Object.keys(SANSHA).find((k) => k.includes(z))!];
const NAJIA: Record<string, string> = { 乾: '乾甲', 坤: '坤乙', 艮: '艮丙', 巽: '巽辛', 坎: '子癸申辰', 离: '午壬寅戌', 震: '卯庚亥未', 兑: '酉丁巳丑' };
const BASHA: Record<string, string[]> = { 坎: ['戊辰', '戊戌'], 坤: ['乙卯'], 震: ['庚申'], 巽: ['辛酉'], 乾: ['壬午'], 兑: ['丁巳'], 艮: ['丙寅'], 离: ['己亥'] };
const XIAOMIE: [number, number, string, string, string][] = [[3, 7, '庚', '坤', '庚子'], [8, 12, '丁', '震', '丁卯'], [13, 17, '甲', '兑', '甲辰'], [18, 22, '辛', '乾', '辛丑'], [23, 27, '丙', '巽', '丙午'], [28, 2, '乙', '艮', '乙卯']];
const inSeg = (d: number, a: number, b: number) => (a <= b ? d >= a && d <= b : d >= a || d <= b);
const daoShan = (p: string, shan: string) => JIAZI[(JIAZI.indexOf(p) + FEI.indexOf(GONG[shan])) % 60];
const jinshen = (yg: string) => [...ZHI].filter((z) => '庚辛'.includes(GAN[(GAN.indexOf(WUHU[yg]) + ((ZHI.indexOf(z) - 2 + 12) % 12)) % 10])).join('');
const xmOf = (f: any, shan: string) => { const xm = XIAOMIE.find(([a, b, g]) => inSeg(Math.abs(f.lunarDay), a, b) && g === f.gan); return xm && NAJIA[xm[3]].includes(shan) ? xm : null; };

// ---------- B089 卷十二（照 wh-b3 B089 yingxiang.ts）
const ZYF: Record<string, string[]> = S(J12).shensha[5].值;
const GUA_SHAN: Record<string, string> = { 坎: '子', 离: '午', 震: '卯', 兑: '酉', 乾: '乾', 坤: '坤', 艮: '艮', 巽: '巽' };
const yinfu = (g: string, shan: string) => ZYF[g].map((x) => GUA_SHAN[x]).includes(shan);
const WUJI: Record<string, string[]> = S(J12).shensha[9].值;
const LIGUANG: Record<string, string[]> = S(J12).shensha[13].值;
const MAQIAN: Record<string, string> = S(J12).shensha[27].值;
const LUOSHU = ['', '坎', '坤', '震', '巽', '中', '乾', '兑', '艮', '离'];
const backFly = (start: number, m: number) => ((((start - 1 - (m - 1)) % 9) + 9) % 9) + 1;
const fwdFly = (start: number, m: number) => ((start - 1 + (m - 1)) % 9) + 1;
const djBook = (f: any) => LUOSHU[backFly('甲庚丁癸'.includes(f.yearGan) ? 8 : '乙辛戊'.includes(f.yearGan) ? 5 : 2, f.monthNo)];
const djXj = (f: any) => LUOSHU[backFly('子午卯酉'.includes(f.yearZhi) ? 8 : '辰戌丑未'.includes(f.yearZhi) ? 5 : 2, f.monthNo)];
const xiaoer = (f: any) => LUOSHU[fwdFly('子寅辰午申戌'.includes(f.yearZhi) ? 5 : 9, f.monthNo)];
// B069 戊己都天（照 wh-b9 B069 impact.ts B05）
const DUTIAN: Record<string, string> = { 甲: '辰巳巽', 己: '辰巳巽', 乙: '子寅丑卯甲', 庚: '子寅丑卯甲', 丙: '戌亥乾', 辛: '戌亥乾', 丁: '申酉庚', 壬: '申酉庚', 戊: '午未丁', 癸: '午未丁' };

const want = new Set(process.argv.slice(2));
const on = (q: string) => !want.size || want.has(q);
const ZZ: ('xiuzao' | 'anzang')[] = ['xiuzao', 'anzang'];

if (on('Q05')) {
  // 自检：月克触发数应同 B090 s7_impact.py（6047 山×日）
  let n = 0; for (const d of DAYS) for (const s of SHAN) if (yueKe(F(d), s)) n++;
  console.log('Q05 月克触发（山×日，24 山）', n);
  run('Q05-A 月克山家降一等（不论有制）', ZZ, (f, s) => yueKe(f, s));
}
if (on('Q06')) {
  let hours = 0, days = 0, rk = 0;
  for (const d of DAYS) for (const s of SHAN) { const f = F(d); const h = shiKe(f, s).filter(Boolean).length; hours += h; if (h) days++; if (riKe(f, s)) rk++; }
  console.log(`Q06 触发：日克 ${rk} 山×日；时克 ${hours} 山×时辰、${days} 山×日至少一个时辰`);
  // A：新安葬时克的时辰判凶——日子等级只经「这件事的时段里没有能用的时辰，最多算平」间接变
  const hk = { hours: (f: any, ev: string, zhu: any, hs: any[]) => { if (ev !== 'anzang' || !zhu?.fen) return; const k = shiKe(f, zhu.fen); hs.forEach((h: any) => { const i = ZHI.indexOf(h.zhi); if (i >= 0 && k[i] && !/凶/.test(h.verdict)) h.verdict = '凶'; }); } };
  run('Q06-A 新安葬时克时辰判凶（经「时段里没有能用的时辰最多算平」影响日子）', ['anzang'], (f, s) => shiKe(f, s).some(Boolean), hk);
}
if (on('Q07')) {
  const wa = (f: any, s: string) => ['五黄', '暗建'].includes(zibaiOf(f.yearGanzhi, s));
  const w5 = (f: any, s: string) => zibaiOf(f.yearGanzhi, s) === '五黄';
  run('Q07-A 竖造五黄、暗建（B091 C30 口径）降一等', ['xiuzao'], wa);
  run('Q07-B 竖造、安葬五黄、暗建都降一等', ZZ, wa);
  run('Q07 参考：只五黄（不含暗建）降一等', ZZ, w5);
}
if (on('Q08')) run('Q08-A 日家三煞到坐山降一等', ZZ, (f, s) => sanshaOf(f.zhi).includes(SZ[s]));
if (on('Q09')) {
  run('Q09-A 戊己杀占山降一等（B089 卷十二起例）', ZZ, (f, s) => WUJI[f.yearGan].includes(SZ[s]));
  run('Q09 参考：金神七煞占山降一等（B091 C12b 口径）', ZZ, (f, s) => jinshen(f.yearGan).includes(SZ[s]));
  run('Q09 参考：戊己都天占山降一等（B069 B05 口径）', ZZ, (f, s) => DUTIAN[f.yearGan].includes(s));
}
if (on('Q10')) {
  run('Q10-A 大月建（协纪，年支起）占山降一等', ZZ, (f, s) => djXj(f) === GONG[s]);
  run('Q10-B 大月建（本书，年干起）占山降一等', ZZ, (f, s) => djBook(f) === GONG[s]);
}
if (on('Q11')) run('Q11-A 小儿杀占山，修造降一等', ['xiuzao'], (f, s) => xiaoer(f) === GONG[s]);
if (on('Q12')) {
  run('Q12-B 月正阴符降一等', ZZ, (f, s) => yinfu(f.monthGanzhi[0], s));
  run('Q12-B 日正阴符降一等', ZZ, (f, s) => yinfu(f.gan, s));
  run('Q12-B 月、日正阴符都降一等（合算，同天两样各降一等）', ZZ, (f, s) => yinfu(f.monthGanzhi[0], s) || yinfu(f.gan, s), () => ({ post: (x: any) => { const s = x.zhu?.shan ?? x.zhu?.fen; let t = x.tier; if (yinfu(x.f.monthGanzhi[0], s)) t = down(t); if (yinfu(x.f.gan, s)) t = down(t); return t; } }));
}
if (on('Q19')) run('Q19-A 马前六害占向降一等', ZZ, (f, s) => MAQIAN[f.yearZhi] === XIANG[s]);
if (on('Q20')) {
  const KU = SHAN.filter((s) => '辰戌丑未'.includes(SZ[s]));
  run('Q20-A 库山时冲坐向改只提醒（日子等级只经「时段里没有能用的时辰」变）', ['xiuzao', 'anzang', 'banjia'], (f, s) => f.zhi !== ZHI[(ZHI.indexOf(SZ[s]) + 6) % 12], { kuFree: true }, KU);
}
if (on('Q34')) {
  const c01 = (f: any, s: string) => { const x = xmOf(f, s); return !!x && f.ganzhi === x[4]; };
  const c02 = (f: any, s: string) => BASHA[GONG[s]].includes(f.ganzhi);
  const c20 = (f: any, s: string) => BASHA[GONG[s]].includes(daoShan(f.ganzhi, s));
  run('Q34-A C01 消灭日尤忌干支降一等', ZZ, c01);
  run('Q34 参考：C01 整段消灭日都降一等', ZZ, (f, s) => !!xmOf(f, s));
  run('Q34-A C02 八山官鬼干支（日柱）降一等', ZZ, c02);
  run('Q34-A C20 九宫吊替八煞归宫（日柱）降一等', ZZ, c20);
  run('Q34-A 三条合算（同一天几条只降一等）', ZZ, (f, s) => c01(f, s) || c02(f, s) || c20(f, s));
}
if (on('Q53')) {
  const win = new Set<string>();
  for (const e of S(ECL).list) {
    if (!e.vis.includes('Asia/Shanghai')) continue;
    const bj = new Date(Date.parse(e.peak) + 8 * 3600e3);
    const d0 = Solar.fromYmd(bj.getUTCFullYear(), bj.getUTCMonth() + 1, bj.getUTCDate());
    for (let k = 1; k <= 7; k++) { const d = d0.next(k).toYmd(); if (d >= '2025-01-01' && d <= '2028-12-31') win.add(d); }
  }
  let n = 0, dn = 0, out = 0; const by: Record<string, number> = {};
  for (const ev of ZZ) for (const d of win) { const a = baseOf(ev, d), b = down(a); if (a !== b) { n++; dn++; by[ev] = (by[ev] ?? 0) + 1; if (good(a) && !good(b)) out++; } }
  console.log(`## Q53-B 日月食后七日（上海能见）竖造、安葬降一等（不填坐山，事×日）\n窗口 ${win.size} 天；综合 ${n} 事×日（升 0、降 ${dn}；其中跌出可用 ${out}）${JSON.stringify(by)}`);
}
if (on('Q54')) {
  const LISHI: Record<string, string> = { 寅: '巽', 卯: '巽', 辰: '巽', 巳: '坤', 午: '坤', 未: '坤', 申: '乾', 酉: '乾', 戌: '乾', 亥: '艮', 子: '艮', 丑: '艮' };
  const hit: string[] = []; for (let y = 2025; y <= 2043; y++) { const z = ZHI[(y - 4) % 12]; if (wuhuangGong(y) === LISHI[z]) hit.push(`${y}${GAN[(y - 4) % 10]}${z}`); }
  console.log(`## Q54 五黄会力士年份（2025–2043）：${hit.join('、')}；2025–2028 内 ${hit.filter((h) => +h.slice(0, 4) <= 2028).length} 年`);
}
if (on('Q70')) run('Q70-B 李广箭（八干山年月日支见刃）降一等', ZZ, (f, s) => !!LIGUANG[s]?.length && [f.yearZhi, f.monthZhi, f.zhi].some((z) => LIGUANG[s].includes(z)));
