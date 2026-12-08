/**
 * 《永吉通书》卷八 24 山表的两件事（第三轮试用 J-20，2026-12-08）。在仓库根运行：
 *   node "docs/sources/scripts/B078-B050-B066-永吉剋择诹吉补录/b078-24shan-20261208.cjs"        只自检
 *   node "docs/sources/scripts/B078-B050-B066-永吉剋择诹吉补录/b078-24shan-20261208.cjs" --fix  补终页（可重复跑）
 * 1. 补六座山缺的终页：看 PDF 109、112、115、117、118、120、123 页的山名标题与「造命古名課」止处确认。
 * 2. 自检「戊巳」：表中通篇印「戊巳」（不是「戊己」）。按《地理铅弹子》戊己都天推法（甲己年辰巳、乙庚年寅卯子丑、
 *    丙辛年戌亥、丁壬年申酉、戊癸年午未；docs/knowledge/fengshui/B091/06-p196-p232.md）逐年核十二地支山，看是否相合。
 */
const fs = require('fs');
const FILES = ['docs/sources/data/B078-24shan.txt', 'docs/sources/data/B078-24shan.json', 'apps/huangli/server/data/B078-24shan.json'];
const FIX = [
  ['PDF 107– | 书页 212–', 'PDF 107–109 | 书页 212–217'],
  ['PDF 110–112 | 书页 219–', 'PDF 110–112 | 书页 219–223'],
  ['PDF 113– | 书页 224–', 'PDF 113–115 | 书页 224–229'],
  ['PDF 115– | 书页 229–', 'PDF 115–117 | 书页 229–233'],
  ['PDF 118– | 书页 234–', 'PDF 118–120 | 书页 234–238'],
  ['PDF 120– | 书页 238–', 'PDF 120–123 | 书页 238–244'],
];
if (process.argv.includes('--fix'))
  for (const f of FILES) {
    let s = fs.readFileSync(f, 'utf8');
    for (const [a, b] of FIX) s = s.replace(new RegExp(a.replace(/\|/g, '\\|') + '(?=["\\r\\n])', 'g'), b);
    fs.writeFileSync(f, s);
  }
const j = JSON.parse(fs.readFileSync(FILES[1], 'utf8'));
const open = j.shan.filter((s) => /–(\s|$)/.test(s.pages)).map((s) => s.title);
console.log(open.length ? `缺终页：${open.join('、')}` : '24 山页码都有终页');
const DUTIAN = { 甲: '辰巳', 己: '辰巳', 乙: '寅卯子丑', 庚: '寅卯子丑', 丙: '戌亥', 辛: '戌亥', 丁: '申酉', 壬: '申酉', 戊: '午未', 癸: '午未' };
let ok = 0;
const off = [];
for (const s of j.shan) {
  if (!'子丑寅卯辰巳午未申酉戌亥'.includes(s.shan)) continue;
  for (const [y, v] of Object.entries(s.years)) {
    const has = v.sha.some((x) => x.startsWith('戊巳'));
    if (has === DUTIAN[y[0]].includes(s.shan)) ok++;
    else off.push(`${s.shan}山${y}年${has ? '有' : '无'}`);
  }
}
console.log(`戊巳与戊己都天推法相合 ${ok} 格，不合 ${off.length} 格：${off.join('、')}`);
