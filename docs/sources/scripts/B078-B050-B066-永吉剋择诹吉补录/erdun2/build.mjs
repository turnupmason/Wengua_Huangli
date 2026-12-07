// 把紧凑录入稿 src.txt 转成 frag/B066-erdun-2.json，并做本人额外的读图自查（门的顺时针次序、星的飞布次序、星吉凶）
import { readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('.', import.meta.url);
const G = '甲乙丙丁戊己庚辛壬癸', Z = '子丑寅卯辰巳午未申酉戌亥';
const XING = ['太乙', '摄提', '轩辕', '招摇', '天符', '青龙', '咸池', '太阴', '天乙'];
const XJ = { 太乙: '吉', 摄提: '凶', 轩辕: '凶', 招摇: '凶', 天符: '凶', 青龙: '吉', 咸池: '凶', 太阴: '吉', 天乙: '吉' };
const MEN = '休生伤杜景死惊开';
const NUM = { 坎: 1, 坤: 2, 震: 3, 巽: 4, 中: 5, 乾: 6, 兑: 7, 艮: 8, 离: 9 };
const RING = '坎艮震巽离坤兑乾';
const src = readFileSync(new URL('src.txt', dir), 'utf8').split(/\r?\n/);
const charts = []; let c = null;
for (const line of src) {
  const m = line.match(/^(\w+|[^\s])\s+(.*)$/u); if (!line.trim() || line.startsWith('#')) continue;
  const [k, v] = [line.slice(0, line.indexOf(' ')), line.slice(line.indexOf(' ') + 1).trim()];
  if (k === 'C') { const [day, pdf, title] = v.split(/\s+/); c = { dun: '阳', day, pdf, title, riti: title[2], nayin: title.slice(4), palaces: {}, hours: [], text: '', doubt: [] }; charts.push(c); }
  else if (k === 'P') for (const t of v.split(/\s+/)) { const p = t[0]; if (p === '中') c.palaces[p] = { xing: t.slice(1, 3), xj: t.slice(3) }; else c.palaces[p] = { men: t[1], xing: t.slice(2, 4), xj: t.slice(4) }; }
  else if (k === 'H') { const hs = v.split('|'); const g = G.indexOf(c.day[0]); hs.forEach((s, i) => c.hours.push({ gz: G[((g % 5) * 2 + i) % 10] + Z[i], shen: s.split(',').map((x) => x.trim()).filter(Boolean) })); }
  else if (k === 'T') c.text = v;
  else if (k === 'D') c.doubt.push(v);
}
for (const c of charts) {
  if (process.env.V) console.log(c.day, c.pdf);
  const w = (m) => console.log(`SELF ${c.day}: ${m}`);
  const p = c.palaces;
  // 门：顺时针（坎艮震巽离坤兑乾）应为休生伤杜景死惊开的连续次序
  const m0 = MEN.indexOf(p.坎?.men), ring = [...RING].map((q) => p[q]?.men).join('');
  const fw = [...RING].map((_, j) => MEN[(m0 + j) % 8]).join(''), bw = [...RING].map((_, j) => MEN[(m0 - j + 16) % 8]).join('');
  if (ring !== fw && ring !== bw) w(`门次序（坎艮震巽离坤兑乾）录 ${ring}，顺应 ${fw}，逆应 ${bw}`);
  else c._menDir = ring === fw ? '顺' : '逆';
  // 星：按洛书数飞布应为太乙…天乙连续
  const s0 = XING.indexOf(p.坎?.xing); for (const [q, n] of Object.entries(NUM)) { const want = XING[(s0 + n - 1) % 9]; if (p[q]?.xing !== want) w(`星飞布：${q} 录 ${p[q]?.xing}，按坎起应 ${want}`); }
  for (const [q, o] of Object.entries(p)) if (o.xj && XJ[o.xing] && o.xj !== XJ[o.xing]) w(`${q} ${o.xing} 录 ${o.xj}，常例 ${XJ[o.xing]}`);
  const dz = (c.text.match(/出(.)?.{0,3}?(坎|艮|震|巽|离|坤|兑|乾)方(.)门/u)); if (dz && p[dz[2]]?.men !== dz[3]) w(`说明「${dz[0]}」与图中 ${dz[2]} 宫 ${p[dz[2]]?.men} 门不合`);
}
const pages = charts.map((c) => `${c.pdf} ${c.day} 已录`).join('；');
const out = {
  part: '阳遁 甲午–癸亥',
  coverage: `AI 整理，未经人工审定。《八门九星阴阳二遁》冬至后阳遁甲午至癸亥 30 日，PDF 187L–202R（187R、202L 不在本段，未细看）。逐页：${pages}。每图标题、九宫门星吉凶、十二时辰小字、左侧说明逐格录入；八角图每图放大到 zoom 3.5 逐宫核对，时辰表 zoom 2.6 通读、存疑格再放大到 zoom 4–8。时辰干支按五鼠遁填写并与图逐格目验一致；小注在格内的先后次序未严格保留。`,
  notes: [
    '体例：九星按洛书数顺飞（坎一起、中五、离九），中宫星逐日退一位（甲午招摇、乙未轩辕、丙申摄提、丁酉太乙、戊戌天乙……九日一周）；八门按坎艮震巽离坤兑乾环列，阳干日（甲丙戊庚壬）顺排、阴干日（乙丁己辛癸）逆排，30 图无一例外。本段 30 图除甲午九星、辛丑中宫外都合此例。',
    '体例：凡干支同五行之日（戊戌、丙午、壬子、甲寅、乙卯、丁巳、己未、庚申、辛酉、癸亥），标题日体一律作「和日」，不作「专日」；自检报 ERR 为书之体例，照录。',
    '体例：戊、癸日截路空亡除子丑外，戌亥二时亦注「路空」（戊戌、癸卯、戊申、癸丑、戊午、癸亥六图一致），合「戊癸子丑与戌亥」之说。',
    '体例：说明文末「出某方某门」与图中该宫之门相合（己亥一图除外），门多为休、生、开三吉门；红字门为休、生、开。',
    '规则候选与对照：二遁为择时／出行方位，现行规则集（yuxiaji-compat@1.10.0）无择时、无方位功能，本段无同项可比，不提规则候选（0 条）；各图说明中的日神名（天福厚星、天上大空亡、六甲穷日、大败等）可留作日后择时功能资料。',
  ],
  charts,
};
writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
console.log(`${charts.length} charts -> ${process.argv[2]}`);
