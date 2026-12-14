// B053 规则候选影响天数：数 2025–2028 年三伏日，以及其中不在现行《造曲造酒吉日》干支名单里的天数
// 只读：从 apps/huangli/server/yuxiaji.ts 读 ZAOJIU / ZAOQU 名单；三伏用 lunar-javascript 的 getFu()
// 用法：node sanfu-impact.cjs <lunar-javascript 目录> <yuxiaji.ts 路径>
const fs = require('fs');
const { Solar } = require(require('path').resolve(process.argv[2])); // 相对路径按当前目录解析
const src = fs.readFileSync(process.argv[3], 'utf8');
const pick = (name) => {
  const k = 'const ' + name + " = ganzhiList('"; const i = src.indexOf(k); const m = i < 0 ? null : [null, src.slice(i + k.length, src.indexOf("'", i + k.length))];
  if (!m) throw new Error('名单没找到：' + name);
  return m[1].replace(/。/g, '').split('，').filter(Boolean);
};
const listed = new Set([...pick('ZAOJIU'), ...pick('ZAOQU')]);
console.log('现行造酒+造曲干支名单：', [...listed].join(' '));
let total = 0, extra = 0;
for (let y = 2025; y <= 2028; y++) {
  let n = 0, e = 0, first = null, last = null;
  for (let d = Solar.fromYmd(y, 6, 1); d.getMonth() <= 9; d = d.next(1)) {
    const fu = d.getLunar().getFu();
    if (!fu) continue;
    n++; first = first || d.toYmd(); last = d.toYmd();
    if (!listed.has(d.getLunar().getDayInGanZhi())) e++;
  }
  console.log(`${y}：三伏 ${n} 天（${first}～${last}），其中不在名单的 ${e} 天`);
  total += n; extra += e;
}
console.log(`合计：三伏 ${total} 天，按「三伏日造曲」加作宜会新增 ${extra} 天`);
if (total < 120 || total > 160) throw new Error('三伏天数不合常理（每年 30 或 40 天）');
