// 用法：node split.mjs <frag.json>  —— 把每月 yi_raw 按用事名切分写回 yi（未识别字段原样成项并打印提示）
import { readFileSync, writeFileSync } from 'node:fs';
const NAMES = '祭祀 祈福 求嗣 上册受封 上表章 袭爵受封 会亲友 入学 冠带 出行 上官赴任 临政亲民 结婚姻 纳采问名 嫁娶 进人口 移徙 安床 解除 沐浴 剃头 整手足甲 求医疗病 疗目 针刺 裁衣 筑堤防 修造 动土 竖柱上梁 修仓库 鼓铸 经络 酝酿 开市 立券交易 纳财 开仓库 出货财 修置产室 开渠穿井 安碓硙 补垣塞穴 扫舍宇 修饰垣墙 平治道涂 破屋坏垣 伐木 捕捉 畋猎 取鱼 乘船渡水 栽种 牧养 纳畜 破土 安葬 启攒 宴会 诸事不宜 颁诏 招贤 施恩封拜 举正直 宣政事 营建宫室 缮城郭 覃恩 肆赦 施恩惠 恤孤茕 布政事 庆赐 赏贺 安抚边境 选将训兵 出师 遣使求援 求贤 安碓磑'.split(' ').sort((a, b) => b.length - a.length);
const f = process.argv[2], j = JSON.parse(readFileSync(f, 'utf8'));
for (const d of j.days) for (const mo of d.months) {
  if (mo.yi_fixed) continue;
  let s = (mo.yi_raw || '').replace(/^宜/, ''), out = [], junk = '';
  while (s) {
    const n = NAMES.find((x) => s.startsWith(x));
    if (n) { if (junk) { out.push(junk); console.log(`? ${d.day} ${mo.m}月 未识别：${junk}`); junk = ''; } out.push(n); s = s.slice(n.length); }
    else { junk += s[0]; s = s.slice(1); }
  }
  if (junk) { out.push(junk); console.log(`? ${d.day} ${mo.m}月 未识别：${junk}`); }
  mo.yi = out;
}
writeFileSync(f, JSON.stringify(j, null, 1));
