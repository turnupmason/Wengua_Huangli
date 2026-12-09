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
 * 五行：B095 字库所注 → 六十四卦用字所注 → 《五行起名详解》（B092）所注、偏旁、声母（见 b092Wx）；每字都要有五行。
 * 性别：书中「用于男名／女名」与《起名指南》男女倾向；两书相反的记作不分。
 *
 * 用法：node build_peizi.cjs   （在仓库任意目录运行；只读 docs/sources/data，写 qiming-peizi.json）
 * 自检：输出前断言每字都是单个汉字、五行只取金木水火土、EXCLUDE 的字都不在表里、qiming-ziyi.json 里都有字义。
 */
const fs = require('fs');
const path = require('path');
const D = path.resolve(__dirname, '../../data');
const J = (f) => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'));

// shortcut: 字义筛选是整理者逐字看的一份黑名单，不是书中规则；发现不合适的字就加进来重跑。
const EXCLUDE = new Set([...'之而由从往有九甲申庚帝物子男妹粉柅阑簪纨绣鸳鸯鹞撷中大水石月斗里枝红银吉小民位邑陵侯田人生方法西南得冰雷同先好鲜痕寒霜晦蹇虚遁过劳离未次异蒙渝坎困否剥损夬姤蛊噬嗑讼屯巽兑艮震涣睽遇咸豫萃井革渐归旅节孚既济亨自朋含师密素幽宗川向考疆省休时求莅众铉柱擢需庶复始汇豹虎徐杨程陆苏梁' +
  // 2026-12-07 试用里配出「张豹纶」「黄望耕」「赵娥剑」「赵泉敦」「李强慎」「李季聪」「李商荣」等怪名（u1、u4、u5）：
  // 再去掉作名少见、过时（发富贵旺福顺喜学兴进业利……）、兼作排行（伯仲叔季）、像姓（高严商施虞柳）、意思偏冷僻的字
  '发根耕敦高严商慎季剑叔厚实让识俭谋遂施童辅爵魁旺富贵福顺喜娣娆娱荻涤劼舫鹭鹰汶潜业利历经学兴进显征政治权群伯仲增载誉延仰武卫榆非虞道开临圣祖柳坦善望' +
  // 第二轮（六个姓、男女各读前 24 个）：纶龄昆泉金鼎廉鹤桂贞娥砚朝闻泰壮奇正照珠庄观莺 配出来多半拗口或过时
  '纶龄昆泉金鼎廉鹤桂贞娥砚朝闻泰壮奇正照珠庄观莺芙爱知' +
  // 第三轮（创始人 2026-12-07「张鸣刚」「赵强超」这类生硬的不要）：过硬、过直白的字
  '刚强超威军妮' +
  // 第四轮（第二轮试用 u1 n1 n2 u3：「陈美元」「陈蕾元」「陈音萌」「林珍平」「林珊平」「刘波建」「刘波宏」「刘松洪」「刘建宏」「楠珍」「琳珍」「琪芳」）：怪或老气的字
  '元萌平珍芳建波洪' +
  // 鸥：「刘鸥婵」拗口，两书又都没注五行（偏旁、声母也定不出）
  '鸥' +
  // 第五轮（第三轮试用 u1 n1 n2 m3 y1 y3：「陈裕忠」「陈义丰」「周楠雁」「周义祥」「周育乾」「修荣」「沛忠」「远宏」「谦宏」「松翰」
  // 「张云春」「张雅虹」「张耀仁」「张仁冠」「张容娅」「陈美云」「陈美燕」「陈蕾蕴」「陈音凝」「陈俊光」「陈信荣」「陈义鸿」）：老气、拗口或字义怪（「娅」是姻亲）的字
  '雁义祥荣忠宏松育云春虹裕耀仁娅燕蕴美丰信光音']);
// 「言」原在第一批里，第五轮 I-31（k18：沐、辰、言、一一个没有）按 kangxizidian.cn 常用字放回。

// 两书都没注男女的字，按现代习惯补注（整理者判断；只补空缺，不改书中所注）。
// 恒：《五行起名详解》（B092 p057–p058）列为男名用字（第二轮试用 u3「陈萱恒」）。
const SEX_FIX = { 荣: '男', 凝: '女', 容: '女', 伊: '女', 波: '男', 承: '男', 丰: '男', 杰: '男', 鸣: '男', 松: '男', 泽: '男', 志: '男', 扬: '男', 恒: '男' };

// 两本书都没注五行的字（第二轮试用：杰、咏、竹等挑字区不显示五行），按《五行起名详解》（B092）补，书中口径「字形为主、音韵为辅」（p020–p023）：
//   ① 书中直接给了五行的字：B092-zi-wuxing.json 的 zi 与 B092-zi-all.json 第五章实例「字形字意补 X」（如 杰 木、竹 木）；
//   ② 按偏旁：B092-zi-wuxing.json 的 pang_rule（木、艹、火、日……十组）与 bushou_bihua（部首表，p021），按繁体字的康熙部首号对上；
//   ③ 偏旁表里没有的，按普通话声母：B092-zi-wuxing.json 的 shengmu_wuxing（只看声母，书中声韵合成规则未成文，不用）。
// 部首号对照与 src/domain/qiming.ts 的 RAD_WX 相同（App 里用户自己填的字也按这张表）。
const B092_RAD = {
  木: [2, 5, 26, 57, 63, 75, 97, 115, 118, 137, 140, 169],
  火: [4, 61, 72, 86, 109, 155],
  土: [1, 32, 44, 46, 52, 64, 102, 138, 161, 163, 170],
  金: [3, 16, 18, 21, 30, 62, 96, 108, 112, 146, 154, 160, 167],
  水: [8, 15, 39, 47, 74, 85, 128, 162, 173, 195, 203],
};
const radWx = new Map(Object.entries(B092_RAD).flatMap(([w, ns]) => ns.map((n) => [n, w])));
const b092 = J('B092-zi-wuxing.json');
const b092Zi = new Map([
  ...b092.zi.filter((e) => /^[金木水火土]$/.test(e.wuxing)).map((e) => [e.zi, e.wuxing]),
  ...J('B092-zi-all.json').zi.filter((e) => e.bu_wuxing_shili).map((e) => [e.zi, e.bu_wuxing_shili[0].wuxing]),
]);
const ZK = new Map(J('qiming-zi.json').chars.map((e) => [e.z, e]));
const SM = Object.entries(b092.shengmu_wuxing).sort((a, b) => b[0].length - a[0].length);
const NOTONE = { ā: 'a', á: 'a', ǎ: 'a', à: 'a', ē: 'e', é: 'e', ě: 'e', è: 'e', ī: 'i', í: 'i', ǐ: 'i', ì: 'i', ō: 'o', ó: 'o', ǒ: 'o', ò: 'o', ū: 'u', ú: 'u', ǔ: 'u', ù: 'u', ǖ: 'u', ǘ: 'u', ǚ: 'u', ǜ: 'u', ü: 'u' };
/** [五行, 依据] 或 null。 */
function b092Wx(z) {
  if (b092Zi.has(z)) return [b092Zi.get(z), '五行起名详解'];
  const e = ZK.get(z);
  if (e?.bu && radWx.has(e.bu)) return [radWx.get(e.bu), '五行起名详解·偏旁'];
  const py = [...(e?.py[0] ?? '')].map((c) => NOTONE[c] ?? c).join('');
  const hit = SM.find(([i]) => py.startsWith(i));
  return hit ? [hit[1], '五行起名详解·读音'] : null;
}

// 字的「刚柔」（整理者判断，供配字时避开不搭的组合，见 src/domain/qiming.ts peizi）：
// 刚＝阳刚、武力、粗重的字；柔＝女字旁、花草、娇美的字。其余不标。
const GANG = new Set([...'刚强威壮鼎峰毅坤航栋军乾硕泰跃铠岩擎骥铮峥']);
const ROU = new Set([...'婵娥婕妮婷婉娴娅妍媛莉芳芙菲蕾茜蓉茹莎薇萱芸蕙茵蓓美雅曼珊琳琪瑶莹珠珍娟柔']);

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

// 第五轮 I-08、I-31（D-0022，创始人 2026-12-09「起名的男孩字库和常用字……这里面都能搜到，你去搜总结就行」）：
// 取自 kangxizidian.cn 男孩常用字页（/kangxi/nanhaichangyongzi-{jin,mu,shui,huo,tu}.html）与女孩常用字页（/kangxi/nvhaichangyongzi.html）
// 标「吉」的字，AI 整理；创始人 2026-12-09 授权。整理者只挑现代常用、寓意好的（去掉生僻、老气、像姓、谐音不好的），按网页所列五行分组。
// 这些字同样按 B095 字库「警示」（如「宇」忌车、「沐」双妻）去掉（创始人 2026-12-09「照《易经与起名》的「警示」去掉」），EXCLUDE 照旧生效。
// 字五行照旧按 B095 → 《五行起名详解》定（与网页不同的记在 wx_web，供核对）。男＝男孩页，女＝女孩页，NEUTRAL 里的记作不分。
const KXZD = {
  男: {
    金: '舟诚星宣钦钧峻宸铭铮琛然竣楚煦睿穆翼铠铎锐瑞璨骥儒',
    木: '凯岳杭彦奕胤颂梓翊皓琨祺森憬颢麒昂赫杉尧启枫佳康擎荃桦言',
    水: '凡泓浩淳霁潇澜澈霖寰灏洲霈文弘帆沐明晖熙墨霄豪飒默',
    火: '乐廷炜昊昱恺烁晟致哲朗诺琰煜煊彰韬熠璋臻熹曙曜麟天灿晋凌畅腾朔玺',
    土: '一阳羽屹轩辰佑玮昀昶峥宥恩晏衡宇岩禹允逸嵘',
  },
  女: { 金: '心', 木: '语珂', 水: '妤淇汐', 火: '甜念晴珏昕彤晗', 土: '岚悠玥怡' },
};
const NEUTRAL = new Set([...'舟星然一乐诺恩凡言沐墨霁澜羽允宥晏颂琰文明熙念珏']);
const wxWeb = new Map();
for (const [s, g] of Object.entries(KXZD))
  for (const [w, zs] of Object.entries(g))
    for (const z of zs) {
      wxWeb.set(z, w);
      add(z, { sex: NEUTRAL.has(z) ? null : s, from: 'KXZD' });
    }

const out = [];
for (const [z, r] of rec) {
  const z5 = z95.get(z);
  if (r.bad || (z5 && z5.警示.length) || EXCLUDE.has(z)) continue;
  const sex = r.sex.size === 1 ? [...r.sex][0] : z5 && (z5.性别 === '男' || z5.性别 === '女') ? z5.性别 : SEX_FIX[z] ?? null;
  if (z5?.性别 === '女不宜' && sex === '女') continue;
  // wxs：五行依据（易经与起名＝B095 所注；五行起名详解[·偏旁|·读音]＝上面 B092 补的）
  const [wx, wxs] = z5 && WX.has(z5.五行) ? [z5.五行, '易经与起名'] : r.wx ? [r.wx, '易经与起名'] : b092Wx(z) ?? [null, null];
  out.push({ z, wx, wxs, sex, lei: GANG.has(z) ? '刚' : ROU.has(z) ? '柔' : null, from: [...r.from].sort(), ...(wxWeb.has(z) && wxWeb.get(z) !== wx ? { wx_web: wxWeb.get(z) } : {}) });
}
out.sort((a, b) => a.z.localeCompare(b.z, 'zh'));

// 自检（字义表 qiming-ziyi.json 是手写的：字表每个字都要有一句，且不超过 12 字）
const ZIYI = J('qiming-ziyi.json').ziyi;
for (const e of out) {
  if (!ZIYI[e.z] || [...ZIYI[e.z]].length > 12) throw new Error(`字义缺或超过 12 字：${e.z}`);
  if (!/^[一-鿿]$/.test(e.z)) throw new Error(`不是单个汉字：${e.z}`);
  if (!e.wx || !WX.has(e.wx)) throw new Error(`五行缺或不对：${e.z} ${e.wx}`);
  if (EXCLUDE.has(e.z)) throw new Error(`排除字漏网：${e.z}`);
}
const warned = (z) => rec.get(z).bad || (z95.get(z)?.警示.length ?? 0) > 0;
for (const z of wxWeb.keys()) if (!EXCLUDE.has(z) && !warned(z) && !out.some((e) => e.z === z)) throw new Error(`KXZD 字漏收：${z}`);
console.log('KXZD 因「警示」去掉：', [...wxWeb.keys()].filter(warned).join(''));
const file = path.join(D, 'qiming-peizi.json');
fs.writeFileSync(
  file,
  JSON.stringify(
    {
      source: '《易经与起名》（B095）六十四卦起名用字与《起名指南》（B096）男女用字合编，另收 kangxizidian.cn 男孩、女孩常用字页标「吉」的现代常用字（from 含 KXZD；取自 kangxizidian.cn 男孩常用字页，AI 整理；创始人 2026-12-09 授权）；生成脚本 docs/sources/scripts/B092-B096-起名/build_peizi.cjs',
      decision: '创始人 2026-12-07「自动配字……也要做」；D-0015',
      note: 'AI 录入整理；创始人 2026-12-06 授权默认审定。去掉书中注有不利说法的字和整理者判断字义不宜作名的字（脚本 EXCLUDE）。wx＝字五行，wxs＝依据（易经与起名＝B095 所注；五行起名详解＝B092 所注，·偏旁、·读音＝按 B092 偏旁表、声母表补），sex＝男／女／null（不分），lei＝刚／柔／null（整理者判断，配字时刚柔两字不配在一起）。KXZD 的字同样按 B095「警示」去掉；wx_web＝网页所列五行与 wx 不同时记下，供核对，App 不用。',
      count: out.length,
      zi: out,
    },
    null,
    1,
  ) + '\n',
);
console.log(`qiming-peizi.json：${out.length} 字；男 ${out.filter((e) => e.sex === '男').length}，女 ${out.filter((e) => e.sex === '女').length}，不分 ${out.filter((e) => !e.sex).length}；无五行 ${out.filter((e) => !e.wx).length}`);
console.log(out.map((e) => e.z).join(''));
