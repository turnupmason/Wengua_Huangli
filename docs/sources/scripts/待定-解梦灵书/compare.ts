/**
 * 《解梦灵书》（待定编号）择日表与现行判定逐日比对，2025-01-01 至 2028-12-31。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。
 *
 * 用法（在 apps/huangli 下，用其 node_modules）：
 *   npx tsx ../../docs/sources/scripts/待定-解梦灵书/compare.ts [--json]
 * 读 docs/sources/data/待定-解梦灵书-zeri.json；判定调 server/yuxiaji.ts 的 judge（《玉匣记》专项，规则集现行版）。
 * 月份：灵书「正月」等按节气月（DayFacts.monthNo）读，与现行 byMonth 表同；按农历日的表按农历月（|lunarMonth|）读。
 * 口径：A＝灵书列为吉日而现行判「忌」；B＝现行判吉（吉、上吉）而灵书不列；同吉＝两边都吉。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { dayFacts, judge, type DayFacts } from '../../../../apps/huangli/server/yuxiaji';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
import { TIERS, type ZongTier } from '../../../../apps/huangli/src/domain/almanacShared';

const ROOT = resolve(__dirname, '../../../..');
const Z = JSON.parse(readFileSync(resolve(ROOT, 'docs/sources/data/待定-解梦灵书-zeri.json'), 'utf8'));
const T = Object.fromEntries(Z.tables.map((t: { id: string }) => [t.id, t]));
const M12 = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];

const days: DayFacts[] = [];
for (let d = new Date(Date.UTC(2025, 0, 1)); d <= new Date(Date.UTC(2028, 11, 31)); d.setUTCDate(d.getUTCDate() + 1)) days.push(dayFacts(d.toISOString().slice(0, 10)));

type Pick = (f: DayFacts) => boolean;
const byMonth = (id: string): Pick => (f) => (T[id].cells[M12[f.monthNo - 1]] as string[]).includes(f.ganzhi);
const list = (id: string): Pick => (f) => (T[id].list as string[]).includes(f.ganzhi);
const any = (...ps: Pick[]): Pick => (f) => ps.some((p) => p(f));
const lm = (f: DayFacts) => M12[Math.abs(f.lunarMonth) - 1];

const rows: Record<string, unknown>[] = [];
function cmp(tag: string, lingshu: Pick, ev: Parameters<typeof judge>[0]) {
  let a = 0, a1 = 0, b = 0, both = 0, ls = 0;
  const aEx: string[] = [], bEx: string[] = [];
  for (const f of days) {
    const L = lingshu(f);
    const j = judge(ev, f.date, undefined, f);
    const cur = j.level !== '忌';
    // A1：现行只因「不在某篇之列」而忌（灵书若作另一份吉日表，这些天会翻成可用）
    if (L && !cur && j.ji.every((x) => x.includes('之列'))) a1++;
    if (L) ls++;
    if (L && !cur) { a++; if (aEx.length < 3) aEx.push(`${f.date}${f.ganzhi}`); }
    if (!L && cur) { b++; if (bEx.length < 3) bEx.push(`${f.date}${f.ganzhi}`); }
    if (L && cur) both++;
  }
  rows.push({ tag, ev, lingshuDays: ls, A: a, A1: a1, B: b, both, aEx, bEx });
}

// 吉日表对现行同类事项
cmp('逐月出行吉日', byMonth('chuxing'), 'chuxing');
cmp('逐月行船吉日', byMonth('xingchuan'), 'xingchuan');
cmp('立契交易吉日', list('qiyue'), 'qiyue');
cmp('開倉庫店吉日→开业', list('kaicang'), 'kaiye');
cmp('開倉庫店吉日→仓库', list('kaicang'), 'cangku');
cmp('修造動土吉日→动土', list('xiuzao'), 'dongtu');
cmp('修造動土吉日→修造', list('xiuzao'), 'xiuzao');
cmp('架屋吉日→竖柱', list('jiawu'), 'shuzhu');
cmp('架屋吉日→上梁', list('jiawu'), 'shangliang');
cmp('蓋屋吉日', list('gaiwu'), 'gaiwu');
cmp('拆屋吉日', any(list('chaiwu'), (f) => '建除破'.includes(f.jianchu)), 'chaiwu');
cmp('作門吉日→安门', list('zuomen'), 'anmen');
cmp('穿井吉日', list('chuanjing'), 'chuanjing');
cmp('開廁吉日→作厕', any(list('kaice'), (f) => f.jianchu === '平'), 'zuoce');
cmp('剃頭吉日', (f) => (T.titou.list as string[]).includes(f.ganzhi) && !'建破'.includes(f.jianchu) && f.gan !== '丁' && f.lunarDay !== 15, 'titou');
const XITOU_BAD = new Set(['短命', '官事', '落髮', '損容', '多〔石?〕', '大凶', '黑面', '招盜', '大空', '貧窮', '多病', '口舌', '損子', '爭鬪', '招鬼']);
cmp('洗頭吉凶日→洗头沐浴', (f) => !XITOU_BAD.has(T.xitou.cells[String(f.lunarDay)]), 'muyu');
cmp('造酒吉日', any(list('zaojiu'), (f) => '滿成開'.includes(f.jianchu)), 'zaojiu');
cmp('放債＋出財吉日→借出', any(list('fangzhai'), list('chucai')), 'jiechu');
cmp('收債＋納財吉日→收账', any((f) => T.shouzhai.cells['春春春夏夏夏秋秋秋冬冬冬'[f.monthNo - 1]] === f.zhi, list('nacai')), 'shoucai');
for (const ev of ['maoniu', 'maima', 'maizhu', 'maiqin'] as const)
  cmp(`六畜肥日（且非瘦日、破群）→${ev}`, (f) => T.chufei.cells[M12[f.monthNo - 1]] === f.zhi && T.choushou.cells[M12[f.monthNo - 1]] !== f.zhi && !(T.poqun.list as string[]).includes(f.ganzhi), ev);

// 忌日表：灵书说忌而现行不忌（C），只数与现行不同的日子
function ji(tag: string, hit: Pick, ev: Parameters<typeof judge>[0], already: (f: DayFacts, j: ReturnType<typeof judge>) => boolean) {
  let c = 0, hitN = 0;
  const ex: string[] = [];
  for (const f of days) {
    if (!hit(f)) continue;
    hitN++;
    const j = judge(ev, f.date, undefined, f);
    if (j.level !== '忌' && !already(f, j)) { c++; if (ex.length < 4) ex.push(`${f.date}（农历${Math.abs(f.lunarMonth)}月${f.lunarDay}）`); }
  }
  rows.push({ tag, ev, hit: hitN, C: c, ex });
}
const has = (s: string) => (_f: DayFacts, j: ReturnType<typeof judge>) => [...j.ji, ...j.cautions].some((x) => x.includes(s));
ji('龍神行日（灵书）→乘船', (f) => (T.longshen.cells[lm(f)] as number[]).includes(f.lunarDay), 'xingchuan', has('龙神'));
ji('增天翻地覆時：出行（只关时辰，日子不计）', () => false, 'chuxing', () => true);
ji('往亡日→出行', (f) => T.wangwang.cells[M12[f.monthNo - 1]] === f.zhi, 'chuxing', has('往亡'));
ji('楊公忌日→出行', (f) => (T.yanggong.cells[lm(f)] as number[]).includes(f.lunarDay), 'chuxing', has('杨公'));
ji('天賊日（灵书七月寅）→拆屋', (f) => T.tianzei.cells[M12[f.monthNo - 1]] === f.zhi, 'chaiwu', has('天贼'));
ji('長短星（灵书）→签约', (f) => [...T.changxing.cells[lm(f)], ...T.duanxing.cells[lm(f)]].includes(f.lunarDay), 'qiyue', has('长短星'));
ji('赤口日→签约', (f) => (T.chikou.cells[lm(f)] as number[]).includes(f.lunarDay), 'qiyue', has('赤口'));
ji('天地荒蕪→签约', (f) => T.huangwu.cells[M12[f.monthNo - 1]] === f.zhi, 'qiyue', has('荒'));
ji('債不日（大月3/11/19/27，小月2/10/18/26）→借出', (f) => (f.lunarMonthDays === 30 ? [3, 11, 19, 27] : [2, 10, 18, 26]).includes(f.lunarDay), 'jiechu', has('债'));
ji('債不日→分家', (f) => (f.lunarMonthDays === 30 ? [3, 11, 19, 27] : [2, 10, 18, 26]).includes(f.lunarDay), 'fenjia', has('债'));
ji('四不祥日→上任', (f) => [4, 7, 16, 19].includes(f.lunarDay), 'shangren', has('四不祥'));
ji('天敗六不成→动土', (f) => T.tianbai.cells[M12[f.monthNo - 1]] === f.zhi, 'dongtu', () => false);
ji('五鬼空亡時→（只关时辰）', () => false, 'dongtu', () => true);
ji('六畜瘦日→买牛', (f) => T.choushou.cells[M12[f.monthNo - 1]] === f.zhi, 'maoniu', () => false);
ji('破群日→买牛', list('poqun'), 'maoniu', () => false);

// 反向：现行忌而灵书不忌（只因该项）
function rev(tag: string, curHit: (j: ReturnType<typeof judge>) => boolean, lsHit: Pick, ev: Parameters<typeof judge>[0]) {
  let n = 0, only = 0;
  const ex: string[] = [];
  for (const f of days) {
    const j = judge(ev, f.date, undefined, f);
    if (!curHit(j) || lsHit(f)) continue;
    n++;
    if (j.ji.length === 1) { only++; if (ex.length < 4) ex.push(`${f.date}（农历${Math.abs(f.lunarMonth)}月${f.lunarDay}）`); }
  }
  rows.push({ tag, ev, curOnly: n, onlyReason: only, ex });
}
for (const ev of ['maima', 'maizhu', 'maiqin'] as const) ji(`六畜瘦日→${ev}`, (f) => T.choushou.cells[M12[f.monthNo - 1]] === f.zhi, ev, () => false);
ji('洗頭凶日（灵书十五个凶日）→洗头沐浴', (f) => XITOU_BAD.has(T.xitou.cells[String(f.lunarDay)]), 'muyu', () => false);
ji('大小空亡（灵书）→签约', (f) => [...T.dakong.cells[lm(f)], ...T.xiaokong.cells[lm(f)]].includes(f.lunarDay), 'qiyue', has('空亡'));
ji('大小空亡（灵书）→开业', (f) => [...T.dakong.cells[lm(f)], ...T.xiaokong.cells[lm(f)]].includes(f.lunarDay), 'kaiye', has('空亡'));
ji('剃頭忌建破丁日十五（灵书）→理发剃头', (f) => '建破'.includes(f.jianchu) || f.gan === '丁' || f.lunarDay === 15, 'titou', has('鳌头'));

// 同名吉日表：灵书干支与现行《玉匣记》篇所列干支（从 judge 的「某日在《…》之列」反推）比
function listDiff(tag: string, id: string, ev: Parameters<typeof judge>[0]) {
  const cur = new Set<string>();
  for (const f of days) if (judge(ev, f.date, undefined, f).reasons.some((r) => r.startsWith(`${f.ganzhi}日在《`))) cur.add(f.ganzhi);
  const ls = new Set<string>(T[id].list);
  const onlyL = [...ls].filter((g) => !cur.has(g)), onlyC = [...cur].filter((g) => !ls.has(g));
  // 若照灵书改表：onlyL 日现行只因「不在之列」而忌的会翻吉（up）；onlyC 日现行判吉的会翻忌（down）
  let up = 0, down = 0;
  for (const f of days) {
    if (!onlyL.includes(f.ganzhi) && !onlyC.includes(f.ganzhi)) continue;
    const j = judge(ev, f.date, undefined, f);
    if (onlyL.includes(f.ganzhi) && j.level === '忌' && j.ji.every((x) => x.includes('之列'))) up++;
    if (onlyC.includes(f.ganzhi) && j.level !== '忌') down++;
  }
  rows.push({ tag, ev, onlyLingshu: onlyL, onlyCurrent: onlyC, up, down });
}
listDiff('立契交易 表对表', 'qiyue', 'qiyue');
listDiff('蓋屋 表对表', 'gaiwu', 'gaiwu');
listDiff('穿井 表对表', 'chuanjing', 'chuanjing');
listDiff('拆屋 表对表（现行据《鳌头》）', 'chaiwu', 'chaiwu');
listDiff('造酒 表对表', 'zaojiu', 'zaojiu');
listDiff('出財放債 表对表', 'chucai', 'jiechu');
listDiff('納財 表对表', 'nacai', 'shoucai');
listDiff('修造動土→动土 表对表', 'xiuzao', 'dongtu');
listDiff('架屋→竖柱 表对表', 'jiawu', 'shuzhu');

rev('现行龙神会日、灵书不列→乘船', (j) => j.ji.some((x) => x.includes('龙神')), (f) => (T.longshen.cells[lm(f)] as number[]).includes(f.lunarDay), 'xingchuan');
rev('现行长短星、灵书不列→签约', (j) => j.ji.some((x) => x.includes('长短星')), (f) => [...T.changxing.cells[lm(f)], ...T.duanxing.cells[lm(f)]].includes(f.lunarDay), 'qiyue');

// ---------------- 综合等级（App 用户看到的等级）：11 条候选「若采纳」逐日重算，2025–2028
// 口径：server/zonghe.ts zongheOf（家庭不填资料）；时辰封顶「平」、剃胎头另判等 almanac.ts zongOf 的后处理不计（两边同样作用，只可能把差数压小）。
// shortcut: 「降一等」照 zonghe.ts 的 down（凶、大凶不再降）在 zongheOf 结果上加，若将来规则写进 zongheOf 内部（在相主扶山升等之前）个别日子可能差一等。
const down = (t: ZongTier): ZongTier => (TIERS.indexOf(t) <= TIERS.indexOf('平') ? TIERS[TIERS.indexOf(t) + 1] : t);
const ZCACHE = new Map<string, ZongTier>();
const zBase = (ev: Parameters<typeof judge>[0], f: DayFacts) => {
  const k = `${ev}|${f.date}`;
  if (!ZCACHE.has(k)) ZCACHE.set(k, zongheOf(f.date, ev, judge(ev, f.date, undefined, f).level, f).tier);
  return ZCACHE.get(k)!;
};
type Lv = '忌' | '吉' | '上吉';
/** 若采纳：hit 日降一等（提醒方案综合等级不变，计 0，另报若改降一等的变动）。 */
function zDown(tag: string, ev: Parameters<typeof judge>[0], hit: Pick) {
  let n = 0, chg = 0;
  const by: Record<string, number> = {};
  for (const f of days) {
    if (!hit(f)) continue;
    n++;
    const a = zBase(ev, f), b = down(a);
    if (a !== b) { chg++; by[`${a}→${b}`] = (by[`${a}→${b}`] ?? 0) + 1; }
  }
  rows.push({ tag: `综合｜${tag}`, ev, hit: n, ifNote: 0, ifDown: chg, by: Object.entries(by).map(([k, v]) => `${k}:${v}`) });
}
/** 若采纳：改《玉匣记》那一票的专项等级（newLevel 返回 null 表示不变），重算综合。 */
function zLevel(tag: string, ev: Parameters<typeof judge>[0], newLevel: (f: DayFacts, j: ReturnType<typeof judge>) => Lv | null) {
  let n = 0, chg = 0, up = 0, dn = 0;
  const by: Record<string, number> = {};
  for (const f of days) {
    const j = judge(ev, f.date, undefined, f);
    const lv = newLevel(f, j);
    if (!lv || lv === j.level) continue;
    n++;
    const a = zBase(ev, f), b = zongheOf(f.date, ev, lv, f).tier;
    if (a !== b) { chg++; TIERS.indexOf(b) < TIERS.indexOf(a) ? up++ : dn++; by[`${a}→${b}`] = (by[`${a}→${b}`] ?? 0) + 1; }
  }
  rows.push({ tag: `综合｜${tag}`, ev, levelChanged: n, zChanged: chg, up, down: dn, by: Object.entries(by).map(([k, v]) => `${k}:${v}`) });
}
const ZHAIBU: Pick = (f) => (f.lunarMonthDays === 30 ? [3, 11, 19, 27] : [2, 10, 18, 26]).includes(f.lunarDay);
const SHOU: Pick = (f) => T.choushou.cells[M12[f.monthNo - 1]] === f.zhi;
const KONG: Pick = (f) => [...T.dakong.cells[lm(f)], ...T.xiaokong.cells[lm(f)]].includes(f.lunarDay);
zDown('LS-01 債不日→借出钱款', 'jiechu', ZHAIBU);
zDown('LS-02 債不日→分家', 'fenjia', ZHAIBU);
zDown('LS-03 赤口→签约', 'qiyue', (f) => (T.chikou.cells[lm(f)] as number[]).includes(f.lunarDay));
zDown('LS-04 荒蕪→签约', 'qiyue', (f) => T.huangwu.cells[M12[f.monthNo - 1]] === f.zhi);
zDown('LS-05 大小空亡→签约', 'qiyue', KONG);
zDown('LS-06 大小空亡→开业', 'kaiye', KONG);
for (const ev of ['maoniu', 'maima', 'maizhu', 'maiqin'] as const) zDown(`LS-07 六畜瘦日→${ev}`, ev, SHOU);
zDown('LS-08 洗頭凶日→洗头沐浴', 'muyu', (f) => XITOU_BAD.has(T.xitou.cells[String(f.lunarDay)]));
// LS-09 龙神日换成灵书：灵书有、现行无的非忌日改忌；现行有、灵书无且龙神是唯一忌因的改吉
const LSD: Pick = (f) => (T.longshen.cells[lm(f)] as number[]).includes(f.lunarDay);
zLevel('LS-09 龍神日照灵书→乘船', 'xingchuan', (f, j) => {
  const cur = j.ji.some((x) => x.includes('龙神'));
  if (LSD(f) && !cur && j.level !== '忌') return '忌';
  if (!LSD(f) && cur && j.ji.length === 1) return '吉';
  return null;
});
// LS-10 长星六月照灵书初九：六月初九非忌改忌；六月初十长短星是唯一忌因的改吉
for (const ev of ['qiyue', 'shoucai', 'caiyi'] as const)
  zLevel(`LS-10 長星六月初九→${ev}`, ev, (f, j) => {
    if (Math.abs(f.lunarMonth) !== 6) return null;
    if (f.lunarDay === 9 && j.level !== '忌') return '忌';
    if (f.lunarDay === 10 && j.ji.length === 1 && j.ji[0].includes('长短星')) return '吉';
    return null;
  });
// LS-11 照灵书改吉日表（那一票）：灵书吉而现行只因不在之列忌的改吉；现行吉而灵书不列的改忌
const inList = (l: Pick): ((f: DayFacts, j: ReturnType<typeof judge>) => Lv | null) => (f, j) =>
  l(f) && j.level === '忌' && j.ji.every((x) => x.includes('之列')) ? '吉' : !l(f) && j.level !== '忌' ? '忌' : null;
zLevel('LS-11 逐月出行吉日→出行', 'chuxing', inList(byMonth('chuxing')));
zLevel('LS-11 逐月行船吉日→乘船', 'xingchuan', inList(byMonth('xingchuan')));
// 同名吉日表只换干支差（现行并入修井、造曲的不算异文：穿井、造酒不改）
const swapGz = (onlyL: string[], onlyC: string[]) => (f: DayFacts, j: ReturnType<typeof judge>): Lv | null =>
  onlyL.includes(f.ganzhi) && j.level === '忌' && j.ji.every((x) => x.includes('之列')) ? '吉' : onlyC.includes(f.ganzhi) && j.level !== '忌' ? '忌' : null;
for (const r of rows.filter((x) => String(x.tag).includes('表对表') && !/穿井|造酒/.test(String(x.tag))))
  zLevel(`LS-11 ${String(r.tag).replace(/ 表对表.*/, '')}`, r.ev as Parameters<typeof judge>[0], swapGz(r.onlyLingshu as string[], r.onlyCurrent as string[]));

if (process.argv.includes('--json')) console.log(JSON.stringify(rows, null, 1));
else for (const r of rows) console.log(Object.entries(r).map(([k, v]) => `${k}=${Array.isArray(v) ? v.join(',') : v}`).join('  '));
