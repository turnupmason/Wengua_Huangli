/**
 * B031《开元占经》规则候选影响天数：用现行规则集（apps/huangli/server，1.29.0）逐日实算，2025-01-01—2028-12-31。
 * 只读调用，不改 App。AI 录入整理；创始人 2026-12-06 授权默认审定。
 * 运行（仓库根目录）：apps/huangli/node_modules/.bin/vite-node --root . docs/sources/scripts/B031-开元占经/B031-impact.ts
 * 一 C-B031-1：冬至、夏至当日相关各事（同 B026-buqi-1／-2）；
 * 二 C-B031-5：卷一百三麟德历「推土王术」（四季月之节后 12 日 235/1340 日起土王用事）与现行 isTuWang（四立前黄经 18°）逐日比对；
 * 三 C-B031-6：卷一百十一神农「禾忌寅卯」与现行浸种、下秧、插秧、栽种吉日的冲突天数；
 * 四 C-B031-7：卷一百十一「太岁在巳／未／申／酉／丑，不宜早蚕」与现行养蚕可用日；
 * 五 C-B031-8：卷九十二《管子》「冬作土功」与现行破土动工冬季可用日；
 * 六 C-B031-9：卷一百十一夏至在五、六月晦朔「田宅虽贱慎勿取之」，逐年看夏至是否逢晦朔。
 */
import { Solar } from '../../../../apps/huangli/node_modules/lunar-javascript';
import { dayFacts, judge, isTuWang } from '../../../../apps/huangli/server/yuxiaji';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
import type { EventId } from '../../../../apps/huangli/src/domain/almanacShared';

const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const days: string[] = [];
for (let t = Date.UTC(2025, 0, 1); t < Date.UTC(2029, 0, 1); t += 864e5) days.push(ymd(new Date(t)));
let fail = 0;
const ok = (c: boolean, m: string) => { console.log(`  ${c ? '✓' : '✗'} ${m}`); if (!c) fail++; };
const facts = days.map((d) => dayFacts(d));
ok(days.length === 1461, `逐日 ${days.length} 天`);
const usable = (ev: EventId, f: ReturnType<typeof dayFacts>) => judge(ev, f.date, undefined, f).level !== '忌';
const listed = (ev: EventId, f: ReturnType<typeof dayFacts>) => ['上吉', '吉'].includes(judge(ev, f.date, undefined, f).level);

console.log('一、C-B031-1 冬至、夏至当日');
for (const [qi, evs] of [['冬至', ['chuanjing', 'dongtu', 'pingji']], ['夏至', ['pingji', 'gaiwu', 'shangliang']]] as [string, EventId[]][]) {
  const ds = facts.filter((f) => f.jieqi === qi);
  ok(ds.length === 4, `${qi} ${ds.length} 天：${ds.map((f) => f.date).join('、')}`);
  for (const ev of evs) {
    const rows = ds.map((f) => ({ f, lv: judge(ev, f.date, undefined, f).level }));
    const tiers = rows.map((r) => zongheOf(r.f.date, ev, r.lv, r.f).tier);
    console.log(`  · ${ev}：专项可用 ${rows.filter((r) => r.lv !== '忌').length} 天；综合上吉／次吉 ${tiers.filter((t) => t === '上吉' || t === '次吉').length} 天`);
  }
}

console.log('二、C-B031-5 麟德推土王术 vs 现行');
// 麟德：四季月之节（清明、小暑、寒露、小寒）交节时刻后 12 日 235 分（总法 1340），至四立前一日为土王用事；这里用定气交节时刻（北京时间）套用
const lin = new Set<string>();
for (let y = 2024; y <= 2029; y++) {
  const tb = Solar.fromYmd(y, 6, 1).getLunar().getJieQiTable();
  for (const [jie, li] of [['小寒', '立春'], ['清明', '立夏'], ['小暑', '立秋'], ['寒露', '立冬']]) {
    const sj = tb[jie], sl = tb[li];
    const jd0 = sj.getJulianDay() + 12 + 235 / 1340;
    const start = Solar.fromJulianDay(jd0).toYmd(), end = sl.toYmd();
    for (const d of days) if (d >= start && d < end) lin.add(d);
  }
}
const cur = new Set(days.filter((d) => isTuWang(d)));
const onlyCur = days.filter((d) => cur.has(d) && !lin.has(d)), onlyLin = days.filter((d) => lin.has(d) && !cur.has(d));
console.log(`  现行土王日 ${cur.size} 天；麟德法 ${lin.size} 天；只现行有 ${onlyCur.length} 天（${onlyCur.join('、')}）；只麟德有 ${onlyLin.length} 天（${onlyLin.join('、')}）`);
ok(cur.size > 280 && lin.size > 280, '两法各约每年 72 日');
const tuEv: EventId[] = ['dongtu', 'xiuzao', 'pingji'];
for (const ev of tuEv) {
  const diff = [...onlyCur, ...onlyLin].map((d) => facts[days.indexOf(d)]);
  console.log(`  · ${ev}：差异日中现行可用 ${diff.filter((f) => usable(ev, f)).length} 天（差异日共 ${diff.length}）`);
}

console.log('三、C-B031-6 神农八穀忌日 vs 现行浸种、下秧、插秧、栽种');
// 卷一百十一 p503左–505右（机读表 B031-ncl-j111-bagu-shengzhang）：禾（粟）忌寅卯、黍忌丑、大豆小豆忌卯、秫忌午、荞麦小麦忌子、麻忌未午辰亥、稻忌亥
const JI: Record<string, string> = { 稻: '亥', 禾: '寅卯', 黍: '丑', 豆: '卯', 秫: '午', 麦: '子', 麻: '未午辰亥' };
for (const ev of ['jingu', 'xiayang', 'zaihe'] as EventId[]) {
  const all = facts.filter((f) => listed(ev, f));
  const hit = all.filter((f) => JI.稻.includes(f.zhi));
  console.log(`  · ${ev}（稻事，按稻忌亥）：现行列为吉日 ${all.length} 天，其中亥日 ${hit.length} 天（${[...new Set(hit.map((f) => f.ganzhi))].join('、') || '无'}）`);
}
const zz = facts.filter((f) => listed('zaizhong', f));
console.log(`  · zaizhong（栽种，不分作物）：现行列为吉日 ${zz.length} 天；落在各谷忌日：${Object.entries(JI).map(([k, v]) => `${k}忌${v} ${zz.filter((f) => v.includes(f.zhi)).length} 天`).join('，')}`);
ok(facts.filter((f) => listed('jingu', f) && f.zhi === '亥').length > 0, '浸种吉日含乙亥（与稻忌亥冲突）');

console.log('四、C-B031-7 太岁在巳未申酉丑不宜早蚕 vs 现行养蚕');
for (const z of ['巳', '未', '申']) {
  const fs = facts.filter((f) => f.yearZhi === z);
  const spring = fs.filter((f) => f.date.slice(5) >= '02-03' && f.date.slice(5) < '05-06' && listed('yangcan', f));
  console.log(`  · 太岁在${z}（${fs[0]?.date}—${fs[fs.length - 1]?.date} 内）：立夏前养蚕吉日 ${spring.length} 天`);
}

console.log('五、C-B031-8 管子冬作土功 vs 现行破土动工');
const winter = facts.filter((f) => ['亥', '子', '丑'].includes(f.monthZhi));
console.log(`  · 冬三月（亥子丑月）${winter.length} 天，破土动工现行可用 ${winter.filter((f) => usable('dongtu', f)).length} 天，列为吉 ${winter.filter((f) => listed('dongtu', f)).length} 天`);

console.log('六、C-B031-9 夏至在五月、六月晦朔「田宅虽贱慎勿取之」vs 现行买房置产');
for (const f of facts.filter((x) => x.jieqi === '夏至')) {
  const l = Solar.fromYmd(+f.date.slice(0, 4), +f.date.slice(5, 7), +f.date.slice(8, 10)).getLunar();
  const n = l.getDay(), dim = Solar.fromYmd(+f.date.slice(0, 4), +f.date.slice(5, 7), +f.date.slice(8, 10)).next(1).getLunar().getDay() === 1; // dim：次日是初一，即本日为晦
  console.log(`  · ${f.date} 夏至：农历${l.getMonthInChinese()}月${l.getDayInChinese()}${n === 1 || dim ? '（逢朔／晦，此年合本条）' : '（不逢晦朔，本条不起）'}`);
}

console.log(fail ? `\n结果：${fail} 项不合` : '\n结果：全部通过');
process.exit(fail ? 1 : 0);
