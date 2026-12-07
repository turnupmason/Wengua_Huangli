// 第 5 项若给出则为人工切分的宜事（原文有脱字时用）
// 由 days6.mjs 生成 frag/B066-zhuji-6.json；宜事按用事名最长匹配切分，切不开的字报错
import { writeFileSync } from 'node:fs';
import { DAYS, COVERAGE, RULES } from './days6.mjs';

const NAMES = `祭祀 祈福 求嗣 上册受封 上表章 袭爵受封 会亲友 入学 出行 上官赴任 临政亲民 结婚姻 纳采问名 嫁娶 进人口 移徙 安床 解除 沐浴 剃头 整手足甲 求医疗病 疗目
 裁衣 筑堤防 修造 动土 竖柱上梁 修仓库 鼓铸 经络 酝酿 开市 立券交易 纳财 开仓库 出货财 修置产室 开渠穿井 安碓硙 补垣塞穴 扫舍宇 修饰垣墙 平治道涂 破屋坏垣
 伐木 捕捉 畋猎 取鱼 乘船渡水 栽种 牧养 纳畜 破土 安葬 启攒 冠带 宴会 庆赐 颁诏 施恩封拜 招贤 举正直 宣政事 布政事 营建宫室 缮城郭 覃恩 肆赦 施恩惠 恤孤茕
 选将训兵 出师 安抚边境 遣使 求贤 修宫室 安门 塞穴 苫盖 结网 开池 造畜稠 割蜜 雪冤 宣布政事 修城郭`.split(/\s+/).filter(Boolean).sort((a, b) => b.length - a.length);

function splitYi(raw, where) {
  if (raw === '诸事不宜') return [];
  let s = raw.replace(/^宜/, ''), out = [];
  while (s) {
    const n = NAMES.find((x) => s.startsWith(x));
    if (!n) { console.log(`未切分 ${where}: …${s}`); out.push(s); break; }
    out.push(n); s = s.slice(n.length);
  }
  return out;
}
const sp = (s) => (s ? s.split(/\s+/).filter(Boolean) : []);

const days = DAYS.map((d) => ({
  day: d.day, pdf: d.pdf, nayin: d.nayin, riti: d.riti, wuxing: d.wuxing,
  zibai: { 冬至: sp(d.zibai[0]), 夏至: sp(d.zibai[1]) },
  months: Object.entries(d.months).map(([m, [jc, ji, xiong, yi_raw, yi]]) => ({ m: +m, jc, ji: sp(ji), xiong: sp(xiong), yi: yi ? sp(yi) : splitYi(yi_raw, `${d.day} ${m}月`), yi_raw })),
  hours: d.hours.map((h) => { const [gz, ...shen] = sp(h); return { gz, shen }; }),
  xishen: d.xishen, guishen: d.guishen, lines: d.lines, mingyi: d.mingyi, doubt: d.doubt || [],
}));
const out = {
  note: 'AI 整理，未经人工审定',
  part: '逐日 甲寅–癸亥',
  coverage: COVERAGE,
  rule_candidates: RULES,
  days,
};
writeFileSync(new URL('../frag/B066-zhuji-6.json', import.meta.url), JSON.stringify(out, null, 1));
console.log(`写出 ${days.length} 日`);
