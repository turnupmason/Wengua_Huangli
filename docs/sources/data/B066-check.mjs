// B066《诹吉便览》逐日页与《八门九星阴阳二遁》逐日图 自检脚本（AI 编写；创始人 2026-12-06 授权默认审定）
// 用法：node docs/sources/data/B066-check.mjs [文件…]   默认检查同目录 B066-zhuji.json、B066-erdun.json
// 只用干支推算可验证的栏位（贵神方位本书逐日不同，不查）：建除、纳音、日体（义专制伐宝）、三元紫白入中宫、时辰干支（五鼠遁）、
// 时辰黄黑道、日禄、日破、日建、旬空、截路空亡、五不遇、天乙贵人；逐月吉神中的天恩、天德、月德、天德合、月德合、天赦；
// 同日干各日的喜神方位一致；二遁图八门、九星各不重复。宜事用字做频次表，便于发现错字。
// 出错（ERR）= 与推算不合，须回图复核；提示（WARN）= 书可能另有体例，记录即可。
//
// 录入格式（两种文件都可以是整本或分段片段，片段用 {"days":[...]} 或 {"charts":[...]}）：
// 逐日页 day = { day:"甲子", pdf:"7L 8R 8L 9R", nayin:"海中金", riti:"义", wuxing:"金",
//   zibai:{ 冬至:["一白","七赤","四绿"], 夏至:["九紫","三碧","六白"] },          // 上元、中元、下元
//   months:[ { m:1, jc:"开", ji:["天恩",…], xiong:["灾煞",…], yi:["祭祀",…], yi_raw:"宜祭祀入学沐浴" } ×12 ],
//   hours:[ { gz:"甲子", shen:["日建","金匮"] } ×12 ],
//   xishen:"东北方", guishen:"西南方", lines:[ 原页其余各行照录 ], mingyi:[ 生命宜忌各行 ], doubt:[ 存疑 ] }
// 二遁图 chart = { dun:"阳"|"阴", day:"己卯", pdf:"180R", title:"己卯伐日城头土", riti:"伐", nayin:"城头土",
//   palaces:{ 坎:{men:"休",xing:"青龙",xj:"吉"}, 坤:{…}, 震, 巽, 乾, 兑, 艮, 离, 中:{xing:"太乙",xj:"吉"} },
//   hours:[ { gz:"甲子", shen:["天乙贵人","司命"] } ×12 ], text:"天瑞天恩……休门吉", doubt:[ ] }
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const G = '甲乙丙丁戊己庚辛壬癸', Z = '子丑寅卯辰巳午未申酉戌亥';
const JC = '建除满平定执破危成收开闭';
const NUM = ['', '一白', '二黑', '三碧', '四绿', '五黄', '六白', '七赤', '八白', '九紫'];
const NAYIN = '海中金 炉中火 大林木 路旁土 剑锋金 山头火 涧下水 城头土 白蜡金 杨柳木 泉中水 屋上土 霹雳火 松柏木 长流水 沙中金 山下火 平地木 壁上土 金箔金 覆灯火 天河水 大驿土 钗钏金 桑柘木 大溪水 沙中土 天上火 石榴木 大海水'.split(' ');
const NAYIN_ALIAS = { 井泉水: '泉中水' }; // 甲申乙酉纳音通行异名
const DAO = ['青龙', '明堂', '天刑', '朱雀', '金匮', '天德', '白虎', '玉堂', '天牢', '元武', '司命', '勾陈'];
const DAO_ALIAS = { 宝光: '天德', 玄武: '元武' };
const WX_G = '木木火火土土金金水水', WX_Z = '水土木木土火火土金金土水';
const SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }, KE = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const LU = '寅卯巳午巳午申酉亥子';                       // 日禄：甲寅 乙卯 丙戊巳 丁己午 庚申 辛酉 壬亥 癸子
const GUI = ['丑未', '子申', '亥酉', '亥酉', '丑未', '子申', '丑未', '午寅', '巳卯', '巳卯']; // 甲戊庚牛羊……
const LUKONG = ['申酉', '午未', '辰巳', '寅卯', '子丑戌亥'];  // 甲己 乙庚 丙辛 丁壬 戊癸（本书戊癸日戌亥亦注路空，合「戊癸子丑与戌亥」一说）
const XISHEN = ['东北方', '西北方', '西南方', '正南方', '东南方'];
const PALACE = { 坎: 1, 坤: 2, 震: 3, 巽: 4, 中: 5, 乾: 6, 兑: 7, 艮: 8, 离: 9 };
const MEN = '休生伤杜景死惊开'.split(''), XING = ['太乙', '摄提', '轩辕', '招摇', '天符', '青龙', '咸池', '太阴', '天乙'];
// 逐月可推的吉神（月序 1=正月寅）
const TIANDE = '丁申壬辛亥甲癸寅丙乙巳庚', TIANDEHE = '壬巳丁丙寅己戊亥辛庚申乙';
const YUEDE = '丙甲壬庚丙甲壬庚丙甲壬庚', YUEDEHE = '辛己丁乙辛己丁乙辛己丁乙';
const TIANEN = new Set('甲子 乙丑 丙寅 丁卯 戊辰 己卯 庚辰 辛巳 壬午 癸未 己酉 庚戌 辛亥 壬子 癸丑'.split(' '));
const TIANSHE = { 1: '戊寅', 2: '戊寅', 3: '戊寅', 4: '甲午', 5: '甲午', 6: '甲午', 7: '戊申', 8: '戊申', 9: '戊申', 10: '甲子', 11: '甲子', 12: '甲子' };

// 繁→简（只收本书栏位会用到的字），录入时尽量直接写简体
const T2S = Object.fromEntries([...'黃龍貴門開傷驚滿執義專寶祿陳軒轅攝陰匱絕靑鉤虛時閉離兌鑪爐劍鋒頭澗蠟楊靂長燈驛釵釧綠剋東壽遯'].map((c, i) => [c, '黄龙贵门开伤惊满执义专宝禄陈轩辕摄阴匮绝青勾虚时闭离兑炉炉剑锋头涧蜡杨雳长灯驿钗钏绿克东寿遁'[i]]));
const norm = (s) => { const t = [...String(s ?? '')].map((c) => T2S[c] || c).join('').trim(); return t === '和' ? '专' : t; };

const gzIndex = (gz) => { const g = G.indexOf(gz[0]), z = Z.indexOf(gz[1]); if (g < 0 || z < 0 || (g - z) % 2) return -1; return (6 * g - 5 * z + 60) % 60; };
const gzOf = (i) => G[i % 10] + Z[i % 12];
let err = 0, warn = 0;
const E = (where, msg) => { err++; console.log(`ERR  ${where}: ${msg}`); };
const W = (where, msg) => { warn++; console.log(`WARN ${where}: ${msg}`); };

function riti(gz) {
  const a = WX_G[G.indexOf(gz[0])], b = WX_Z[Z.indexOf(gz[1])];
  if (a === b) return '专'; // 本书二遁图同气日作「和日」，比较时视同「专」
  if (SHENG[b] === a) return '义'; if (SHENG[a] === b) return '宝'; if (KE[a] === b) return '制'; return '伐';
}

function checkHours(where, gz, hours, isChart = false) {
  if (!Array.isArray(hours) || hours.length !== 12) { E(where, `时辰应 12 个，实为 ${hours?.length}`); return; }
  const g = G.indexOf(gz[0]), z = Z.indexOf(gz[1]);
  const start = (g % 5) * 2;                                   // 五鼠遁：甲己日甲子时……
  const qinglong = [8, 10, 0, 2, 4, 6][z % 6];                 // 子午日青龙在申……
  const xunkong = [(z - g + 10 + 12) % 12, (z - g + 11 + 12) % 12];
  const wbyStem = G[(g + 6) % 10];                             // 五不遇：时干克日干且同阴阳
  hours.forEach((h, i) => {
    const w = `${where} ${Z[i]}时`;
    const want = G[(start + i) % 10] + Z[i];
    if (norm(h.gz) !== want) E(w, `干支录为 ${h.gz}，五鼠遁应为 ${want}`);
    const shen = (h.shen || []).map((s) => DAO_ALIAS[norm(s)] || norm(s));
    const dao = shen.filter((s) => DAO.includes(s));
    const wantDao = DAO[(i - qinglong + 12) % 12];
    if (dao.length !== 1 || dao[0] !== wantDao) E(w, `黄黑道录为 [${dao}]，应为 ${wantDao}`);
    // 「贵人」只认天乙贵人（福星贵人、天官贵人另是一神）
    const has = (n) => shen.some((s) => (n === '贵人' ? s === '贵人' || s.includes('天乙贵人') || s === '阳贵' || s === '阴贵' : s.includes(n)));
    // 贵人有异说，不合只提示；二遁图不标日建
    const chk = (name, expect) => { if (expect && !has(name) && !(isChart && name === '日建')) W(w, `应有「${name}」未录`); if (!expect && has(name)) (name === '贵人' ? W : E)(w, `不应有「${name}」`); };
    chk('日禄', Z.indexOf(LU[g]) === i);
    chk('日破', (z + 6) % 12 === i);
    chk('日建', z === i);
    chk('旬空', xunkong.includes(i));
    chk('路空', LUKONG[g % 5].includes(Z[i]));
    chk('五不遇', want[0] === wbyStem);
    chk('贵人', GUI[g].includes(Z[i]));
  });
}

function checkDay(d) {
  const gz = norm(d.day), where = `逐日 ${gz}`, i = gzIndex(gz);
  if (i < 0) { E(where, '日干支无效'); return; }
  if ((NAYIN_ALIAS[norm(d.nayin)] || norm(d.nayin)) !== NAYIN[i >> 1]) E(where, `纳音录为 ${d.nayin}，应为 ${NAYIN[i >> 1]}`);
  if (d.riti && norm(d.riti) !== riti(gz)) E(where, `日体录为 ${d.riti}，应为 ${riti(gz)}`);
  const zb = d.zibai || {};
  [['冬至', [1, 7, 4], 1], ['夏至', [9, 3, 6], -1]].forEach(([k, st, dir]) => {
    const want = st.map((s) => NUM[(((s - 1 + dir * i) % 9) + 9) % 9 + 1]);
    if (!zb[k] || zb[k].map(norm).join() !== want.join()) E(where, `${k}三元紫白录为 ${zb[k]}，应为 ${want}`);
  });
  if (!Array.isArray(d.months) || d.months.length !== 12) E(where, `月份应 12 个，实为 ${d.months?.length}`);
  (d.months || []).forEach((mo) => {
    const m = mo.m, w = `${where} ${m}月`;
    const want = JC[(Z.indexOf(gz[1]) - (m + 1) + 24) % 12];
    if (norm(mo.jc) !== want) E(w, `建除录为 ${mo.jc}，应为 ${want}`);
    const ji = (mo.ji || []).map(norm), has = (n) => ji.includes(n);
    const exp = {
      天恩: TIANEN.has(gz),
      天德: TIANDE[m - 1] === gz[0] || TIANDE[m - 1] === gz[1],
      天德合: TIANDEHE[m - 1] === gz[0] || TIANDEHE[m - 1] === gz[1],
      月德: YUEDE[m - 1] === gz[0],
      月德合: YUEDEHE[m - 1] === gz[0],
      天赦: TIANSHE[m] === gz,
    };
    // 本书体例：天德、天德合落在地支的月份（二五八十一月）一律不列，不算缺
    const zhiMonth = (s) => Z.includes(s[m - 1]);
    const optional = { 天德: zhiMonth(TIANDE), 天德合: zhiMonth(TIANDEHE) };
    for (const [n, e] of Object.entries(exp)) { if (e && !has(n) && !optional[n]) W(w, `推算有「${n}」，未录`); if (!e && has(n)) W(w, `录有「${n}」，推算无`); }
    if (!mo.yi_raw) W(w, '宜事原文未录');
  });
  checkHours(where, gz, d.hours);
}

function checkChart(c) {
  const gz = norm(c.day), where = `${c.dun}遁 ${gz}`, i = gzIndex(gz);
  if (i < 0) { E(where, '日干支无效'); return; }
  if (c.nayin && (NAYIN_ALIAS[norm(c.nayin)] || norm(c.nayin)) !== NAYIN[i >> 1]) E(where, `纳音录为 ${c.nayin}，应为 ${NAYIN[i >> 1]}`);
  if (c.riti && norm(c.riti) !== riti(gz)) E(where, `日体录为 ${c.riti}，应为 ${riti(gz)}`);
  const p = c.palaces || {};
  const keys = Object.keys(PALACE);
  for (const k of keys) if (!p[k]) E(where, `缺 ${k} 宫`);
  const men = keys.filter((k) => k !== '中').map((k) => norm(p[k]?.men || ''));
  if ([...men].sort().join() !== [...MEN].sort().join()) E(where, `八门应各一，录为 ${men}`);
  const xing = keys.map((k) => norm(p[k]?.xing || ''));
  if ([...xing].sort().join() !== [...XING].sort().join()) E(where, `九星应各一，录为 ${xing}`);
  checkHours(where, gz, c.hours, true);
}

const here = dirname(fileURLToPath(import.meta.url));
const files = process.argv.slice(2).length ? process.argv.slice(2) : ['B066-zhuji.json', 'B066-erdun.json'].map((f) => join(here, f)).filter(existsSync);
const days = [], charts = [];
for (const f of files) {
  const j = JSON.parse(readFileSync(f, 'utf8'));
  days.push(...(j.days || [])); charts.push(...(j.charts || []));
}
days.forEach(checkDay); charts.forEach(checkChart);

// 同日干应一致的栏位
const byStem = {};
// 贵神方位本书随日干支而变（不只看日干），不查；喜神只看日干
for (const d of days) for (const k of ['xishen']) if (d[k]) ((byStem[k] ||= {})[norm(d.day)[0]] ||= new Set()).add(norm(d[k]));
for (const [k, m] of Object.entries(byStem)) for (const [s, set] of Object.entries(m)) if (set.size > 1) E(`${s}日 ${k}`, `同日干不一致：${[...set]}`);
for (const d of days) if (d.xishen && norm(d.xishen) !== XISHEN[G.indexOf(norm(d.day)[0]) % 5]) E(`逐日 ${d.day}`, `喜神录为 ${d.xishen}，应为 ${XISHEN[G.indexOf(norm(d.day)[0]) % 5]}`);

// 覆盖：六十甲子与两遁是否齐全
if (days.length) { const s = new Set(days.map((d) => norm(d.day))); const miss = [...Array(60).keys()].map(gzOf).filter((x) => !s.has(x)); if (miss.length) W('逐日', `缺 ${miss.length} 日：${miss.join(' ')}`); }
for (const dun of ['阳', '阴']) { const cs = charts.filter((c) => c.dun === dun); if (cs.length) { const s = new Set(cs.map((c) => norm(c.day))); const miss = [...Array(60).keys()].map(gzOf).filter((x) => !s.has(x)); if (miss.length) W(`${dun}遁`, `缺 ${miss.length} 日：${miss.join(' ')}`); } }

// 用字频次（只出现 1 次的名目最可能是错字）
const freq = {};
for (const d of days) for (const mo of d.months || []) for (const k of ['ji', 'xiong', 'yi']) for (const n of mo[k] || []) { const key = `${k}:${norm(n)}`; freq[key] = (freq[key] || 0) + 1; }
const rare = Object.entries(freq).filter(([, n]) => n === 1).map(([k]) => k);
if (rare.length) console.log(`INFO 只出现一次的名目（${rare.length}）：${rare.join(' ')}`);
console.log(`逐日 ${days.length} 日，二遁 ${charts.length} 图；ERR ${err}，WARN ${warn}`);
process.exitCode = err ? 1 : 0;
