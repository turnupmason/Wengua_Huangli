// 用法：node add.mjs <frag.json> <day.json> —— 把一日追加（同名日则替换）到片段文件
import { readFileSync, writeFileSync } from 'node:fs';
const [f, d] = process.argv.slice(2);
const j = JSON.parse(readFileSync(f, 'utf8')), day = JSON.parse(readFileSync(d, 'utf8'));
j.days = j.days.filter((x) => x.day !== day.day).concat(day);
writeFileSync(f, JSON.stringify(j, null, 1));
console.log(j.days.map((x) => x.day).join(' '));
