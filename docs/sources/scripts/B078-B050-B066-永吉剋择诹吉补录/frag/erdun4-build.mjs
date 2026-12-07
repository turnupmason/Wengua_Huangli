// 把 erdun4-src.txt（紧凑录入）转成 B066-erdun-4.json。时辰干支未另写时按五鼠遁填（录入时已与图目验）。
import { readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('.', import.meta.url);
const G = '甲乙丙丁戊己庚辛壬癸', Z = '子丑寅卯辰巳午未申酉戌亥';
const src = readFileSync(new URL('erdun4-src.txt', dir), 'utf8');
const meta = JSON.parse(readFileSync(new URL('erdun4-meta.json', dir), 'utf8'));
const charts = [];
for (const block of src.split(/\n\s*\n/).map((b) => b.trim()).filter((b) => b && !b.startsWith('#'))) {
  const c = { dun: '阴' }; const lines = block.split('\n').map((l) => l.trim());
  const [day, pdf, title] = lines[0].split(/\s+/);
  Object.assign(c, { day, pdf, title, riti: title[2], ...(title.length > 4 ? { nayin: title.slice(-3).replace('傍', '旁') } : {}), // 阴遁图标题多无纳音，无则不写
    palaces: {}, hours: [], text: '', doubt: [] });
  for (const l of lines.slice(1)) {
    const [k, ...rest] = l.split(/\s+/); const v = rest.join(' ');
    if (k === '门') for (const t of rest) (c.palaces[t[0]] ||= {}).men = t.slice(1);
    else if (k === '星') for (const t of rest) Object.assign((c.palaces[t[0]] ||= {}), { xing: t.slice(1, -1), xj: t.slice(-1) });
    else if (k === '时') {
      const g = G.indexOf(day[0]) % 5 * 2;
      c.hours = v.split('/').map((s, i) => {
        s = s.trim(); let gz = G[(g + i) % 10] + Z[i];
        const m = s.match(/^\[(..)\]\s*(.*)$/); if (m) { gz = m[1]; s = m[2]; }
        return { gz, shen: s ? s.split(/[,，]/).map((x) => x.trim()).filter(Boolean) : [] };
      });
      if (c.hours.length !== 12) throw new Error(`${day} 时辰 ${c.hours.length}`);
    } else if (k === '文') c.text = v;
    else if (k === '疑') c.doubt.push(v);
    else throw new Error(`${day} 未知行 ${l}`);
  }
  // 宫序按图：坎 艮 震 巽 离 坤 兑 乾 中
  c.palaces = Object.fromEntries('坎艮震巽离坤兑乾中'.split('').map((p) => [p, c.palaces[p] || { xing: '', xj: '' }]));
  charts.push(c);
}
writeFileSync(new URL('B066-erdun-4.json', dir), JSON.stringify({ ...meta, charts }, null, 1) + '\n');
console.log(`写出 ${charts.length} 图`);
