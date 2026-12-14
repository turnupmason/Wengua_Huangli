// B078 卷八 24 山表 2026-12-14 对图改正（AI 编写；创始人 2026-12-06 授权默认审定）。可重复运行（已改则不再改）。
// 依据：docs/sources/scripts/B078-永吉通书/yiwu-ba.tsv S29–S33（书页 188、210、243 放大复看）。
// 用法：node fix-24shan.mjs   改 docs/sources/data/B078-24shan.json 与 .txt；apps/huangli/server/data 的副本不在这里改。
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const data = join(dirname(fileURLToPath(import.meta.url)), '../../data');
const jf = join(data, 'B078-24shan.json'), tf = join(data, 'B078-24shan.txt');
const j = JSON.parse(readFileSync(jf, 'utf8'));
const S = (k) => j.shan.find((x) => x.shan === k);
const set = (o, k, v) => { const old = o[k]; o[k] = v; return old !== v; };
let n = 0;
const gen = S('艮'), xun = S('巽'), ren = S('壬');
n += set(gen.anzang['兼丑未'], '11', '丙辰 戊辰 壬辰 庚辰 丙申 庚申 壬申 戊申');
n += set(gen.anzang['兼丑未'], '12', '辛酉 丁酉');
n += set(gen.shuzao['兼寅申'], '12', '-');
n += set(xun.anzang['兼辰戌'], '12', '甲申 丙申 庚申');
n += set(ren.anzang[''] ?? ren.anzang, '3', '甲申 丙申 庚申 庚子 丙子 外 辛酉 乙酉 癸酉');
const NOTE_GEN = '校正（2026-12-14 复看书页 210）：页首两行是兼丑未安葬十一月「丙辰、戊辰、壬辰、庚辰、丙申、庚申、壬申、戊申」、十二月「辛酉、丁酉」；兼寅申竖造十二月原印空格。旧录误把竖造十一、十二月抄进安葬、又把这两行挂到兼寅申竖造十二月，已改';
gen.notes = gen.notes.filter((x) => !x.startsWith('注：竖造十二月末')); if (!gen.notes.includes(NOTE_GEN)) gen.notes.push(NOTE_GEN);
const NOTE_XUN = '校正（2026-12-14 复看书页 243 首行）：兼辰戌安葬十二月印「甲申、丙申、庚申」，旧录作「原书无」，已补';
xun.notes = xun.notes.filter((x) => !/原书止十一月|缺月 \[12\]/.test(x)); if (!xun.notes.includes(NOTE_XUN)) xun.notes.push(NOTE_XUN);
const NOTE_REN = '校正（2026-12-14 复看书页 188）：安葬三月原印「庚子、丙子　外辛酉、乙酉、癸酉」，旧录「丙子」重出，已删';
if (!ren.notes.includes(NOTE_REN)) ren.notes.push(NOTE_REN);
writeFileSync(jf, JSON.stringify(j, null, 1));
// txt 人读版同步
let t = readFileSync(tf, 'utf8');
const eol = t.includes('\r\n') ? '\r\n' : '\n'; // 工作区可能是 CRLF
const rep = (a, b) => { a = a.replace(/\n/g, eol); b = b.replace(/\n/g, eol); if (t.includes(a)) { t = t.replace(a, b); n++; } };
rep('（巽山兼辰戌安葬缺十二月，原书无）', '（2026-12-14 对图：巽山兼辰戌安葬十二月原有，旧录漏，已补）');
rep('安葬 11 丙辰 庚辰 壬辰 戊辰\n安葬 12 乙巳 癸巳\n# 以上为', '安葬 11 丙辰 戊辰 壬辰 庚辰 丙申 庚申 壬申 戊申\n安葬 12 辛酉 丁酉\n# 以上为');
rep('竖造（兼寅申）12 丙辰 戊辰 壬辰 庚辰 丙申 庚申 壬申 戊申；辛酉 丁酉', '竖造（兼寅申）12 -');
rep('# 注：竖造十二月末「辛酉 丁酉」位于「十二月」行首（原文「十二月 辛酉、丁酉」，与前行「丙辰…戊申」或为十一月续行），存疑照录', `# ${NOTE_GEN}`);
rep('安葬 3 甲申 丙申 庚申 庚子 丙子 丙子外 辛酉 乙酉 癸酉', '安葬 3 甲申 丙申 庚申 庚子 丙子 外 辛酉 乙酉 癸酉');
rep('# 注：兼辰戌安葬原书止十一月（「十一月」重出一行，十二月缺）\n', `安葬（兼辰戌）12 甲申 丙申 庚申\n# ${NOTE_XUN}\n`);
writeFileSync(tf, t);
console.log(`改动 ${n} 处（0 表示已改过）`);
// 自检：改后各值
console.log(gen.anzang['兼丑未']['11'], '|', gen.anzang['兼丑未']['12'], '|', gen.shuzao['兼寅申']['12'], '|', xun.anzang['兼辰戌']['12'], '|', (ren.anzang[''] ?? ren.anzang)['3']);
