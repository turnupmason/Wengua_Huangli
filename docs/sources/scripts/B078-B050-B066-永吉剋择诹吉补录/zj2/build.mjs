// 把 zj2/d-*.mjs 的简写数据转成 B066-check.mjs 的 JSON 格式，宜事按用事名最长匹配切分
import { readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const NAMES = `祭祀 祈福 求嗣 上册受封 上表章 袭爵受封 会亲友 入学 出行 上官赴任 临政亲民 结婚姻 纳采问名 嫁娶 进人口 移徙 安床 解除 沐浴 剃头 整手足甲 求医疗病 疗目 针刺 裁衣 筑堤防 修造 动土 竖柱上梁 修仓库 鼓铸 经络 酝酿 开市 立券交易 纳财 开仓库 出货财 修置产室 开渠穿井 安碓硙 补垣塞穴 扫舍宇 修饰垣墙 平治道涂 破屋坏垣 伐木 捕捉 畋猎 取鱼 乘船渡水 栽种 牧养 纳畜 破土 安葬 启攒 冠带 颁诏 覃恩肆赦 施恩封拜 诏命公卿 招贤 宣政事 布政事 庆赐 赏贺 宴会 举正直 遣使 营建宫室 缮城郭 兴造 修宫室 搬移 般移 选将训兵 出师 雪冤 施恩惠 恤孤茕 行惠爱 纳婿 安抚边境 修饰 苫盖 塞穴 补垣 扫舍 开池 结网 求财 扫除 求福 诸事不宜`.split(/\s+/).sort((a, b) => b.length - a.length);
function split(raw, where) {
  if (raw === '诸事不宜') return ['诸事不宜'];
  let s = raw.replace(/^宜/, '').replace('捕垣塞穴', '补垣塞穴'), out = [];  // 原书字讹见各日 doubt
  while (s) {
    const n = NAMES.find((x) => s.startsWith(x));
    if (!n) { console.log(`未识别 ${where}: …${s}`); out.push(`?${s}`); break; }
    out.push(n); s = s.slice(n.length);
  }
  return out;
}
const ZHI = '子丑寅卯辰巳午未申酉戌亥', G = '甲乙丙丁戊己庚辛壬癸';
const days = [];
for (const f of readdirSync(here).filter((f) => /^d-\d+\.mjs$/.test(f)).sort()) {
  const d = (await import(pathToFileURL(join(here, f)))).default;
  const g0 = (G.indexOf(d.day[0]) % 5) * 2;
  days.push({
    day: d.day, pdf: d.pdf, nayin: d.nayin, riti: d.riti, wuxing: d.wuxing, zibai: d.zibai,
    months: d.grid.map((row, i) => {
      const [jc, ji, xiong] = row.split('|');
      const yi_raw = d.yi[i];
      return { m: i + 1, jc, ji: ji.split(' ').filter(Boolean), xiong: xiong.split(' ').filter(Boolean), yi: split(yi_raw, `${d.day} ${i + 1}月`), yi_raw };
    }),
    hours: d.hours.map((h, i) => ({ gz: G[(g0 + i) % 10] + ZHI[i], shen: h.split(' ').filter(Boolean) })),
    xishen: d.xishen, guishen: d.guishen, lines: d.lines, mingyi: d.mingyi, doubt: d.doubt || [],
  });
}
const out = process.argv[2];
writeFileSync(out, JSON.stringify({
  part: '逐日 甲戌–癸未',
  note: 'AI 整理，未经人工审定',
  coverage: COVER(),
  conventions: [
    '每日四个半页依次为：十二月格（左半，版心「某某日」）→ 十二时辰与生命宜忌（下一页右半）→ 正月至八月宜事（同页左半）→ 九月至十二月宜事与喜神贵神等各行（再下一页右半）。',
    '格内名目按原书列序（列从右往左、列内自上而下）；三字名第三字写在下一行者合为一名；名目分两行者先录首行、再录次行。',
    '时辰格内名目：先右列（多为红字）后左列，各列自上而下。',
    '本书时辰「福星贵人」「天官贵人」非天乙贵人，自检「不应有贵人」提示由此而来，不是错录。',
    '本书截路空亡按时干壬癸标注（戊癸日子丑、戌亥皆注路空），自检脚本已按此口径。',
    '天德、天德合落在地支之月（如五月天德在亥、八月天德合在亥），本书格中一律不列；落在天干者照列。自检「推算有天德／天德合未录」多属此例，已逐条复核。',
    '原书己、巳、已字形难辨，按文义录；「土」常刻作「士」加点、「王日」刻作「玉」形，按神煞名录（见各日 doubt）。',
  ],
  rule_candidates: [
    '✓ 触水龙：丙子、癸未两日逐月凶神均列「触水龙」（31L、45L），与现行造船「触水龙日：丙子、癸丑、癸未」一致。',
    '旁证 R27（往亡）：本段凡列「往亡」之月，宜事均不含「移徙」（甲戌十一月、乙亥四月、丙子八月、丁丑十二月、戊寅正月、己卯五月、辛巳二月、壬午六月、癸未十月），官修口径以往亡忌移徙；现行入宅只提醒，维持与否待创始人看第二规则集时一并定。',
    '「今日」资料口径候选：截路空亡本书戊癸日注子丑、戌亥四时（36R、46R），与「戊癸子丑」单说不同；若「今日」页显示截路空亡，须定口径。',
    '本段宜事用事名均为协纪通用名，无新增入口候选（「扫除」「求福」各一见，疑为「解除」「祈福」之讹）。',
    '720 格逐日宜事可作第二规则集（官修口径）机读表；本段 10 日已录，合并后可逐月对照现行 82 入口的判定（本子任务不做对照计算）。',
  ],
  days,
}, null, 1));
console.log(`写出 ${days.length} 日 → ${out}`);
function COVER() {
  const what = ['十二月格（吉神、凶神、建除、纳音、三元紫白）', '十二时辰＋生命宜忌', '正月至八月宜事', '九月至十二月宜事＋喜神贵神等各行'];
  return days.map((d) => `${d.day}：` + d.pdf.split(' ').map((p, i) => `PDF ${p} ${what[i]} 已录`).join('，')).join('；') + '。范围 PDF 27L–47R 逐页已录；47L 起为甲申日（不在本段）。';
}
