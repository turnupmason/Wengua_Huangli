// 合并 frag/zj1/*.json（每日一份）为 frag/B066-zhuji-1.json；yi 由 yi_raw 按用事名最长匹配切分
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), dir = join(here, 'frag', 'zj1');
const NAMES = '祭祀 祈福 求嗣 上册受封 上册进表章 上表章 袭爵受封 会亲友 宴会 入学 出行 上官赴任 临政亲民 结婚姻 纳采问名 嫁娶 进人口 移徙 安床 解除 沐浴 剃头 整手足甲 求医疗病 疗目 针刺 裁衣 筑堤防 修造 动土 竖柱上梁 立柱上梁 修仓库 鼓铸 苫盖 经络 酝酿 开市 立券交易 纳财 开仓库 出货财 修置产室 开渠穿井 安碓硙 补垣塞穴 塞穴 扫舍宇 修饰垣墙 修整垣墙 平治道涂 破屋坏垣 伐木 捕捉 畋猎 取鱼 乘船渡水 栽种 牧养 纳畜 破土 安葬 启攒 冠带 颁诏 施恩封拜 诏命公卿 招贤 举正直 宣政事 布政事 庆赐 赏贺 营建宫室 缮城郭 覃恩 肆赦 施恩惠 恤孤茕 选将训兵 出师 安抚边境 遣使 求贤 雪冤 缮城郭 筑堤防 兴造 修宫室 营建 结网 张网 取渔 塞穴 补垣'.split(' ').sort((a, b) => b.length - a.length);
const unk = [];
function split(raw, where) {
  let s = raw.replace(/^宜/, '').replace(/并宜/g, '').replace(/[　 ]/g, '');
  if (/诸事不宜/.test(s)) return [];
  const out = [];
  while (s) { const n = NAMES.find((x) => s.startsWith(x)); if (n) { out.push(n); s = s.slice(n.length); } else { unk.push(`${where}: ${s}`); out.push(s); break; } }
  return out;
}
const days = readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')));
for (const d of days) for (const m of d.months) m.yi = split(m.yi_raw, `${d.day} ${m.m}月`);
const head = JSON.parse(readFileSync(join(here, 'frag', 'zj1-head.json'), 'utf8'));
writeFileSync(join(here, 'frag', 'B066-zhuji-1.json'), JSON.stringify({ ...head, days }, null, 1));
console.log(`合并 ${days.length} 日` + (unk.length ? `；未识别用事：\n${unk.join('\n')}` : ''));
