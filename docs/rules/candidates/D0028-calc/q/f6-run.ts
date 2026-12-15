// F6：1.30.0／1.31.0 AI 推定、未做待裁与刀砧——「维持」（基线做法）对「备选」逐日实算综合等级差别。
// 每个（事，日[，生肖／生年])先按现行（__F6 关）算一次，再按备选（__F6 开或综合钩子）算一次，比较；2025-01-01～2028-12-31。
// 开关在 app-F6/server/b050.ts（标「F6 试算开关」）；用法：./run.sh q/f6-run.ts <题号…>（Q92 要单独一个进程跑，时辰缓存不分开关）
import { DAYS, F, LABEL, TIERS, good, down, veto, BRIDES, tierWith, IDS, type EventId, type Couple, type Zhu, type Hooks } from '../lib-F6';
import { sanOf, sanji } from '../app-F6/server/b050';
import { hunFolk, SANSHA } from '../app-F6/server/yuxiaji';
import { eclipseOn, BEIJING } from '../app-F6/server/astro';
import S2J from '../app-F6/server/data/B050-s2-jiaqu.json';
const G = globalThis as any;
type Opt = { couples?: (Couple | undefined)[]; zhus?: (Zhu | undefined)[]; trig?: (f: any, ev: EventId, c?: Couple, z?: Zhu) => boolean; hooks?: Hooks };
function run(tag: string, sw: Record<string, any>, evs: EventId[], o: Opt = {}) {
  const r = { n: 0, up: 0, dn: 0, out: 0, into: 0, byEv: {} as Record<string, string>, dir: {} as Record<string, number>, ex: [] as string[] };
  const per: Record<string, [number, number, number]> = {};
  for (const ev of evs) for (const c of o.couples ?? [undefined]) for (const z of o.zhus ?? [undefined]) for (const d of DAYS) {
    const f = F(d);
    if (o.trig && !o.trig(f, ev, c, z)) continue;
    G.__F6 = undefined; const a = tierWith(null, ev, d, c, z);
    G.__F6 = sw; const b = tierWith(o.hooks ?? null, ev, d, c, z); G.__F6 = undefined;
    if (a === b) continue;
    const w = TIERS.indexOf(b) > TIERS.indexOf(a);
    r.n++; w ? r.dn++ : r.up++;
    const p = (per[LABEL[ev]] ??= [0, 0, 0]); p[0]++; if (w) p[2]++; else p[1]++;
    if (good(a) && !good(b)) r.out++; if (!good(a) && good(b)) r.into++;
    r.dir[`${a}→${b}`] = (r.dir[`${a}→${b}`] ?? 0) + 1;
    if (r.ex.length < 3) r.ex.push(`${LABEL[ev]}${c?.bride ? `(女${c.brideGz ?? c.bride})` : ''}${z?.gz ? `(${z.gz})` : ''} ${d} ${a}→${b}`);
  }
  const ev = Object.entries(per).map(([k, [n, u, dd]]) => `${k} ${n}（升 ${u}、降 ${dd}）`).join('、');
  console.log(`${tag}\t综合 ${r.n}（升 ${r.up}、降 ${r.dn}；其中跌出可用 ${r.out}${r.into ? `、进入可用 ${r.into}` : ''}）\t${ev}\t${JSON.stringify(r.dir)}\t${r.ex.join('；')}`);
}
const H = (fn: (ev: string, n: string, f: any, act: string, also: any, it: any) => string | undefined) => ({ hook: (ev: string, it: any, f: any, act: string, also: any) => fn(ev, it.name, f, act, also, it) });
const CHULAN: EventId[] = ['majiu', 'niulan', 'zhujuan', 'qinshe', 'yangzhan'];
const YG = [[13], [11], [9], [7], [5], [3], [1, 29], [27], [25], [23], [21], [19]];
const ygDay = (f: any) => YG[f.monthNo - 1].includes(f.lunarDay) || YG[Math.abs(f.lunarMonth) - 1].includes(f.lunarDay);
const SAN3: Record<string, string> = { 申: '巳午未', 子: '巳午未', 辰: '巳午未', 寅: '亥子丑', 午: '亥子丑', 戌: '亥子丑', 巳: '寅卯辰', 酉: '寅卯辰', 丑: '寅卯辰', 亥: '申酉戌', 卯: '申酉戌', 未: '申酉戌' };
const MU: Record<string, string> = { 申: '辰', 子: '辰', 辰: '辰', 寅: '戌', 午: '戌', 戌: '戌', 巳: '丑', 酉: '丑', 丑: '丑', 亥: '未', 卯: '未', 未: '未' };
const JZ = Array.from({ length: 60 }, (_, i) => '甲乙丙丁戊己庚辛壬癸'[i % 10] + '子丑寅卯辰巳午未申酉戌亥'[i % 12]);
const GZ12 = JZ.slice(0, 12); // 每个生肖取一个代表干支（甲子、乙丑……乙亥）
const FUXING = (S2J as any).fuxing;
const B12 = { couples: BRIDES };
const T: Record<string, () => void> = {
  Q83: () => run('Q83-B 木马天火朱雀巽四离绝两事都算', { q83: 1 }, ['famu', 'jiama']),
  Q84: () => run('Q84-B 搬家往亡归忌气往亡另照三级', { q84: 1 }, ['banjia']),
  Q85: () => run('Q85-B 牛神在栏俗忌降一等', H((ev, n) => (n === '牛神在栏' ? 'down' : undefined)), ['niulan']),
  Q86: () => run('Q86-B 杨公忌只本书说也再降一等', { q86: 1 }, IDS, { trig: ygDay }),
  Q87: () => run('Q87-B 剋择表杨公忌改按农历月', { q87: 1 }, IDS, { trig: ygDay }),
  Q89: () => run('Q89-B 六畜瘦日全部畜栏算同说', H((ev, n, f, act) => (n === '六畜瘦日' && act === 'down' ? 'veto' : undefined)), CHULAN),
  Q90: () => run('Q90-B 伐木拆屋正四废照三级', H((ev, n, f, act, also, it) => ((ev === 'famu' || ev === 'chaiwu') && n === '正四废' ? sanji(sanOf(it.grade)!, also) : undefined)), ['famu', 'chaiwu']),
  Q90t: () => run('Q90-附 理发剃胎头正四废照三级', H((ev, n, f, act, also, it) => ((ev === 'titou' || ev === 'titai') && n === '正四废' ? sanji(sanOf(it.grade)!, also) : undefined)), ['titou', 'titai']),
  Q91: () => run('Q91-B 盖屋冬甲寅八风算同说', H((ev, n, f, act) => (n === '八风日' && f.ganzhi === '甲寅' && f.monthNo >= 10 && act === 'down' ? 'veto' : undefined)), ['gaiwu']),
  Q92: () => run('Q92-A 造船修船雷兵时判凶（日等级）', { q92: 1 }, ['zaochuan']),
  Q96: () => run('Q96-B 开池塘仓库开业只本书说俗忌改只提醒', H((ev, n, f, act, also, it) => (['kaitang', 'cangku', 'kaiye'].includes(ev) && act === 'down' && !it.act ? 'note' : undefined)), ['kaitang', 'cangku', 'kaiye']),
  N01: () => run('N01-B 理发天瘟受死不算同说（只剃胎头算）', H((ev, n, f, act) => (ev === 'titou' && /^(天瘟日|受死日)$/.test(n) && act === 'veto' ? 'down' : undefined)), ['titou']),
  N02: () => run('N02-B 安床阳差阴错不算同说', H((ev, n, f, act) => (ev === 'anchuang' && /^(阳差日|阴错日)$/.test(n) && act === 'veto' ? 'down' : undefined)), ['anchuang']),
  N03a: () => run('N03-B1 裁衣真灭没日月食只提醒', H((ev, n) => (/^caiyi|caishouyi$/.test(ev) && /^(真灭没|日月食)$/.test(n) ? 'note' : undefined)), ['caiyi', 'caishouyi']),
  N03b: () => run('N03-B2 裁衣真灭没日月食不能用', H((ev, n) => (/^caiyi|caishouyi$/.test(ev) && /^(真灭没|日月食)$/.test(n) ? 'veto' : undefined)), ['caiyi', 'caishouyi']),
  N04: () => run('N04-B 嫁娶日月食按俗忌（只本书说降一等）', H((ev, n, f, act) => (ev === 'jiaqu' && n === '日月食' && act === 'veto' ? 'down' : undefined)), ['jiaqu'], { ...B12, trig: (f) => eclipseOn(f.date, BEIJING).length > 0 }),
  N05: () => run('N05-B 嫁娶人民离只本书说降一等', H((ev, n, f, act) => (ev === 'jiaqu' && n === '人民离' && act === 'veto' ? 'down' : undefined)), ['jiaqu'], { ...B12, trig: (f) => f.ganzhi === '戊申' || f.ganzhi === '己酉' }),
  N06a: () => run('N06-B ⑥裁衣开星日俗忌降一等', H((ev, n) => (/^caiyi|caishouyi$/.test(ev) && n === '开星日' ? 'down' : undefined)), ['caiyi', 'caishouyi']),
  N06b: () => run('N06-B ⑦订婚荒芜日季月降一等', H((ev, n, f) => (ev === 'dinghun' && n === '荒芜日' && f.monthNo % 3 === 0 ? 'down' : undefined)), ['dinghun']),
  N06c: () => run('N06-B ⑧安床卧尸离巢降一等', H((ev, n) => (ev === 'anchuang' && /^(卧尸日|离巢日)$/.test(n) ? 'down' : undefined)), ['anchuang']),
  N07: () => run('N07-B 冠笄火星只提醒', H((ev, n) => (ev === 'guanji' && n === '火星日' ? 'note' : undefined)), ['guanji']),
  N08a: () => run('N08-B 理发剃胎头十五（人神）只提醒', H((ev, n) => (n === '人神日' ? 'note' : undefined)), ['titou', 'titai']),
  N08b: () => run('N08-B 理发剃胎头建日只提醒', H((ev, n) => (n === '月建日' ? 'note' : undefined)), ['titou', 'titai']),
  N09: () => run('N09-B 纳婿周堂（收养入赘）只提醒', H((ev, n) => (n === '纳婿周堂值夫' ? 'note' : undefined)), ['yangzi']),
  N10a: () => run('N10-B 嫁娶三杀取三支（降一等）', { x: 1 }, ['jiaqu'], { ...B12, trig: (f, ev, c) => SAN3[c!.bride!].includes(f.zhi) && SANSHA[c!.bride!] !== f.zhi, hooks: { post: (x) => (!x.b5.veto.length && !x.b5.down.length ? down(x.tier) : undefined) } }),
  N10b: () => run('N10-B 订婚（填女方生肖）三杀取三支（不能用）', { x: 1 }, ['dinghun'], { ...B12, trig: (f, ev, c) => SAN3[c!.bride!].includes(f.zhi) && SANSHA[c!.bride!] !== f.zhi, hooks: { post: (x) => veto(x.tier) } }),
  N11: () => run('N11-B ①正冲夫星照大忌（嫁娶，60 女命）', { x: 1 }, ['jiaqu'], { couples: JZ.map((g) => ({ bride: g[1], brideGz: g })), trig: (f, ev, c) => FUXING.nv.正冲夫星[c!.brideGz![0]] === f.ganzhi, hooks: { post: (x) => veto(x.tier) } }),
  N12a: () => run('N12-B 吞胎年降一等（嫁娶 12 生肖）', { x: 1 }, ['jiaqu'], { ...B12, trig: (f, ev, c) => hunFolk(f, c!).some((s) => /吞胎/.test(s)), hooks: { post: (x) => down(x.tier) } }),
  N12b: () => run('N12-B 裁寿衣三合入墓降一等（本人 12 生肖各一干支）', { x: 1 }, ['caishouyi'], { zhus: GZ12.map((g) => ({ gz: g }) as Zhu), trig: (f, ev, c, z) => MU[z!.gz![1]] === f.zhi, hooks: { post: (x) => down(x.tier) } }),
  N14: () => run('N14-B 刀砧冬月按核定读「申、酉」', { n14: 1 }, CHULAN),
};
for (const k of process.argv.slice(2)) T[k]();
