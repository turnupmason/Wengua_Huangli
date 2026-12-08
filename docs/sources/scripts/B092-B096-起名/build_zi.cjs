/**
 * 起名字库（D-0015）：《通用规范汉字表》8105 字 → 繁体 → 康熙笔画（偏旁按部首本字还原）＋带声调拼音。
 *
 * 用法（仓库根目录）：
 *   node docs/sources/scripts/B092-B096-起名/build_zi.cjs <Unihan 解压目录> <cjkvi-ids 的 ids.txt>
 *   Unihan.zip 从 https://www.unicode.org/Public/UCD/latest/ucd/Unihan.zip 下载后解压（不进 Git）；
 *   本次用的是 Unicode 18.0.0 版（文件头 2026-07-31），zip 的 sha256 = 4c93ea9c1f636451729a840978f1667a53886af37ba854fdcce109721c63d43e。
 *   依赖 apps/huangli 里的 opencc-js（开发依赖）与 pinyin-pro。
 * 输出：docs/sources/data/qiming-zi.json（字库）、docs/sources/data/qiming-zi-check.json（与三书已录笔画的逐字比对）。
 *
 * 康熙笔画的算法：繁体字在 Unihan 的 kRSUnicode「部首号.余画」→ 部首本字的笔画（214 部首表）＋余画。
 *   这就是起名书说的「偏旁还原」：氵→水 4、扌→手 4、忄→心 4、犭→犬 4、礻→示 5、王→玉 5、衤→衣 6、艹→艸 6、
 *   月(肉)→肉 6、辶→辵 7、右阝→邑 7、左阝→阜 8（合编稿第一节）。
 *   不是可还原部首的字取繁体实写笔画（Unihan kTotalStrokes 的台湾字形值）。
 *   偏旁全部还原（创始人 2026-12-07 选定「下载拆字表，全部还原」，D-0015 D8）：不作部首的氵扌忄犭礻衤与左边的王（玉）也按本字计，
 *     如酒＝氵(水4)＋酉 7＝11、匯＝匚＋淮(氵)＝14、初＝衤(衣6)＋刀＝9。
 *     拆字用 cjkvi-ids 的 ids.txt（https://github.com/cjkvi/cjkvi-ids，GPLv2；原始文件不进 Git，只入库算出的笔画）；
 *     本次 ids.txt 的 sha256 = bfc70a8c09f9f5616ebf0543bd6681e67314e9f7ae2307e5ae8c6f15bdc5c6a6（2026-12-07 取自 master）。
 *     旧字形：「成」作偏旁按 7 画（城 10、誠 14，书中一致）。
 *     不作部首的艹、辶、阝不还原：试过一并还原（V1，脚本历史见提交说明），与书中已录字的一致数反而下降，且出现蓮 20、護 23 这类书中没有的数；
 *     B092 自己也是燁 16（華里的艹不还原）。与三书逐字比对：B092 295／317、B094 69／75、B095 1210／1280（B095 只还原部首，差异属预期）。
 *     shortcut: 「月」作偏旁分不清月亮还是肉，不还原（作部首的肉月照上一步还原）；其他新旧字形差异遇到再补。
 *   一至十按数值计画（合编稿统一口径）。
 * 拼音：以 Unihan kTGHZ2013（《通用规范汉字表》所注读音）为准，另存 pinyin-pro 的多音读法作参考。
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '../../../..');
const app = path.join(root, 'apps/huangli/node_modules');
const { pinyin } = require(path.join(app, 'pinyin-pro'));
const OpenCC = require(path.join(app, 'opencc-js'));
const toTrad = OpenCC.Converter({ from: 'cn', to: 't' });

const dir = process.argv[2];
const idsFile = process.argv[3];
if (!dir || !idsFile) throw new Error('用法：node build_zi.cjs <Unihan 解压目录> <ids.txt>');

// ---- 拆字：字 → 结构式（优先取标 T 的台湾字形写法）
const IDS = new Map();
for (const line of fs.readFileSync(idsFile, 'utf8').split(/\r?\n/)) {
  if (!line.startsWith('U+')) continue;
  const [, ch, ...alts] = line.split('\t');
  const pick = alts.find((a) => /\[[^\]]*T[^\]]*\]/.test(a)) ?? alts[0];
  if (pick) IDS.set(ch, pick.replace(/\[[^\]]*\]/g, '').trim());
}
const IDC = (c) => c >= '⿰' && c <= '⿻';
const arity = (c) => (c === '⿲' || c === '⿳' ? 3 : 2);
/** 拆成最底层的偏旁，记下是否在左右结构的左边。 */
function leaves(ch, depth = 0, left = false) {
  const ids = IDS.get(ch);
  if (depth > 6 || !ids || ids === ch || ADD[ch] != null) return [{ c: ch, left }];
  const cs = [...ids];
  let i = 0;
  const walk = (l) => {
    const c = cs[i++];
    if (c === undefined) return [];
    if (!IDC(c)) return leaves(c, depth + 1, l);
    const n = arity(c);
    const out = [];
    for (let k = 0; k < n; k++) out.push(...walk((c === '⿰' || c === '⿲') && k === 0));
    return out;
  };
  return walk(left);
}
/** 不作部首时也还原的偏旁加几画（相对繁体实写）；王只在左边（玉字旁）才算。 */
const ADD = { 氵: 1, 扌: 1, 忄: 1, 犭: 1, 礻: 1, 衤: 1, 成: 1 };
const addOf = (x) => (x.c === '王' ? (x.left ? 1 : 0) : ADD[x.c] ?? 0);
/** 作部首的那一个偏旁已还原：部首号 → 它在拆字里的样子。 */
const RAD_FORM = { 85: ['氵'], 64: ['扌'], 61: ['忄'], 94: ['犭'], 113: ['礻'], 145: ['衤'], 96: ['王'] };
/** 不作部首的偏旁还原后多出的画数。 */
function extra(ch) {
  if (ch === '成') return 0;
  const rad = Number(((U.get(ch)?.kRSUnicode ?? '').match(/^(\d+)/) ?? [])[1]);
  const ls = leaves(ch).filter((x) => addOf(x) > 0);
  const own = RAD_FORM[rad];
  if (own) {
    const k = ls.findIndex((x) => own.includes(x.c));
    if (k >= 0) ls.splice(k, 1);
  }
  return ls.reduce((s, x) => s + addOf(x), 0);
}

// ---- 读 Unihan：码位 → 字段 → 值
const U = new Map();
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.txt'))) {
  for (const line of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) {
    if (!line.startsWith('U+')) continue;
    const [cp, key, val] = line.split('\t');
    if (!['kRSUnicode', 'kTotalStrokes', 'kTGHZ2013', 'kTraditionalVariant'].includes(key)) continue;
    const ch = String.fromCodePoint(parseInt(cp.slice(2), 16));
    if (!U.has(ch)) U.set(ch, {});
    U.get(ch)[key] = val.trim();
  }
}

// ---- 康熙 214 部首各自的笔画（部首号区间）
const RAD_RANGES = [[1, 6, 1], [7, 29, 2], [30, 60, 3], [61, 94, 4], [95, 117, 5], [118, 146, 6], [147, 166, 7], [167, 175, 8], [176, 186, 9], [187, 194, 10], [195, 200, 11], [201, 204, 12], [205, 208, 13], [209, 210, 14], [211, 211, 15], [212, 213, 16], [214, 214, 17]];
const radStrokes = (n) => RAD_RANGES.find(([a, b]) => n >= a && n <= b)[2];
const NUM = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };

/** Unihan kTotalStrokes 可有两个值：前一个是大陆字形，后一个是台湾字形（繁体）；取繁体字形的。 */
const totalHant = (ch) => {
  const v = (U.get(ch)?.kTotalStrokes ?? '').split(' ').filter(Boolean).map(Number);
  return v.length ? v[v.length - 1] : null;
};
/**
 * 一个字（按繁体字形）的康熙笔画；查不到返回 null。
 * 取「部首本字笔画＋余画」与「繁体实写笔画」中较大的一个（偏旁还原只会多不会少；两种字形计数口径不一时取康熙多的一说）；
 * 字本身就是部首（余画 0，如「才」）时取实写笔画。
 * 这条规则是拿三书已录 1 672 字比较四种算法后选的一致最多的（kangxi_variants.cjs：A 1568、B 1564、C 1580、D 1567）。
 */
function kangxi(ch) {
  if (NUM[ch]) return NUM[ch];
  const b = kangxiRad(ch);
  return b == null ? b : b + extra(ch);
}
/** 只还原作部首的偏旁（上一版算法；全部还原在此基础上加 extra）。 */
function kangxiRad(ch) {
  const total = totalHant(ch);
  const rs = U.get(ch)?.kRSUnicode;
  const m = rs ? /^(\d+)('*)\.(-?\d+)/.exec(rs.split(' ')[0]) : null;
  if (!m) return total;
  const res = Number(m[3]);
  if (res === 0) return total ?? radStrokes(Number(m[1]));
  const restored = radStrokes(Number(m[1])) + res;
  return total == null ? restored : Math.max(restored, total);
}
const cpChar = (s) => String.fromCodePoint(parseInt(s.replace('U+', '').split('<')[0], 16));

// ---- 字库
const chars = [...U.entries()].filter(([, v]) => v.kTGHZ2013).map(([ch]) => ch).sort((a, b) => a.codePointAt(0) - b.codePointAt(0));
const out = [];
let multi = 0, noKx = 0;
for (const s of chars) {
  const v = U.get(s);
  const variants = (v.kTraditionalVariant ?? '').split(' ').filter(Boolean).map(cpChar);
  const trads = variants.length ? variants : [s];
  const cc = toTrad(s);
  const t0 = trads.includes(cc) ? cc : trads[0];
  const kx = kangxi(t0);
  if (kx == null) noKx++;
  if (trads.length > 1) multi++;
  const py = [...new Set(v.kTGHZ2013.split(' ').map((x) => x.split(':')[1]).filter(Boolean).flatMap((x) => x.split(',')))];
  const ppy = pinyin(s, { multiple: true, type: 'array' });
  out.push({
    z: s,
    fan: t0,
    ...(trads.length > 1 ? { fan_all: trads.map((t) => ({ z: t, kx: kangxi(t) })) } : {}),
    kx,
    bu: Number(((U.get(t0)?.kRSUnicode ?? '').match(/^(\d+)/) ?? [])[1]) || null,
    bihua_fan: totalHant(t0),
    bihua_jian: Number((v.kTotalStrokes ?? '').split(' ')[0]) || null,
    py,
    ...(ppy.join() !== py.join() ? { py_more: ppy } : {}),
  });
}
const byZi = new Map(out.map((e) => [e.z, e]));

// ---- 与三书已录笔画逐字比对（书里的字头多为简体，按本库换成繁体后的康熙笔画比）
const D = (f) => JSON.parse(fs.readFileSync(path.join(root, 'docs/sources/data', f), 'utf8'));
const book = [];
const take = (src, z, n, page) => {
  if (typeof z === 'string' && [...z].length === 1 && Number.isInteger(n) && n > 0) book.push({ src, z, n, page: page ?? null });
};
for (const e of D('B095-zidian.json').entries ?? D('B095-zidian.json').chars ?? []) take('B095', e.字 ?? e.zi ?? e.char, e.笔画 ?? e.康熙笔画 ?? e.stroke, e.页 ?? e.page);
for (const e of D('B094-zidian.json').entries ?? []) take('B094', e.字 ?? e.zi ?? e.char, e.笔画 ?? e.stroke, e.页 ?? e.page);
{
  const z = D('B092-zi-all.json');
  for (const e of z.zi ?? []) for (const x of e.bihua_book ?? []) take('B092', e.zi, x.bihua, x.page);
}
const cmp = { same: 0, diff: [], notInLib: [] };
for (const b of book) {
  const e = byZi.get(b.z) ?? [...byZi.values()].find((x) => x.fan === b.z);
  if (!e) { cmp.notInLib.push(b); continue; }
  const alts = e.fan_all ? e.fan_all.map((x) => x.kx) : [e.kx];
  if (alts.includes(b.n)) cmp.same++;
  else cmp.diff.push({ ...b, fan: e.fan, kx: e.kx, ...(e.fan_all ? { fan_all: e.fan_all } : {}) });
}

// ---- 自检
const assert = (c, m) => { if (!c) throw new Error('自检失败：' + m); };
assert(out.length === 8105, `《通用规范汉字表》应为 8105 字，实得 ${out.length}`);
assert(byZi.get('河').kx === 9 && byZi.get('汇').fan === '匯' && byZi.get('四').kx === 4, '例字：河 9、汇→匯、四按数值 4');
assert(byZi.get('张').kx === 11 && byZi.get('陈').kx === 16 && byZi.get('芳').kx === 10, '例字：张 11、陈 16（左阝 8）、芳 10（艹 6）');
assert(byZi.get('酒').kx === 11 && byZi.get('汇').kx === 14 && byZi.get('城').kx === 10 && byZi.get('诚').kx === 14, '偏旁还原：酒 11、匯 14；旧字形 城 10、誠 14');
assert(out.every((e) => e.py.length > 0), '每字都有拼音');

const meta = {
  source: 'Unicode Unihan 18.0.0（Unicode License v3）：kTGHZ2013《通用规范汉字表》字目与读音、kTraditionalVariant 繁体、kRSUnicode 部首余画、kTotalStrokes；opencc-js 1.4.2（MIT／Apache-2.0）定首选繁体；pinyin-pro 3.29.5（MIT）补多音读法',
  decision: '创始人 2026-12-07：「这个要做选康熙笔画库和带声调的拼音库」「同意，建字库」（D-0015）',
  rule: '康熙笔画 = 繁体字部首本字笔画 + 余画；不作部首的氵扌忄犭礻衤与左王也按本字还原（拆字据 cjkvi-ids，GPLv2）；「成」按旧字形 7 画；一至十按数值；一简多繁的字列 fan_all，让用户按字义确认',
  note: 'z 简体字；fan 首选繁体；kx 康熙笔画（按 fan）；bu 繁体字的康熙部首号（1–214）；bihua_fan 繁体实写笔画；bihua_jian 简体笔画；py 规范读音（带声调）；py_more pinyin-pro 给出的其他读法。生成：docs/sources/scripts/B092-B096-起名/build_zi.cjs',
  count: out.length,
  multi_fan: multi,
  no_kx: noKx,
};
fs.writeFileSync(path.join(root, 'docs/sources/data/qiming-zi.json'), JSON.stringify({ ...meta, chars: out }) + '\n');
fs.writeFileSync(
  path.join(root, 'docs/sources/data/qiming-zi-check.json'),
  JSON.stringify({ note: '本库康熙笔画与三书已录笔画逐字比对（书中笔画各有自定之处，不一致不等于本库错）', book_total: book.length, same: cmp.same, diff_count: cmp.diff.length, not_in_lib: cmp.notInLib.length, diff: cmp.diff, not_in_lib_list: cmp.notInLib }, null, 1) + '\n',
);
console.log(`字库 ${out.length} 字；一简多繁 ${multi}；查不到康熙笔画 ${noKx}`);
console.log(`三书已录 ${book.length} 字：一致 ${cmp.same}，不一致 ${cmp.diff.length}，本库未收 ${cmp.notInLib.length}`);
for (const src of ['B092', 'B094', 'B095']) {
  const all = book.filter((b) => b.src === src && !cmp.notInLib.includes(b)).length;
  console.log(`  ${src}：${all - cmp.diff.filter((d) => d.src === src).length}／${all} 一致`);
}
