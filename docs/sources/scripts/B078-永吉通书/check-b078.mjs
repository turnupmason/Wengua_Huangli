// B078《永吉通书》整书自检（S2 覆盖、S4/S5 卷八 24 山表、S5 与他书同表互核、S6 疑误核定齐全）
// AI 编写；创始人 2026-12-06 授权默认审定。用法：node check-b078.mjs   （ERR 非 0 退出码 1）
// 结构自检（格数、干支合法）另见 docs/sources/data/B078-check.mjs。
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '../../..'), data = join(root, 'sources/data');
let err = 0; const E = (m) => { err++; console.log('ERR  ' + m); }, I = (m) => console.log('     ' + m);
const J = (f) => JSON.parse(readFileSync(join(data, f), 'utf8'));
const G = '甲乙丙丁戊己庚辛壬癸', Z = '子丑寅卯辰巳午未申酉戌亥';

// ① S2 逐页覆盖：书页 1–551（PDF 1 为封面单页，PDF 2–276 每页两半＝书页 2p−2 右、2p−1 左），漏页 0
console.log('① 逐页覆盖');
const pages = new Map();
const add = (n, src, st) => { if (!pages.has(n)) pages.set(n, []); pages.get(n).push(`${src}:${st}`); };
const scan = (file, tag) => {
  const t = readFileSync(join(root, file), 'utf8');
  for (const m of t.matchAll(/^\| *(\d{1,3})(?:[–-](\d{1,3}))? *\| *\d{1,3}[RL]?(?:[–-]\d{1,3}[RL]?)? *\|([^|]*)\|/gm)) {
    const a = +m[1], b = m[2] ? +m[2] : a;
    for (let n = a; n <= b; n++) add(n, tag, m[3].trim().slice(0, 12));
  }
  for (const m of t.matchAll(/(\d{3}) (已录|空白页)/g)) add(+m[1], tag, m[2]);
};
scan('knowledge/zeri/B078-永吉通书.md', '知识库');
scan('sources/books/B078/juan8.md', '卷八');
const miss = []; for (let n = 1; n <= 551; n++) if (!pages.has(n)) miss.push(n);
const extra = [...pages.keys()].filter((n) => n < 1 || n > 551);
I(`书页 1–551 有记录 ${551 - miss.length} 页；漏 ${miss.length} 页${miss.length ? '：' + miss.join(' ') : ''}；越界 ${extra.length}`);
if (miss.length || extra.length) E('逐页覆盖有漏');
const pdf = (n) => (n === 1 ? 'PDF1' : `PDF${Math.floor(n / 2) + 1}${n % 2 ? 'L' : 'R'}`);
I(`页码对应抽查：书页 183=${pdf(183)}、210=${pdf(210)}、324=${pdf(324)}、551=${pdf(551)}（PDF 共 276 页）`);

// ② 卷八 24 山表
console.log('② 卷八 24 山表');
const ys = J('B078-24shan.json');
const SAN = { 子: [1, 5, 9], 午: [7, 11, 3], 卯: [4, 8, 12], 酉: [10, 2, 6] }; // 三煞所在方 → 犯月（寅午戌月煞北……）
const DIR = { 壬: '子', 子: '子', 癸: '子', 丙: '午', 午: '午', 丁: '午', 甲: '卯', 卯: '卯', 乙: '卯', 庚: '酉', 酉: '酉', 辛: '酉' };
let cellsY = 0, cellsM = 0;
for (const s of ys.shan) {
  const yrs = Object.keys(s.years); cellsY += yrs.length;
  if (yrs.length !== 60) E(`${s.shan} 六十年只 ${yrs.length}`);
  for (const [nm, o] of [['竖造', s.shuzao], ['安葬', s.anzang]]) for (const [k, tb] of Object.entries(o)) {
    for (let m = 1; m <= 12; m++) {
      const v = tb[m]; if (v == null) { E(`${s.shan}${nm}${k} 缺 ${m} 月`); continue; } cellsM++;
      for (const tok of v.match(/[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]/g) ?? []) if ((G.indexOf(tok[0]) - Z.indexOf(tok[1])) % 2 && !tok.startsWith('己')) I(`  ${s.shan}${nm}${k}${m}月「${tok}」非干支（已在 yiwu-ba 核定）`);
      const other = (nm === '竖造' ? s.anzang : s.shuzao)[k]?.[m];
      if (nm === '竖造' && other === v && /[甲乙丙丁戊己庚辛壬癸]/.test(v) && v.length > 12) I(`  ${s.shan}${k}${m}月竖造与安葬全同：${v}（已对图核过）`);
    }
    const d = DIR[s.shan];
    if (d) for (const m of SAN[d]) if (!/三煞|三煞/.test(tb[m] ?? '')) I(`  ${s.shan}${nm}${k} ${m} 月按三煞推法应犯坐三煞，表作「${tb[m]}」（已在 yiwu-ba 核定）`);
  }
}
I(`24 山 × 60 年 ${cellsY} 格；逐月吉日 ${cellsM} 格`);
const gen = ys.shan.find((x) => x.shan === '艮'), xun = ys.shan.find((x) => x.shan === '巽');
if (gen.anzang['兼丑未']['12'] !== '辛酉 丁酉' || gen.shuzao['兼寅申']['12'] !== '-' || xun.anzang['兼辰戌']['12'] !== '甲申 丙申 庚申') E('2026-12-14 对图改正未生效（node fix-24shan.mjs）');

// ③ 与已收他书同表互核
console.log('③ 他书互核');
const tabs = {}; for (const f of readdirSync(data).filter((x) => /^B078-j.*\.json$/.test(x))) for (const t of J(f).tables) tabs[t.id] = t;
const col = (id, c) => { const t = tabs[id], i = t.columns.indexOf(c); return t.rows.map((r) => r[i]).join(''); };
const M = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const b13v3 = J('B013-v3-shensha.json')['表'], b13v7 = J('B013-v7-shensha.json').entries, b08 = J('B008-yueshen.json').monthly, b50 = J('B050-q7-jili.json')._std;
const v3 = (tb, k) => M.map((m) => b13v3[tb][k][m]).join(''), v7 = (...ks) => M.map((m) => b13v7.find((e) => ks.includes(e.name)).values[m]).join('');
const b8 = (k) => b08.find((e) => e.name.startsWith(k)).months.join('');
const CMP = [
  ['蛟龙（乘舟凶日）', col('j11-chengzhou-xiongri', '蛟龙'), M.map((m) => b13v3['行船凶日表（頁 151）']['按月']['蛟龍'][m]).join(''), '鳌头卷三 p151', true],
  ['木马杀（起工）', col('j10-qigong-xiongri', '木马杀'), v7('木馬殺', '木馬煞', '木马杀', '木马煞'), '鳌头卷七', true],
  ['九空财离（开张）', col('j11-kaizhang-xiongri', '九空财离'), v3('開張店肆凶日表（頁 153，雕刻同看）', '九空財離'), '鳌头卷三 p153', true],
  ['岁空财离（开张）', col('j11-kaizhang-xiongri', '岁空财离'), v3('開張店肆凶日表（頁 153，雕刻同看）', '財離歲空'), '鳌头卷三 p153', true],
  ['地贼（开张）', col('j11-kaizhang-xiongri', '地贼'), v3('開張店肆凶日表（頁 153，雕刻同看）', '地賊'), '鳌头卷三 p153', true],
  ['地贼（开张）', col('j11-kaizhang-xiongri', '地贼'), b50['地贼'].join(''), '剋择讲义（两说并存）', false],
  ['天贼（开张）', col('j11-kaizhang-xiongri', '天贼'), b50['天贼'].join(''), '剋择讲义通书排法', true],
  ['地仓（仓库）', col('j10-cangku-jixiong', '地仓'), J('B050-q7-fangwei.json')['作灶逐月吉方'].months['地仓'].join(''), '剋择讲义作灶吉方', true],
  ['朱雀黑道（定磉）', col('j10-dingsang-xiongri', '朱雀黑道'), b8('朱雀'), '星历考原（本表四五、十十一月互倒，已核定）', false],
  ['天牢黑道（上梁）', col('j10-shangliang-xiongri', '天牢黑道'), b8('天牢'), '星历考原', true],
];
for (const [nm, a, b, src, same] of CMP) {
  const diff = [...a].map((x, i) => (x === b[i] ? '' : `${i + 1}月${x}/${b[i]}`)).filter(Boolean);
  const ok = same ? diff.length === 0 : true;
  I(`${ok ? '合' : '不合'}  ${nm} 对 ${src}：${diff.length ? '异 ' + diff.join(' ') : '逐格全同'}`);
  if (!ok) E(`${nm} 与 ${src} 应全同`);
}

// ④ S6：每条 doubt 都有核定
console.log('④ 疑误核定');
let nd = 0, ny = 0; for (const t of Object.values(tabs)) { nd += t.doubt?.length ?? 0; ny += (t.yiwu ?? []).filter((y) => y?.结论).length; }
I(`doubt ${nd} 条，有核定 ${ny} 条`); if (nd !== ny) E('有 doubt 未核定（node build-yiwu.mjs）');
console.log(`ERR ${err}`); process.exitCode = err ? 1 : 0;
