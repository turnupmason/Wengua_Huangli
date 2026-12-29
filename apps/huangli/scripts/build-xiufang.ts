/**
 * 生成 src/domain/xiufangData.ts（推算「修房动土方位」用，2026-12-15）。
 * - KAISHAN：协纪年表开山凶的年克山家（docs/sources/data/B007-kaishan.json，与选日子同一份），年干支 → [年克山家, 冬至后年克山家]。
 * - OTHER / OTHER_M：他书年神、月家飞宫表里与《协纪》同名的几位神，原样照抄（只把繁体卦名、月表里写地支的宫名归一），
 *   页面只列与《协纪》推法不同的。来源：
 *   《选择求真》卷九卷十 B014-j910-{nianshen,niangan,feigong}.json；《永宁通书》地集 B012-dj1b-taisui-*.json、B012-dj1b-yuejia-xiong.json；
 *   《鳌头通书》卷七 B013-v7-shensha.json；《永吉通书》卷五 B078-j04-05.json。
 * 表的键是年支、年干或「申子辰」「甲己」这类组，展开成单字。
 * 重新生成：npx vite-node scripts/build-xiufang.ts
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const load = async (n: string) => JSON.parse(await readFile(path.resolve(here, `../../../docs/sources/data/${n}.json`), 'utf8'));
const GZ = '甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥';
const TRAD: Record<string, string> = { 離: '离', 兌: '兑' };
const fix = (v: string) => [...v].map((c) => TRAD[c] ?? c).join('');
const GONG_ZHI: Record<string, string> = { 子: '坎', 午: '离', 卯: '震', 酉: '兑' };
const gong = (v: string) => (GONG_ZHI[v] ?? fix(v)).replace(/中宫/, '中');
/** 键展开：「申子辰年」→ 申、子、辰；「阳年」→ 六阳支。 */
const keys = (k: string) => (/阳年/.test(k) && !/[子寅辰午申戌]/.test(k) ? [...'子寅辰午申戌'] : /阴年/.test(k) && !/[丑卯巳未酉亥]/.test(k) ? [...'丑卯巳未酉亥'] : [...k].filter((c) => GZ.includes(c)));
const spread = <T,>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).flatMap(([k, v]) => keys(k).map((c) => [c, v])));

type Year = [book: string, name: string, xj: string, by: Record<string, string>];
type Month = [book: string, name: string, xj: string, by: Record<string, string[]>];
const OTHER: Year[] = [];
const OTHER_M: Month[] = [];
const M12 = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];

// 《选择求真》
const QZ = '《选择求真》';
const [ns, ng, fg] = await Promise.all(['B014-j910-nianshen', 'B014-j910-niangan', 'B014-j910-feigong'].map(load));
const qzYear: [string, string, string][] = [
  ['太岁 岁破（大耗）', '太岁', '太岁'], ['太岁 岁破（大耗）', '岁破', '岁破'], ['岁刑 六害', '岁刑', '岁刑'],
  ['三煞 伏兵 大祸', '劫煞', '劫煞'], ['三煞 伏兵 大祸', '灾煞', '灾煞'], ['三煞 伏兵 大祸', '岁煞', '岁煞'], ['三煞 伏兵 大祸', '伏兵', '伏兵'], ['三煞 伏兵 大祸', '大祸', '大祸'],
  ['天官符', '', '天官符'], ['地官符', '', '地官符'], ['巡山罗睺', '', '巡山罗睺'], ['大煞（打头火、金匮）', '', '大煞'], ['年独火', '', '独火'], ['大将军', '', '大将军'],
  ['太阴吊客同位 丧门 白虎', '太阴吊客', '吊客'], ['太阴吊客同位 丧门 白虎', '丧门', '丧门'], ['太阴吊客同位 丧门 白虎', '白虎', '白虎'],
  ['黄幡 豹尾', '黄幡', '黄幡'], ['黄幡 豹尾', '豹尾', '豹尾'], ['飞廉', '', '飞廉'],
  ['奏书 博士 力士 蚕室', '奏书', '奏书'], ['奏书 博士 力士 蚕室', '博士', '博士'], ['奏书 博士 力士 蚕室', '力士', '力士'], ['奏书 博士 力士 蚕室', '蚕室', '蚕室'],
  ['蚕官 蚕命', '蚕官', '蚕官'], ['蚕官 蚕命', '蚕命', '蚕命'],
];
for (const [t, row, xj] of qzYear) {
  const d = ns.tables[t].data;
  OTHER.push([QZ, row || t.replace(/（.*$/, ''), xj, spread(row ? d[row] : d)]);
}
const dt = ng.tables['戊己都天 夹煞都天'].data;
OTHER.push([QZ, '戊己都天', '戊己煞', spread(Object.fromEntries(Object.keys(dt['戊都天']).map((k) => [k, dt['戊都天'][k] + dt['己都天'][k]])))]);
// 丁壬格印「戊子辛亥」，录本注当作「庚戌辛亥」（五虎遁丁壬年庚戌辛亥），印误不列为异说
OTHER.push([QZ, '天金神', '天金神', spread({ ...ng.tables['天地金神'].data['天金神'], 丁壬: '庚戌辛亥' })]);
OTHER.push([QZ, '浮天空亡', '浮天空亡', spread(ng.tables['浮天空亡'].data['干'])]);
OTHER.push([QZ, '破败五鬼', '破败五鬼', spread(ng.tables['破败五鬼'].data)]);
const qzMonth: [string, string][] = [['飞天官符', '天官符'], ['飞地官符', '地官符'], ['飞大煞', '飞大煞'], ['小月建（小儿煞）', '小月建'], ['大月建（依元经改正）', '大月建']];
for (const [t, xj] of qzMonth) OTHER_M.push([QZ, t.replace(/（.*$/, ''), xj, spread(Object.fromEntries(Object.entries(fg.tables[t].data as Record<string, Record<string, string>>).map(([k, v]) => [k, M12.map((m) => gong(v[m]))])))]);

// 《永宁通书》
const YN = '《永宁通书》';
const ynRows = async (f: string) => (await load(f)).tables.flatMap((t: { columns: string[]; rows: { name: string; cells: string[] }[] }) => t.rows.map((r) => ({ ...r, columns: t.columns })));
const ynY = [...(await ynRows('B012-dj1b-taisui-dizhi-xiong')), ...(await ynRows('B012-dj1b-taisui-tiangan-xiong'))];
const ynMap: Record<string, string> = {
  太岁堆黄: '太岁', 年三煞: '三煞', 巡山罗睺: '巡山罗睺', 天官符: '天官符', 地官符: '地官符', 大将军: '大将军', 劫煞: '劫煞', 灾煞: '灾煞', 吊客: '吊客', 岁刑: '岁刑', 力士: '力士', 伏兵: '伏兵', 大祸: '大祸',
  五鬼: '五鬼', 黄幡: '黄幡', 豹尾: '豹尾', 飞廉煞: '飞廉', 丧门方长男煞: '丧门', 白虎煞中男煞: '白虎', 岁煞小口煞: '岁煞', 打头火星: '大煞', 飞祸独火: '独火',
  浮天空亡: '浮天空亡', 破败五鬼: '破败五鬼', 都天太岁: '戊己煞',
};
for (const r of ynY) if (ynMap[r.name]) OTHER.push([YN, r.name, ynMap[r.name], Object.fromEntries(r.columns.map((c: string, i: number) => [c[0], r.cells[i]]))]);
for (const r of await ynRows('B012-dj1b-yuejia-xiong')) {
  const [nm, who] = r.name.split('·');
  const xj = nm === '小儿煞' ? '小月建' : nm === '大月建煞方' ? '大月建' : '';
  if (xj) OTHER_M.push([YN, `${nm}（${who}）`, xj, spread({ [who]: r.cells.map(gong) })]);
}

// 《鳌头通书》
const AT = '《鳌头通书》';
const at = await load('B013-v7-shensha');
const atMap: Record<string, [string, string]> = {
  巡山羅睺: ['巡山罗睺', '巡山罗睺'], '將軍(大將軍)': ['大将军', '大将军'], 歲刑: ['岁刑', '岁刑'], 浮天空亡: ['浮天空亡', '浮天空亡'], 破敗五鬼: ['破败五鬼', '破败五鬼'],
  力士: ['力士', '力士'], 蠶室: ['蚕室', '蚕室'], 蠶命: ['蚕命', '蚕命'], '五鬼(年)': ['五鬼', '五鬼'], 天官符: ['天官符', '天官符'], 打頭火: ['打头火', '大煞'], '奏書(方位)': ['奏书', '奏书'],
};
for (const e of at.entries as { name: string; values?: Record<string, unknown> }[]) {
  if (atMap[e.name] && e.values) OTHER.push([AT, atMap[e.name][0], atMap[e.name][1], spread(Object.fromEntries(Object.entries(e.values).map(([k, v]) => [k, fix(String(v))])))]);
  if (e.name === '三殺(劫殺災殺歲殺)' && e.values)
    for (const [k, xj] of [['劫殺', '劫煞'], ['災殺', '灾煞'], ['歲殺', '岁煞']]) OTHER.push([AT, xj, xj, spread(e.values[k] as Record<string, string>)]);
  if (e.name === '大月建' && e.values) {
    // 书只给正月所在，逐月逆行九宫
    const LS = ['', '坎', '坤', '震', '巽', '中', '乾', '兑', '艮', '离'];
    OTHER_M.push([AT, '大月建', '大月建', spread(Object.fromEntries(Object.entries(e.values as Record<string, string>).map(([k, v]) => [k, M12.map((_, i) => LS[((((LS.indexOf(gong(v)) - 1 - i) % 9) + 9) % 9) + 1])])))]);
  }
}

// 《永吉通书》
const YJ = '《永吉通书》';
const yj = Object.fromEntries((await load('B078-j04-05')).tables.map((t: { id: string; rows: string[][] }) => [t.id, t.rows]));
const col = (id: string, c: number, by = 0) => spread(Object.fromEntries((yj[id] as string[][]).map((r) => [r[by], r[c]])));
OTHER.push([YJ, '戊己都天', '戊己煞', spread(Object.fromEntries((yj['j05-wuji-dutian'] as string[][]).map((r) => [r[0], r[1] + r[2]])))]);
OTHER.push([YJ, '大将军', '大将军', col('j05-da-jiangjun', 1)]);
OTHER.push([YJ, '巡山罗睺', '巡山罗睺', col('j05-luohou', 1)]);
OTHER.push([YJ, '年独火', '独火', col('j05-du-huo', 2)]);
OTHER.push([YJ, '破败五鬼', '破败五鬼', col('j05-pobai-wugui', 2)]);
OTHER.push([YJ, '浮天空亡', '浮天空亡', col('j05-futian-kongwang', 4)]);
OTHER.push([YJ, '天官符', '天官符', col('j05-tiandi-guanfu', 1)]);
OTHER.push([YJ, '地官符', '地官符', col('j05-tiandi-guanfu', 2)]);
OTHER.push([YJ, '天金神', '天金神', col('j05-tiandi-jinshen', 2)]);
OTHER.push([YJ, '劫煞', '劫煞', col('j05-sansha', 2)]);
OTHER.push([YJ, '灾煞', '灾煞', col('j05-sansha', 3)]);
OTHER.push([YJ, '岁煞', '岁煞', col('j05-sansha', 4)]);
OTHER.push([YJ, '白虎', '白虎', col('j05-baihu-yinzhong', 1)]);
for (const [id, xj] of [['j05-da-yuejian', '大月建'], ['j05-xiao-yuejian', '小月建']]) OTHER_M.push([YJ, xj, xj, spread(Object.fromEntries((yj[id] as string[][]).map((r) => [r[0], r.slice(1, 13).map(gong)])))]);
OTHER_M.push([YJ, '飞天官符', '天官符', spread(Object.fromEntries((yj['j05-tiandi-guanfu'] as string[][]).map((r) => [r[0], r.slice(3, 15).map(gong)])))]);
OTHER_M.push([YJ, '飞地官符', '地官符', spread(Object.fromEntries((yj['j05-tiandi-guanfu'] as string[][]).map((r) => [r[0], r.slice(15, 27).map(gong)])))]);

const ks = (await load('B007-kaishan')).years as Record<string, { 年克山家: string; 冬至后年克山家: string }>;
const KAISHAN = Object.fromEntries(Object.entries(ks).map(([gz, v]) => [gz, [v.年克山家, v.冬至后年克山家]]));

export const out = `// 自动生成，勿手改：npx vite-node scripts/build-xiufang.ts（来源见脚本头注）
/** 协纪年表年克山家：年干支 → [年克山家, 冬至后年克山家（金山冬至换运，空＝不变）]。 */
export const KAISHAN: Record<string, [string, string]> = ${JSON.stringify(KAISHAN)};
/** 他书年神：[书, 书中名, 对应《协纪》名, 年干或年支 → 方位原字]。 */
export const OTHER: [string, string, string, Record<string, string>][] = ${JSON.stringify(OTHER)};
/** 他书月家飞宫：[书, 书中名, 对应《协纪》名, 年干或年支 → 正月至十二月所在宫]。 */
export const OTHER_M: [string, string, string, Record<string, string[]>][] = ${JSON.stringify(OTHER_M)};
`;
// 测试里只取 out 和入库的那份比（tests/round37-2-yuanshu.test.tsx），不写文件
if (!process.env.VITEST) {
  await writeFile(path.resolve(here, '../src/domain/xiufangData.ts'), out);
  console.log('xiufangData.ts', Object.keys(KAISHAN).length, OTHER.length, OTHER_M.length);
}
