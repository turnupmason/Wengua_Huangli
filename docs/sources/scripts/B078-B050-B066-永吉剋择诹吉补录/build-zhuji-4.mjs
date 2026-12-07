// 把简写源（B066-zhuji-4.src.json）展开成 B066-check.mjs 格式的片段 frag/B066-zhuji-4.json
// 源：m 每月 "建除|吉神 空格分|凶神 空格分|宜事原文"；h 每时 "干支 神 神…"；zibai "上 中 下"
import { readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('.', import.meta.url);
const src = JSON.parse(readFileSync(new URL('B066-zhuji-4.src.json', dir), 'utf8'));
const NAMES = `祭祀 祈福 求嗣 上册受封 上表章 袭爵受封 会亲友 冠带 入学 出行 上官赴任 临政亲民 结婚姻 纳采问名 嫁娶 进人口 移徙 安床 解除
 沐浴 剃头 整手足甲 求医疗病 疗目 裁衣 筑堤防 修造 动土 竖柱上梁 修仓库 鼓铸 经络 酝酿 开市 立券交易 纳财 开仓库 出货财 修置产室 开渠穿井
 安碓硙 补垣塞穴 扫舍宇 修饰垣墙 修饰墙垣 平治道涂 破屋坏垣 伐木 捕捉 畋猎 取鱼 乘船渡水 栽种 牧养 纳畜 破土 安葬 启攒 宴会 颁诏 施恩封拜
 招贤 举正直 宣政事 布政事 庆赐 赏贺 施恩惠 恤孤茕 行惠爱 雪冤枉 缓刑狱 遣使 营建宫室 缮城郭 选将训兵 修宫室 兴造 塞穴 补垣`.split(/\s+/).filter(Boolean)
  .sort((a, b) => b.length - a.length);
const bad = [];
function split(raw, where) {
  let s = raw.replace(/^宜/, '');
  if (s === '诸事不宜' || s === '') return [];
  const out = [];
  while (s) {
    const n = NAMES.find((x) => s.startsWith(x));
    if (!n) { bad.push(`${where}: 无法切分「${s}」`); out.push(s); break; }
    out.push(n); s = s.slice(n.length);
  }
  return out;
}
const sp = (x) => (x ? x.split(/\s+/).filter(Boolean) : []);
const days = src.days.map((d) => {
  const { m, h, zibai, ...rest } = d;
  const [dz, xz] = [zibai.冬至, zibai.夏至].map(sp);
  return {
    day: d.day, pdf: d.pdf, nayin: d.nayin, riti: d.riti, wuxing: d.wuxing,
    zibai: { 冬至: dz, 夏至: xz },
    months: m.map((s, i) => {
      const [jc, ji, xiong, yi_raw, fix] = s.split('|'); // fix：原书衍脱字时供切分用的校正文本，原文仍存 yi_raw
      return { m: i + 1, jc, ji: sp(ji), xiong: sp(xiong), yi: split(fix || yi_raw, `${d.day} ${i + 1}月`), yi_raw };
    }),
    hours: h.map((s) => { const [gz, ...shen] = sp(s); return { gz, shen }; }),
    xishen: d.xishen, guishen: d.guishen, lines: d.lines, mingyi: d.mingyi, doubt: d.doubt || [],
  };
});
const out = { part: src.part, note: src.note, coverage: src.coverage, rule_candidates: src.rule_candidates || [], days };
writeFileSync(new URL('frag/B066-zhuji-4.json', dir), JSON.stringify(out, null, 1) + '\n');
console.log(`写出 ${days.length} 日`); bad.forEach((b) => console.log('切分 ' + b));
