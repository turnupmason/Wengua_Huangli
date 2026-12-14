/**
 * B014 段 j910（卷九、卷十 年月神煞）补齐候选对现行判定（规则集 1.29.0）的影响天数（只读调用 apps/huangli/server，不改代码）。
 * 运行（在 apps/huangli 下；本机 vite-node 载入失败，用 esbuild 打包）：
 *   node ../../docs/sources/scripts/B014-选择求真/s7_j910.build.mjs <草稿目录>
 *   （打包器只在草稿产物里给 xiangzhu.ts 的 YUE_SANSHA_EV 加 export，J910-09 用它算去掉月三煞否决后的等级）
 * 统计 2025-01-01 至 2028-12-31 共 1 461 天；候选编号见 docs/rules/candidates/B014-buqi-j910.md。
 * 计法同 s7_j4.ts：「天数」＝本书说法与现行可能不同的天数（改后可能变的上限），另给这些天现行专项、综合等级分布。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import { dayFacts, judge } from '../../../../apps/huangli/server/yuxiaji';
import { duizhaoOf } from '../../../../apps/huangli/server/duizhao';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
// @ts-expect-error 源文件未导出；s7_j910.build.mjs 打包时加 export
import { YUE_SANSHA_EV } from '../../../../apps/huangli/server/xiangzhu';
import type { Couple, EventId } from '../../../../apps/huangli/src/domain/almanacShared';

type F = ReturnType<typeof dayFacts>;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const days: string[] = [];
for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) days.push(iso(t));
if (days.length !== 1461) throw new Error('days');
/** 婚嫁须有新人生肖：只填新娘一方，十二生肖逐一算后合计（单位「人·日」）；其余各事不填。 */
const COUPLES: (Couple | undefined)[] = [...'子丑寅卯辰巳午未申酉戌亥'].map((z) => ({ bride: z }));
const cps = (ev: EventId) => (ev === 'jiaqu' ? COUPLES : [undefined]);
const lv = (ev: EventId, d: string, c?: Couple) => judge(ev, d, c).level as string;
const tierOf = (d: string, ev: EventId, c?: Couple) => {
  const f = dayFacts(d);
  return zongheOf(d, ev, judge(ev, d, c, f).level, f, duizhaoOf(d, ev, f), undefined, c).tier as string;
};
const dist = (l: string[]) => l.reduce<Record<string, number>>((a, x) => ((a[x] = (a[x] ?? 0) + 1), a), {});
const run = (name: string, ev: EventId, hit: (f: F, d: string, c?: Couple) => boolean) => {
  const sel = cps(ev).flatMap((c) => days.filter((d) => hit(dayFacts(d), d, c)).map((d) => [d, c] as const));
  console.log(JSON.stringify({ 候选: name, 事: ev, [ev === 'jiaqu' ? '人·日（十二种新娘生肖合计）' : '天数']: sel.length, 专项等级: dist(sel.map(([d, c]) => lv(ev, d, c))), 综合等级: dist(sel.map(([d, c]) => tierOf(d, ev, c))) }));
  return sel;
};
const notJi = (ev: EventId) => (_f: F, d: string, c?: Couple) => lv(ev, d, c) !== '忌';

const GAN = '甲乙丙丁戊己庚辛壬癸', ZHI = '子丑寅卯辰巳午未申酉戌亥';
const JIAZI = Array.from({ length: 60 }, (_, i) => GAN[i % 10] + ZHI[i % 12]);
/** 火星日（卷十 449）：四孟月从乾六、四仲月从兑七、四季月从艮八起甲子，六十甲子顺布九宫，落兑七赤之日。 */
const isHuoxing = (f: F) => ((5 + ((f.monthNo - 1) % 3) + JIAZI.indexOf(f.ganzhi)) % 9) + 1 === 7;
const m0 = (f: F) => f.monthNo - 1;
const YUEYAN = '戌酉申未午巳辰卯寅丑子亥';   // 月厌＝地火（479–480）
const YANDUI = '辰卯寅丑子亥戌酉申未午巳';   // 厌对＝六仪
const YUEHAI = '巳辰卯寅丑子亥戌酉申未午';   // 月害（476）

// 自检：与现行 yuxiaji.ts HUOXING 表逐组一致（孟 乙丑…、仲 甲子 癸酉…、季 壬申…）
const huo = (mo: number) => JIAZI.filter((gz) => isHuoxing({ monthNo: mo, ganzhi: gz } as F));
if (huo(1)[0] !== '乙丑' || huo(2)[0] !== '甲子' || huo(2)[1] !== '癸酉' || huo(3)[0] !== '壬申') throw new Error('火星日推法');
console.log(JSON.stringify({ 自检: '火星日推法', 孟: huo(1).join(''), 仲: huo(2).join(''), 季: huo(3).join('') }));

// ---- J910-01 火星日：胡晖「火星非凶日」，现行六事专项作忌
for (const ev of ['caiyi', 'famu', 'jiama', 'caihua', 'ranbu', 'zaochuan'] as EventId[]) run('J910-01 火星日（现行专项作忌的六事）', ev, (f) => isHuoxing(f));
// ---- J910-02 火星日忌起造、苫盖（书 449）：修造起房、盖屋封顶现不忌的火星日
for (const ev of ['xiuzao', 'gaiwu'] as EventId[]) run('J910-02 起造苫盖逢火星日（专项现不忌）', ev, (f, d, c) => isHuoxing(f) && notJi(ev)(f, d, c));
// ---- J910-03 厌对忌嫁娶（481「今定为厌对忌嫁娶」）；现行只在有姑时提醒
run('J910-03 婚嫁逢厌对（全部）', 'jiaqu', (f) => YANDUI[m0(f)] === f.zhi);
run('J910-03b 婚嫁逢厌对且专项现不忌', 'jiaqu', (f, d, c) => YANDUI[m0(f)] === f.zhi && notJi('jiaqu')(f, d, c));
// ---- J910-04 地火（＝月厌）忌栽植种莳（480）
run('J910-04 栽种逢地火（专项现不忌）', 'zaizhong', (f, d, c) => YUEYAN[m0(f)] === f.zhi && notJi('zaizhong')(f, d, c));
// ---- J910-05 月害忌结会亲姻、请医巫（478）
for (const ev of ['jiaqu', 'qiuyi'] as EventId[]) run('J910-05 逢月害（专项现不忌）', ev, (f, d, c) => YUEHAI[m0(f)] === f.zhi && notJi(ev)(f, d, c));
// ---- J910-06 月建日不宜兴造土功、结亲礼（477）
for (const ev of ['dongtu', 'xiuzao', 'jiaqu', 'dinghun'] as EventId[]) run('J910-06 逢建日（专项现不忌）', ev, (f, d, c) => f.jianchu === '建' && notJi(ev)(f, d, c));
// ---- J910-07 月破（大耗）忌营库藏、出财物、求取债负（477）
for (const ev of ['cangku', 'shoucai', 'jiechu'] as EventId[]) run('J910-07 逢破日（专项现不忌）', ev, (f, d, c) => f.jianchu === '破' && notJi(ev)(f, d, c));
// ---- J910-08 六仪宜视事临官（480–481）：上任入职逢六仪
run('J910-08 上任入职逢六仪', 'shangren', (f) => YANDUI[m0(f)] === f.zhi);

// ---- J910-09 月家三煞（405「惟年上最重，月家無妨，日時不必論」）：现行竖造（房子坐山）、安葬（坟的坐山）逢月三煞否决（1.21.0，D-0019 第 7 条）
// 改前＝现行；改后＝把这两事从 YUE_SANSHA_EV 拿掉（即月三煞不否决），其余照算。只有月三煞含坐山的日子可能变，只算这些天。
const SHAN24 = '子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥壬';
const YS: Record<string, string> = { 寅午戌: '亥子丑', 亥卯未: '申酉戌', 申子辰: '巳午未', 巳酉丑: '寅卯辰' };
const ysOf = (f: F) => { const mz = ZHI[(f.monthNo + 1) % 12]; return YS[Object.keys(YS).find((k) => k.includes(mz))!]; };
if (!(YUE_SANSHA_EV instanceof Set) || !YUE_SANSHA_EV.has('xiuzao') || !YUE_SANSHA_EV.has('anzang') || YUE_SANSHA_EV.size !== 2) throw new Error('YUE_SANSHA_EV');
const shanDay: Record<string, number> = {};
const evDay: Record<string, { 山日: number; 变: number; 改前: Record<string, number>; 改后: Record<string, number>; 变化: Record<string, number> }> = {};
const tierZ = (d: string, f: F, ev: EventId, zhu: object) => zongheOf(d, ev, judge(ev, d, undefined, f).level, f, duizhaoOf(d, ev, f), zhu as never).tier as string;
for (const sh of SHAN24) shanDay[sh] = 0;
for (const d of days) {
  const f = dayFacts(d); const ys = ysOf(f);
  for (const sh of SHAN24) {
    if (!ys.includes(sh)) continue;
    shanDay[sh]++;
    for (const ev of ['xiuzao', 'anzang'] as EventId[]) {
      const zhu = ev === 'anzang' ? { fen: sh } : { shan: sh };
      const before = tierZ(d, f, ev, zhu);
      if (!zongheOf(d, ev, judge(ev, d, undefined, f).level, f, duizhaoOf(d, ev, f), zhu as never).xz?.veto.some((v: string) => v.includes('月三煞'))) throw new Error(`月三煞未生效 ${d} ${ev} ${sh}`);
      YUE_SANSHA_EV.delete(ev);
      const after = tierZ(d, f, ev, zhu);
      YUE_SANSHA_EV.add(ev);
      const e = (evDay[ev] ??= { 山日: 0, 变: 0, 改前: {}, 改后: {}, 变化: {} });
      e.山日++;
      if (before !== after) { e.变++; e.改前[before] = (e.改前[before] ?? 0) + 1; e.改后[after] = (e.改后[after] ?? 0) + 1; e.变化[`${before}→${after}`] = (e.变化[`${before}→${after}`] ?? 0) + 1; }
    }
  }
}
console.log(JSON.stringify({ 候选: 'J910-09 月三煞 山×日', 各山: shanDay, 合计: Object.values(shanDay).reduce((a, b) => a + b, 0) }));
for (const [ev, e] of Object.entries(evDay)) console.log(JSON.stringify({ 候选: 'J910-09 月三煞 事×山×日', 事: ev, ...e }));
