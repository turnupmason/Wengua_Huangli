/**
 * 起名字库的粤语读音（第三轮 I-20②，D-0020）：从 Unihan 的 kCantonese（粤拼）取《通用规范汉字表》8105 字的读音。
 *
 * 用法（仓库根目录）：
 *   node docs/sources/scripts/B092-B096-起名/build_yue.cjs <Unihan 解压目录>
 *   Unihan.zip 与字库同一份：Unicode 18.0.0（zip 的 sha256 见 build_zi.cjs 文件头），读其中的 Unihan_Readings.txt（不进 Git）。
 * 输出：docs/sources/data/qiming-yue.json，{ chars: { 字: "读音1 读音2" } }，读法次序照 Unihan。
 * 之后在 apps/huangli 重做紧凑包：npx vite-node scripts/build-qiming.ts。
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '../../../..');
const dir = process.argv[2];
if (!dir) throw new Error('用法：node build_yue.cjs <Unihan 解压目录>');
const zi = JSON.parse(fs.readFileSync(path.join(root, 'docs/sources/data/qiming-zi.json'), 'utf8')).chars;
const want = new Set(zi.map((e) => e.z));
const chars = {};
for (const line of fs.readFileSync(path.join(dir, 'Unihan_Readings.txt'), 'utf8').split(/\r?\n/)) {
  const [cp, key, val] = line.split('\t');
  if (key !== 'kCantonese' || !cp.startsWith('U+')) continue; // 文件头注释行也有这个字段名
  const ch = String.fromCodePoint(parseInt(cp.slice(2), 16));
  if (want.has(ch)) chars[ch] = val.trim();
}
const out = {
  source: 'Unicode Unihan 18.0.0（Unicode License v3）Unihan_Readings.txt 的 kCantonese（粤拼）',
  note: 'AI 录入整理；创始人 2026-12-06 授权默认审定。多音字照 Unihan 列出各读法，界面取第一个，并提示多音字请自己确认。',
  count: Object.keys(chars).length,
  missing: zi.map((e) => e.z).filter((z) => !chars[z]).join(''),
  chars,
};
fs.writeFileSync(path.join(root, 'docs/sources/data/qiming-yue.json'), JSON.stringify(out, null, 1));
console.log(`qiming-yue.json：${out.count}／${zi.length} 字有粤语读音`);
