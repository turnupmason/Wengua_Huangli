// builds frag/B066-zhuji-3.json from compact day files z3/d*.mjs
import { readdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const NAMES = '祭祀 祈福 求嗣 上册受封 上表章 袭爵受封 会亲友 入学 出行 上官赴任 临政亲民 结婚姻 纳采问名 嫁娶 进人口 移徙 安床 解除 沐浴 剃头 整手足甲 求医疗病 疗目 针刺 裁衣 筑堤防 修造 动土 竖柱上梁 立柱上梁 修仓库 鼓铸 经络 酝酿 开市 立券交易 纳财 开仓库 出货财 修置产室 开渠穿井 开市穿井 破土坏垣 修置垣墙 安碓硙 补垣塞穴 扫舍宇 修饰垣墙 平治道涂 破屋坏垣 伐木 捕捉 畋猎 取鱼 乘船渡水 栽种 牧养 纳畜 破土 安葬 启攒 冠带 诸事不宜 宣政事 布政事 营建宫室 缮城郭 颁诏 施恩封拜 招贤 举正直 施恩惠 恤孤茕 庆赐 宴会 行幸 遣使 安抚边境 选将训兵 出师 修宫室 兴造 进表章 遣使'.split(' ').sort((a, b) => b.length - a.length);
function split(raw) {
  let s = raw.replace(/^宜/, ''), out = [];
  while (s) { const n = NAMES.find((x) => s.startsWith(x)); if (!n) { out.push('??' + s); console.log('UNSPLIT:', raw, '→', s); break; } out.push(n); s = s.slice(n.length); }
  return out;
}
const sp = (s) => s.trim().split(/\s+/).filter(Boolean);
const days = [];
for (const f of readdirSync(here).filter((f) => /^d\d+\.mjs$/.test(f)).sort()) {
  const d = (await import(pathToFileURL(join(here, f)))).default;
  const months = d.m.map(([jc, ji, xiong, raw], i) => ({ m: i + 1, jc, ji: sp(ji), xiong: sp(xiong), yi: split(raw), yi_raw: raw }));
  days.push({ day: d.day, pdf: d.pdf, nayin: d.nayin, riti: d.riti, wuxing: d.wuxing, zibai: d.zibai, months,
    hours: d.h.map((s, i) => { const [gz, ...shen] = sp(s); return { gz, shen }; }),
    xishen: d.xishen, guishen: d.guishen, lines: d.lines, mingyi: d.mingyi, doubt: d.doubt || [] });
}
const out = { part: '逐日 甲申–癸巳', note: 'AI 整理，未经人工审定', coverage: (await import(pathToFileURL(join(here, 'cov.mjs')))).default, rule_candidates: (await import(pathToFileURL(join(here, 'rc.mjs')))).default, days };
writeFileSync(join(here, '..', 'frag', 'B066-zhuji-3.json'), JSON.stringify(out, null, 1));
console.log('wrote', days.length, 'days');
