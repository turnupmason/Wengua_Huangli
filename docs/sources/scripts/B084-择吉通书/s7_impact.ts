/**
 * B084《择吉通书》各条与现行判定（yuxiaji-compat@1.29.0）逐条比对、逐日实算影响（S7）。只读现行代码，不改。
 * 跑法（仓库根目录；apps/huangli 先 npm install）：
 *   apps/huangli/node_modules/.bin/vite-node --config apps/huangli/vite.config.ts docs/sources/scripts/B084-择吉通书/s7_impact.ts
 * 口径：2025-01-01～2028-12-31 共 1461 天；「事×日」用现行综合评级（zongheOf，不填我家）。本书 2025–2028 逐日标注取自 data/B084-jiri.json。
 * 结果抄入 docs/rules/candidates/B084-buqi.md。
 */
import { readFileSync } from 'node:fs';
import { dayFacts, dayHuangHei, judge, yxjHuangHei, XIU, type DayFacts } from '../../../../apps/huangli/server/yuxiaji';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
import { shichenOf } from '../../../../apps/huangli/server/shichen';
import type { EventId } from '../../../../apps/huangli/src/domain/almanacShared';

const J = JSON.parse(readFileSync('docs/sources/data/B084-jiri.json', 'utf8'));
const R = JSON.parse(readFileSync('docs/sources/data/B084-rili.json', 'utf8'));
const MN = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const SHA7 = ['月破', '月厌', '月刑', '月害', '劫煞', '灾煞', '月煞'];
const days: string[] = [];
for (let t = Date.UTC(2025, 0, 1); t < Date.UTC(2029, 0, 1); t += 864e5) days.push(new Date(t).toISOString().slice(0, 10));
const F = new Map(days.map((d) => [d, dayFacts(d)]));
const tierCache = new Map<string, string>();
const tier = (d: string, e: EventId) => {
  const k = d + e;
  if (!tierCache.has(k)) { const f = F.get(d)!; tierCache.set(k, zongheOf(d, e, judge(e, d, undefined, f).level, f).tier); }
  return tierCache.get(k)!;
};
const GOOD = new Set(['上吉', '次吉', '平']);
const BAD = new Set(['凶', '大凶']);
const out: string[] = [];
const sha = (f: DayFacts, m: number) => SHA7.filter((k) => J.month_canon[MN[m - 1]].text_fields[k] === f.zhi);
const mark = Object.fromEntries(J.marks.map((m: { d: string; ji: string; yi: string }) => [m.d, m]));
const bookJi = days.filter((d) => mark[d] && /吉/.test(mark[d].ji));

// C1 月家七煞按农历月（本书）与按节气月（现行）
{
  let diff = 0, jiHit = 0; const eg: string[] = [];
  for (const d of days) {
    const f = F.get(d)!, a = sha(f, f.monthNo).join(''), b = sha(f, Math.abs(f.lunarMonth)).join('');
    if (a !== b) { diff++; if (eg.length < 3) eg.push(`${d} 节气月${a || '无'}／农历月${b || '无'}`); }
    if (bookJi.includes(d) && a) jiHit++;
  }
  out.push(`C1｜月家七煞（破厌刑害劫灾月煞）按农历月与按节气月所犯不同的天数 ${diff}/1461（例：${eg.join('；')}）；本书 2025–2028 标吉 ${bookJi.length} 日中，按节气月犯七煞之一的 ${jiHit} 日`);
}
// C2 本书「吉」日 × 现行综合评级（几件大事）
{
  const EV: EventId[] = ['anchuang', 'banjia', 'kaiye', 'anzang', 'xiuzao', 'dongtu', 'chuxing', 'qiyue'];
  const per = EV.map((e) => { const bad = bookJi.filter((d) => BAD.has(tier(d, e))).length, top = bookJi.filter((d) => tier(d, e) === '上吉').length; return `${e} 凶/大凶 ${bad}、上吉 ${top}`; });
  const allBad = bookJi.filter((d) => EV.every((e) => BAD.has(tier(d, e)))).length;
  out.push(`C2｜本书 2025–2028 标吉 ${bookJi.length} 日 × 现行综合（婚嫁要新人生肖，不在此算）：${per.join('；')}；八件事全判凶/大凶的 ${allBad} 日`);
}
// C3 二十八宿 角、娄、参
{
  const n = (x: string) => days.filter((d) => F.get(d)!.xiu === x).length;
  const cur = ['角', '娄', '参'].map((x) => `${x}${XIU[x].luck}`).join('、');
  const jq = days.filter((d) => '角娄'.includes(F.get(d)!.xiu));
  out.push(`C3｜现行 XIU ${cur}；2025–2028 值角 ${n('角')}、娄 ${n('娄')}、参 ${n('参')} 日。若照本书角娄改凶：综合等级不变（宿吉凶只是同级排序第 10 键），${jq.length} 日在全部用事里同级排序下移、婚嫁加「宿歌于婚姻不利」提醒 ${jq.length} 日；参不列则无变化`);
}
// C4 吉日逢斗、井忌葬
{
  const dj = days.filter((d) => '斗井'.includes(F.get(d)!.xiu));
  const per = (['anzang', 'chubin', 'rulian', 'shigu'] as EventId[]).map((e) => `${e} ${dj.filter((d) => GOOD.has(tier(d, e))).length}`);
  const bk = dj.filter((d) => mark[d] && /葬/.test(mark[d].yi)).length;
  out.push(`C4｜2025–2028 值斗、井 ${dj.length} 日（本书在其中标忌葬 ${bk} 日）；若安葬类忌斗井，现行仍判上吉/次吉/平而要改的事×日：${per.join('、')}`);
}
// C5 日黄黑道：本书按建除（建平满收黑、除危定执黄、成开酌情）× 现行综合用青龙起例
{
  let bh = 0, hb = 0, ky = 0;
  for (const d of days) {
    const f = F.get(d)!, a = yxjHuangHei(f.jianchu).label, b = dayHuangHei(f).label;
    if (a === '黄道' && b === '黑道') bh++; else if (a === '黑道' && b === '黄道') hb++; else if (a !== '黄道' && a !== '黑道') ky++;
  }
  out.push(`C5｜日黄黑道：本书（建除配神）黄而现行（青龙起例）黑 ${bh} 日，本书黑而现行黄 ${hb} 日；成、开（本书「酌情用」）${ky} 日。现行综合只把黄黑道作同级排序第 9 键，《玉匣记》专项判语已用建除口诀`);
}
// C6 黄道时：本书青龙不算吉
{
  let ql = 0, good = 0;
  for (const d of days) for (const h of shichenOf(d).hours) if (h.dao.startsWith('青龙')) { ql++; if (['大吉', '吉', '次吉'].includes(h.verdict)) good++; }
  out.push(`C6｜2025–2028 青龙时 ${ql} 个（每天 1 个）；现行十二时辰（不选事）判大吉/吉/次吉的 ${good} 个——若照本书青龙不算黄道，这些时辰要重判`);
}
// C7 五不遇：本书一日只举一时
{
  let extra = 0;
  for (const d of days) { const g = F.get(d)!.gan; if (g === '己' || g === '庚') extra++; }
  out.push(`C7｜五不遇：本书己日只举乙丑、庚日只举丙子；现行（H4）己日乙丑、乙亥，庚日丙子、丙戌都算。照本书则现行多忌的 ${extra} 个时辰（己、庚日各 1）不忌；本书是举例不全，不建议改`);
}
// C8 寒食、节气交节时辰、三伏（只关展示）
{
  const qm = days.filter((d) => F.get(d)!.jieqi === '清明');
  const bookHs = R.rows.filter((r: string[]) => r[0] >= '2025' && r[0] < '2029' && /寒食/.test(r[11])).map((r: string[]) => r[0]);
  const jq = J.jieqi_check.filter((x: { d: string; status: string }) => x.d >= '2025' && x.d < '2029');
  const bad = jq.filter((x: { status: string }) => x.status !== 'ok');
  out.push(`C8｜寒食：2025–2028 清明 ${qm.join('、')}；现行（lunar-javascript）寒食在清明前一日，本书例在清明次日（本书 2025–2028 节气栏印寒食 ${bookHs.length} 次${bookHs.length ? '：' + bookHs.join('、') : ''}）。节气交节：本书 2025–2028 共 ${jq.length} 个，与推算日、时辰全合 ${jq.length - bad.length}，不合 ${bad.length}${bad.length ? '（' + bad.map((x: { d: string; book: string; status: string }) => `${x.d} ${x.book ?? '漏印'} ${x.status}`).join('；') + '）' : ''}`);
}
// C9 本书作者的选法习惯：二月不用丑日、十二月不避月厌亥日
{
  const er = days.filter((d) => { const f = F.get(d)!; return Math.abs(f.lunarMonth) === 2 && f.zhi === '丑'; });
  const sy = days.filter((d) => { const f = F.get(d)!; return Math.abs(f.lunarMonth) === 12 && f.zhi === '亥'; });
  out.push(`C9｜作者习惯（书中无说明）：2025–2028 农历二月丑日 ${er.length} 日、农历十二月亥日（月厌）${sy.length} 日；现行无此二例，不建议加`);
}
// C10 2033 置闰
{
  const m33 = J.months.filter((m: { year: number; title: string }) => m.year === 2033 && /闰/.test(m.title)).map((m: { title: string; first: string; last: string }) => `${m.title.replace(/ \(.*/, '').replace(/\s+/g, '')} ${m.first}—${m.last}`);
  out.push(`C10｜本书 2033 年置 ${m33.join('、')}；lunar-javascript 闰十一月。2025–2028 内影响 0 日`);
}
console.log(out.join('\n'));
