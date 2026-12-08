/**
 * 生成起名工具「帮你配名字」用的候选字表 docs/sources/data/qiming-peizi.json。
 * 创始人 2026-12-07「自动配字……也要做」（D-0015）。
 *
 * 字从哪里来：只取书中明说「起名用字」的几份字表——
 *   《易经与起名》（B095）六十四卦起名用字：B095-guazi.json、B095-guazi-p157-p168.json、B095-guazi-p169.json、
 *     B095-六十四卦起名用字-p211.json、B095-六十四卦起名用字-p253.json；
 *   《起名指南》（B096）男女用字：B096-nannv.json（chars 与 names 里的字）。
 * 不用 B095 起名字库全部 1 280 字：那份字库按笔画排、不分字义，直接配会配出「坍」「附」这类字（2026-12-07 实测）。
 *
 * 去掉：① 任何一处书中注有不利说法的字（B095 字库「警示」、六十四卦用字的 flags 或断语里含同类词）；
 *       ② 字义不宜作名的字（EXCLUDE，整理者判断：虚词、方位干支、带衰败孤寒义的字等）。
 * 五行：B095 字库所注 → 六十四卦用字所注 → 空（空的照样可配，只是不参与补五行）。
 * 性别：书中「用于男名／女名」与《起名指南》男女倾向；两书相反的记作不分。
 *
 * 用法：node build_peizi.cjs   （在仓库任意目录运行；只读 docs/sources/data，写 qiming-peizi.json）
 * 自检：输出前断言每字都是单个汉字、五行只取金木水火土、EXCLUDE 的字都不在表里。
 */
const fs = require('fs');
const path = require('path');
const D = path.resolve(__dirname, '../../data');
const J = (f) => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'));

// shortcut: 字义筛选是整理者逐字看的一份黑名单，不是书中规则；发现不合适的字就加进来重跑。
const EXCLUDE = new Set([...'之而由从往有九甲申庚帝物子男妹粉柅阑簪纨绣鸳鸯鹞撷中大水石月斗里枝红银吉小言民位邑陵侯田人生方法西南得冰雷同先好鲜痕寒霜晦蹇虚遁过劳离未次异蒙渝坎困否剥损夬姤蛊噬嗑讼屯巽兑艮震涣睽遇咸豫萃井革渐归旅节孚既济亨自朋含师密素幽宗川向考疆省休时求莅众铉柱擢需庶复始汇豹虎徐杨程陆苏梁']);

const BAD = new Set(J('B095-zidian.json').entries.flatMap((e) => e.警示));
const badText = (s) => !!s && [...BAD].some((w) => s.includes(w));
const WX = new Set('金木水火土');

const z95 = new Map(J('B095-zidian.json').entries.map((e) => [e.字, e]));
const rec = new Map(); // 字 → { wx, sex:Set, from:Set, bad:boolean }
const add = (z, { wx = null, sex = null, from, bad = false }) => {
  if (!/^[一-鿿]$/.test(z)) return;
  const r = rec.get(z) ?? { wx: null, sex: new Set(), from: new Set(), bad: false };
  if (!r.wx && WX.has(wx)) r.wx = wx;
  if (sex) r.sex.add(sex);
  r.from.add(from);
  r.bad ||= bad;
  rec.set(z, r);
};
const sexOf = (s) => (!s ? null : /女不宜/.test(s) ? null : /女/.test(s) ? '女' : /男/.test(s) ? '男' : null);

for (const e of J('B095-guazi.json').items) add(e.字, { wx: e.五行, sex: sexOf(e.性别), from: 'B095', bad: badText(e.要点) });
for (const e of J('B095-guazi-p157-p168.json').items) add(e.字, { wx: e.五行_书, sex: sexOf(e.性别_书), from: 'B095', bad: badText(e.断语关键词) });
for (const e of J('B095-guazi-p169.json').entries) add(e.字, { wx: e.五行, sex: sexOf(e.性别), from: 'B095', bad: badText(e.要点) });
for (const f of ['B095-六十四卦起名用字-p211.json', 'B095-六十四卦起名用字-p253.json'])
  for (const e of J(f).chars) add(e.char, { wx: e.wuxing, sex: sexOf(e.gender), from: 'B095', bad: badText(e.keywords) || e.flags.some((x) => badText(x) || /克|刑|厄|孤独|离祖|欠子/.test(x)) });
const nn = J('B096-nannv.json');
for (const e of nn.chars) add(e.字, { sex: e.倾向 === '男' || e.倾向 === '女' ? e.倾向 : null, from: 'B096' });
for (const e of nn.names) for (const c of e.名) add(c, { sex: e.倾向 === '男' || e.倾向 === '女' ? e.倾向 : null, from: 'B096' });

const out = [];
for (const [z, r] of rec) {
  const z5 = z95.get(z);
  if (r.bad || (z5 && z5.警示.length) || EXCLUDE.has(z)) continue;
  const sex = r.sex.size === 1 ? [...r.sex][0] : z5 && (z5.性别 === '男' || z5.性别 === '女') ? z5.性别 : null;
  if (z5?.性别 === '女不宜' && sex === '女') continue;
  out.push({ z, wx: (z5 && WX.has(z5.五行) ? z5.五行 : r.wx) ?? null, sex, from: [...r.from].sort() });
}
out.sort((a, b) => a.z.localeCompare(b.z, 'zh'));

// 自检
for (const e of out) {
  if (!/^[一-鿿]$/.test(e.z)) throw new Error(`不是单个汉字：${e.z}`);
  if (e.wx && !WX.has(e.wx)) throw new Error(`五行不对：${e.z} ${e.wx}`);
  if (EXCLUDE.has(e.z)) throw new Error(`排除字漏网：${e.z}`);
}
const file = path.join(D, 'qiming-peizi.json');
fs.writeFileSync(
  file,
  JSON.stringify(
    {
      source: '《易经与起名》（B095）六十四卦起名用字与《起名指南》（B096）男女用字合编；生成脚本 docs/sources/scripts/B092-B096-起名/build_peizi.cjs',
      decision: '创始人 2026-12-07「自动配字……也要做」；D-0015',
      note: 'AI 录入整理；创始人 2026-12-06 授权默认审定。去掉书中注有不利说法的字和整理者判断字义不宜作名的字（脚本 EXCLUDE）。wx＝字五行（B095 所注），sex＝男／女／null（不分）。',
      count: out.length,
      zi: out,
    },
    null,
    1,
  ) + '\n',
);
console.log(`qiming-peizi.json：${out.length} 字；男 ${out.filter((e) => e.sex === '男').length}，女 ${out.filter((e) => e.sex === '女').length}，不分 ${out.filter((e) => !e.sex).length}；无五行 ${out.filter((e) => !e.wx).length}`);
console.log(out.map((e) => e.z).join(''));
