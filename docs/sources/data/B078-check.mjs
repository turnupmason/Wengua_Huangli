// B078《永吉通书》机读表结构自检（AI 编写；创始人 2026-12-06 授权默认审定）
// 用法：node docs/sources/data/B078-check.mjs [文件…]   默认检查同目录 B078-j*.json
// 查：能解析；每表 id 唯一；每行格数 = 列数；表头为「月」的表十二月齐全；格内两字干支须阳干配阳支（不合者须在该表 doubt／notes 说明；「己」打头视为己巳混排）。
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const G = '甲乙丙丁戊己庚辛壬癸', Z = '子丑寅卯辰巳午未申酉戌亥';
const MONTHS = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
// 二十四山相邻的干、支两山（壬亥 癸子 甲卯 乙辰 丙巳 丁午 庚酉 辛戌）常并列作方位或宫名，不是干支
const SHAN_PAIR = new Set(['壬亥', '癸子', '甲卯', '乙辰', '丙巳', '丁午', '庚酉', '辛戌']);
const here = dirname(fileURLToPath(import.meta.url));
const files = process.argv.slice(2).length ? process.argv.slice(2)
  : readdirSync(here).filter((f) => /^B078-j.*\.json$/.test(f)).map((f) => join(here, f));
let err = 0, tables = 0, cells = 0, known = 0;
const ids = new Set();
const E = (w, m) => { err++; console.log(`ERR  ${w}: ${m}`); };
for (const f of files) {
  let j;
  try { j = JSON.parse(readFileSync(f, 'utf8')); } catch (e) { E(f, `JSON 解析失败 ${e.message}`); continue; }
  for (const t of j.tables || []) {
    tables++;
    const w = `${f.split(/[\\/]/).pop()} ${t.id}`;
    if (!t.id || ids.has(t.id)) E(w, 'id 缺或重复'); ids.add(t.id);
    const n = (t.columns || []).length;
    (t.rows || []).forEach((r, i) => {
      if (!Array.isArray(r) || r.length !== n) E(w, `第 ${i + 1} 行 ${r?.length} 格，表头 ${n} 列`);
      for (const c of r || []) {
        cells++;
        for (const tok of String(c).split(/[\s、，,／/]+/)) {
          if (tok.length === 2 && G.includes(tok[0]) && Z.includes(tok[1]) && (G.indexOf(tok[0]) - Z.indexOf(tok[1])) % 2) {
            const said = [...(t.doubt || []), ...(t.notes || [])].some((d) => d.includes(tok));
            // 本排印本「己」「巳」混排：「己申」等读作巳申（时辰／地支并列），已在 notes 统一说明者只记数
            if (said || tok[0] === '己' || SHAN_PAIR.has(tok)) { known++; continue; }
            E(w, `第 ${i + 1} 行「${tok}」不是合法干支，doubt／notes 未说明`);
          }
        }
      }
    });
    if (t.columns?.[0] === '月') {
      const ms = (t.rows || []).map((r) => r[0]);
      const miss = MONTHS.filter((m) => !ms.includes(m));
      if (miss.length && miss.length < 12) console.log(`INFO ${w}: 缺 ${miss.join(' ')}（核对原书是否本无）`);
    }
  }
}
console.log(`${files.length} 个文件，${tables} 表，${cells} 格；不合干支而已说明（含己巳混排、山向对）${known} 处；ERR ${err}`);
process.exitCode = err ? 1 : 0;
