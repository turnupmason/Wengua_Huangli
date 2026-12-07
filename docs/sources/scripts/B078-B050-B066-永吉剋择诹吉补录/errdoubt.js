const fs = require('fs'); const [data, chk] = process.argv.slice(2);
const j = JSON.parse(fs.readFileSync(data, 'utf8')); const all = j.days || j.charts;
const lines = fs.readFileSync(chk, 'utf8').split('\n').filter((l) => l.startsWith('ERR'));
const un = [];
for (const l of lines) {
  const m = l.match(/(?:逐日|阳遁|阴遁) (\S\S)(?: (\d+)月| (\S)时)?/); if (!m) { un.push(l); continue; }
  const d = all.find((x) => x.day === m[1] && (!/[阳阴]遁/.test(l) || l.includes(x.dun + '遁')));
  const txt = JSON.stringify(d?.doubt || []) + JSON.stringify(d?.notes || '');
  const tok = m[3] ? m[3] + '时' : m[2] ? m[2] + '月' : '';
  if (!d || !(d.doubt || []).length || (tok && !txt.includes(tok) && !txt.includes(m[3] || '@@'))) un.push(l);
}
console.log('ERR', lines.length, 'without doubt match', un.length); console.log(un.join('\n'));
