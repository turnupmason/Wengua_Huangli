/**
 * B014 段 j4（卷四）补齐候选对现行判定（规则集 1.29.0）的影响天数（只读调用 apps/huangli/server，不改代码）。
 * 运行（在 apps/huangli 下；本机 vite-node 载入失败，用 esbuild 打包）：
 *   npx esbuild ../../docs/sources/scripts/B014-选择求真/s7_j4.ts --bundle --platform=node --format=esm --outfile=<草稿>/x.mjs && node <草稿>/x.mjs
 * 统计 2025-01-01 至 2028-12-31 共 1 461 天；候选编号见 docs/rules/candidates/B014-buqi-j4.md。
 * 计法同 s7_impact.ts：「天数」＝本书说法与现行可能不同的天数（改后可能变的上限），另给这些天现行专项、综合等级分布。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import { dayFacts, judge } from '../../../../apps/huangli/server/yuxiaji';
import { duizhaoOf } from '../../../../apps/huangli/server/duizhao';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
import type { EventId } from '../../../../apps/huangli/src/domain/almanacShared';

type F = ReturnType<typeof dayFacts>;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const days: string[] = [];
for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) days.push(iso(t));
if (days.length !== 1461) throw new Error('days');
const tierOf = (d: string, ev: EventId) => {
  const f = dayFacts(d);
  return zongheOf(d, ev, judge(ev, d, undefined, f).level, f, duizhaoOf(d, ev, f)).tier as string;
};
const dist = (l: string[]) => l.reduce<Record<string, number>>((a, x) => ((a[x] = (a[x] ?? 0) + 1), a), {});
const run = (name: string, ev: EventId, hit: (f: F, d: string) => boolean, extra: Record<string, unknown> = {}) => {
  const sel = days.filter((d) => hit(dayFacts(d), d));
  console.log(JSON.stringify({ 候选: name, 事: ev, 天数: sel.length, 专项等级: dist(sel.map((d) => judge(ev, d).level)), 综合等级: dist(sel.map((d) => tierOf(d, ev))), ...extra }));
  return sel;
};

// ---- J4-01 除白蚁灭鼠：暗金伏断日（卷四 203–205）
const GAN = '甲乙丙丁戊己庚辛壬癸', ZHI = '子丑寅卯辰巳午未申酉戌亥';
const JIAZI = Array.from({ length: 60 }, (_, i) => GAN[i % 10] + ZHI[i % 12]);
const XIU28 = '角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸';
const QIZHENG: Record<string, string> = { 日: '房虚昴星', 月: '心危毕张', 火: '尾室觜翼', 水: '箕壁参轸', 木: '角斗奎井', 金: '亢娄牛鬼', 土: '氐女胃柳' };
const START: Record<string, string> = { 日: '虚', 月: '鬼', 火: '箕', 水: '毕', 木: '氐', 金: '奎', 土: '翼' };
const FUDUAN = '虚斗室女箕房角张鬼觜胃壁';
/** 年宿：1684（康熙二十三年上元甲子）值毕，每年进一宿；年界按立春（f.yearGanzhi）。 */
const yearNo = (f: F) => {
  const y = +f.date.slice(0, 4);
  return [y, y - 1].find((c) => JIAZI[(((c - 1984) % 60) + 60) % 60] === f.yearGanzhi)!;
};
const nianXiu = (y: number) => XIU28[(XIU28.indexOf('毕') + y - 1684) % 28];
/** 金宿所落之支：从子起诀中之宿顺数（第一轮十二支，书中五例同此；fireAsBook 取书中火宿例之数）。 */
const anjinZhi = (star: string, fireAsBook: boolean) => {
  const s = fireAsBook && star === '火' ? XIU28.indexOf(START['水']) : XIU28.indexOf(START[star]);
  return [...Array(12).keys()].filter((n) => '亢娄牛鬼'.includes(XIU28[(s + n) % 28])).map((n) => ZHI[n]);
};
const isAnjin = (f: F, fireAsBook: boolean) => {
  const xiu = nianXiu(yearNo(f));
  const star = Object.keys(QIZHENG).find((k) => QIZHENG[k].includes(xiu))!;
  return anjinZhi(star, fireAsBook).includes(f.zhi) && FUDUAN[ZHI.indexOf(f.zhi)] === f.xiu;
};
for (const y of [2025, 2026, 2027, 2028]) console.log(JSON.stringify({ 年: y, 年宿: nianXiu(y) }));
run('J4-01 除白蚁灭鼠加暗金伏断日（火宿年按推法：寅、酉）', 'chuchong', (f) => isAnjin(f, false));
run('J4-01b 同上，火宿年照书中例（辰、亥）', 'chuchong', (f) => isAnjin(f, true));

// ---- J4-02 搬家入宅：本书入宅忌建破平收、月厌、九丑、无禄、四离、四绝、往亡、月忌、四穷（164）
const YUEYAN = '戌酉申未午巳辰卯寅丑子亥';
const SIQIONG = ['乙亥', '丁亥', '辛亥', '癸亥'];
const jiOf = (f: F) => Math.floor((f.monthNo - 1) / 3);
const hits02 = (f: F) =>
  [
    '建平收'.includes(f.jianchu) && f.jianchu,
    YUEYAN[f.monthNo - 1] === f.zhi && '月厌',
    [5, 14, 23].includes(f.lunarDay) && '月忌',
    SIQIONG[jiOf(f)] === f.ganzhi && '四穷',
  ].filter(Boolean) as string[];
const sel02 = run('J4-02 搬家入宅加忌建平收、月厌、月忌、四穷（未计九丑、无禄）', 'banjia', (f, d) => hits02(f).length > 0 && judge('banjia', d).level !== '忌');
console.log(JSON.stringify({ 候选: 'J4-02 分项（专项现不忌的天）', 分项: dist(sel02.flatMap((d) => hits02(dayFacts(d)))) }));

// ---- J4-03 扫墓祭墓、修坟改葬：寒食清明之间修墓不论山向年月日时（161）
// 书言寒食在冬至后一百五日、清明后一百六日半（平气）；今历定气清明只在冬至后约 104 日，按日数推寒食会落到清明之后，故按俗例取清明前一日为寒食。
const dongzhi = [iso(Date.UTC(2024, 11, 21)), ...days].filter((d) => dayFacts(d).jieqi === '冬至');
const qingming = days.filter((d) => dayFacts(d).jieqi === '清明');
console.log(JSON.stringify({ 说明: '冬至到清明的天数（今历定气）', 天数: qingming.map((q) => (Date.parse(q) - Date.parse(dongzhi.filter((d) => d < q).pop()!)) / 864e5) }));
const between = (d: string) => qingming.some((q) => d === q || iso(Date.parse(q) - 864e5) === d);
for (const ev of ['saomu', 'gaizang'] as EventId[]) run(`J4-03 ${ev} 寒食（清明前一日）、清明`, ev, (_f, d) => between(d));

// ---- J4-04 岁官交承：大寒五日后至立春前，竖造宅舍不忌诸凶，些小修作可用（161）
const dahan = days.filter((d) => dayFacts(d).jieqi === '大寒');
const lichun = days.filter((d) => dayFacts(d).jieqi === '立春');
const jiaocheng = (d: string) => dahan.some((h) => { const l = lichun.find((x) => x > h); return !!l && Date.parse(d) > Date.parse(h) + 5 * 864e5 && d < l; });
for (const ev of ['xiuzao', 'dongtu'] as EventId[]) run(`J4-04 ${ev} 岁官交承期内（专项现判忌的天）`, ev, (_f, d) => jiaocheng(d) && judge(ev, d).level === '忌');

// ---- J4-05 斩草破土（开圹砌金井）：宜四废日、旬空、本命纳音有气日（166）
const SIFEI = ['庚申辛酉', '壬子癸亥', '甲寅乙卯', '丙午丁巳'];
run('J4-05 斩草破土逢正四废', 'pochou', (f) => SIFEI[jiOf(f)].includes(f.ganzhi));

// ---- J4-01c 塞鼠穴另用天狗日（满日，203）：现行 chuchong 未算
run('J4-01c 除白蚁灭鼠加天狗日（满日）', 'chuchong', (f) => f.jianchu === '满');
